/**
 * Staff alerts that survive a refusal.
 *
 * Cloudflare accepts a message first and tries the recipient's mail host afterwards, so `send()` can succeed
 * and the host can still refuse the mail (19 Dec 2026: a quote request never reached sales@ because one of
 * Cloudflare's shared addresses was on a blocklist). Every staff alert is therefore kept in `cn_staff_alerts`,
 * one row per recipient. When Cloudflare reports a refusal (queue `custom-nation-mail-events`,
 * server/plugins/mail-events.ts) the alert is sent again, by the backup route when that works and otherwise
 * through Cloudflare, which may use a different address. After that the Cron Trigger keeps trying (server/scheduled-jobs.ts).
 *
 * Never logs a recipient or a body.
 */
export type AlertMail = { subject: string; text: string; html?: string };

/** Each route resolves when the mail was accepted and throws when it was not. */
export type MailRoutes = {
  cloudflare: ((to: string[], mail: AlertMail) => Promise<{ messageId: string }>) | null;
  backup: ((to: string[], mail: AlertMail) => Promise<void>) | null;
};

type AlertRow = {
  id: string;
  recipient: string;
  subject: string;
  text_body: string;
  html_body: string;
  status: string;
  attempts: number;
  refused_at: string | null;
};

export type MailEvent = {
  type?: string;
  payload?: {
    messageId?: string;
    recipient?: string;
    delivery?: { smtpResponse?: string };
    bounce?: { reason?: string };
  };
};

const REFUSED_EVENTS = new Set([
  "cf.email.sending.message.bounced",
  "cf.email.sending.message.failed",
  "cf.email.sending.message.rejected",
]);

export const MAX_ATTEMPTS = 8;
const RETRY_BASE_MS = 5 * 60_000;
const RETRY_CAP_MS = 6 * 60 * 60_000;
/** A row still "sending" after this long was cut off mid-send. */
const STUCK_MS = 10 * 60_000;
/** Settled alerts hold client details, so their contents are not kept for longer than this. */
const KEEP_MS = 30 * 24 * 60 * 60_000;

/** 5 minutes after the first try, doubling up to 6 hours. */
const retryDelay = (attempts: number) => Math.min(RETRY_BASE_MS * 2 ** Math.max(attempts - 1, 0), RETRY_CAP_MS);
const bareId = (value: unknown) => String(value ?? "").trim().replace(/^<|>$/g, "");
const errorCode = (error: unknown) => String((error as { code?: string })?.code || (error as Error)?.message || "error").slice(0, 200);

/** Send one alert to each address, recording each copy. True when every copy was accepted by a mail route. */
export async function deliverStaffAlert(db: D1Database, routes: MailRoutes, to: string[], mail: AlertMail): Promise<boolean> {
  const results = await Promise.all(
    to.map(async (recipient) => {
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      await db
        .prepare(
          `INSERT INTO cn_staff_alerts (id, recipient, subject, text_body, html_body, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 'sending', ?, ?)`,
        )
        .bind(id, recipient, mail.subject, mail.text, mail.html ?? "", now, now)
        .run();
      const row: AlertRow = {
        id,
        recipient,
        subject: mail.subject,
        text_body: mail.text,
        html_body: mail.html ?? "",
        status: "sending",
        attempts: 0,
        refused_at: null,
      };
      return attempt(db, routes, row, "cloudflare");
    }),
  );
  return results.every(Boolean);
}

/** Try the preferred route, then the other one. Records the outcome, including when to try again. */
async function attempt(db: D1Database, routes: MailRoutes, row: AlertRow, first: "cloudflare" | "backup"): Promise<boolean> {
  const mail = { subject: row.subject, text: row.text_body, html: row.html_body || undefined };
  const attempts = row.attempts + 1;
  let error = "No mail route is set up.";
  for (const route of first === "cloudflare" ? (["cloudflare", "backup"] as const) : (["backup", "cloudflare"] as const)) {
    try {
      if (route === "cloudflare") {
        if (!routes.cloudflare) continue;
        const { messageId } = await routes.cloudflare([row.recipient], mail);
        await settle(db, row.id, { status: row.refused_at ? "resent" : "sent", messageId: bareId(messageId), attempts });
      } else {
        if (!routes.backup) continue;
        await routes.backup([row.recipient], row.refused_at ? withRefusalNote(mail, row.recipient) : mail);
        await settle(db, row.id, { status: row.refused_at ? "resent" : "sent", messageId: "", attempts });
      }
      return true;
    } catch (caught) {
      error = errorCode(caught);
      console.error(`[staff-alert] ${route} route failed (${error})`);
    }
  }
  const failed = attempts >= MAX_ATTEMPTS;
  await settle(db, row.id, {
    status: failed ? "failed" : "retry",
    messageId: "",
    attempts,
    error,
    nextAttemptAt: failed ? null : new Date(Date.now() + retryDelay(attempts)).toISOString(),
  });
  return false;
}

async function settle(
  db: D1Database,
  id: string,
  next: { status: string; messageId: string; attempts: number; error?: string; nextAttemptAt?: string | null },
) {
  await db
    .prepare(
      `UPDATE cn_staff_alerts SET status = ?, message_id = ?, attempts = ?, error = CASE WHEN ? = '' THEN error ELSE ? END,
         next_attempt_at = ?, updated_at = ? WHERE id = ?`,
    )
    .bind(next.status, next.messageId, next.attempts, next.error ?? "", next.error ?? "", next.nextAttemptAt ?? null, new Date().toISOString(), id)
    .run();
}

/** Tells staff why this copy comes from a different sender. */
function withRefusalNote(mail: AlertMail, recipient: string): AlertMail {
  const note = `The first copy of this alert was refused by the mail host for ${recipient}, so it was sent again from our backup address.`;
  const banner = `<p style="margin:0;padding:12px 16px;background:#fff4d6;color:#242722;font:14px/1.5 Arial,Helvetica,sans-serif;">${note}</p>`;
  return {
    subject: mail.subject,
    text: `${note}\n\n${mail.text}`,
    ...(mail.html ? { html: /<body[^>]*>/i.test(mail.html) ? mail.html.replace(/<body[^>]*>/i, (tag) => tag + banner) : banner + mail.html } : {}),
  };
}

/**
 * Handle one Email Sending event. Only refusals of staff alerts matter here; client mail is ignored.
 * A refusal can arrive before `send()` has returned and stored the message id, so an unknown id is looked up again.
 */
export async function handleMailEvent(
  db: D1Database,
  routes: MailRoutes,
  event: MailEvent,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<"ignored" | "resent" | "retry"> {
  const messageId = bareId(event?.payload?.messageId);
  if (!REFUSED_EVENTS.has(String(event?.type)) || !messageId) return "ignored";
  const find = () => db.prepare("SELECT * FROM cn_staff_alerts WHERE message_id = ? LIMIT 1").bind(messageId).first<AlertRow>();
  let row = await find();
  for (let tries = 0; !row && tries < 2; tries += 1) {
    await wait(3000);
    row = await find();
  }
  if (!row) return "ignored";
  const now = new Date().toISOString();
  const reason = String(event.payload?.delivery?.smtpResponse || event.payload?.bounce?.reason || "Refused by the mail host.").slice(0, 300);
  const failed = row.attempts >= MAX_ATTEMPTS;
  const nextAttemptAt = failed ? null : new Date(Date.now() + retryDelay(row.attempts)).toISOString();
  // Clearing message_id claims the row, so a repeated event can't send the alert twice. `retry` is stored
  // before sending: if this run is cut off, the Cron Trigger picks the alert up.
  const claimed = await db
    .prepare(
      `UPDATE cn_staff_alerts SET status = ?, message_id = '', refused_at = COALESCE(refused_at, ?), error = ?, next_attempt_at = ?, updated_at = ?
       WHERE id = ? AND message_id = ?`,
    )
    .bind(failed ? "failed" : "retry", now, reason, nextAttemptAt, now, row.id, messageId)
    .run();
  if (!claimed.meta.changes) return "ignored";
  // Sent again at once after the first refusal. After that the Cron Trigger waits longer each time, because a
  // mail host's block can take hours to lift.
  if (failed || row.refused_at) return "retry";
  return (await attempt(db, routes, { ...row, refused_at: row.refused_at ?? now }, "backup")) ? "resent" : "retry";
}

/** Cron: send alerts that are due another try, and drop the contents of old settled ones. */
export async function retryStaffAlerts(db: D1Database, routes: MailRoutes, nowIso = new Date().toISOString()): Promise<number> {
  const now = Date.parse(nowIso);
  const due =
    (
      await db
        .prepare(
          `SELECT * FROM cn_staff_alerts
           WHERE (status = 'retry' AND next_attempt_at <= ?) OR (status = 'sending' AND updated_at <= ?)
           ORDER BY created_at LIMIT 10`,
        )
        .bind(nowIso, new Date(now - STUCK_MS).toISOString())
        .all<AlertRow>()
    ).results ?? [];
  let sent = 0;
  for (const row of due) if (await attempt(db, routes, row, "backup")) sent += 1;
  await db
    .prepare("DELETE FROM cn_staff_alerts WHERE status IN ('sent', 'resent', 'failed') AND created_at < ?")
    .bind(new Date(now - KEEP_MS).toISOString())
    .run();
  return sent;
}

/** For the Operations health check: what happened to staff alerts in the last 30 days. */
export async function staffAlertHealth(db: D1Database): Promise<{ status: "working" | "error"; detail: string }> {
  const since = new Date(Date.now() - KEEP_MS).toISOString();
  const row = await db
    .prepare(
      `SELECT SUM(status = 'failed') AS failed, SUM(status = 'retry') AS waiting, SUM(status = 'resent') AS resent
       FROM cn_staff_alerts WHERE created_at >= ?`,
    )
    .bind(since)
    .first<{ failed: number | null; waiting: number | null; resent: number | null }>();
  const failed = Number(row?.failed ?? 0);
  const waiting = Number(row?.waiting ?? 0);
  const resent = Number(row?.resent ?? 0);
  const count = (n: number, tail: string) => `${n} alert${n === 1 ? "" : "s"} ${tail}`;
  if (failed || waiting) {
    return {
      status: "error",
      detail: [
        failed ? `${count(failed, "could not be delivered")}. Check the Inbox for new requests.` : "",
        waiting ? `${count(waiting, "refused and waiting to be sent again")}.` : "",
      ]
        .filter(Boolean)
        .join(" "),
    };
  }
  return {
    status: "working",
    detail: resent ? `${count(resent, "refused at first, then sent again")} in the last 30 days.` : "No refused alerts in the last 30 days.",
  };
}
