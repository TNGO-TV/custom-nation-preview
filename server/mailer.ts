/**
 * Outgoing mail for the Worker (sign-in codes, staff alerts, client confirmations).
 * Uses the Hostinger Mail API token already on the Worker. Never logs the token or a code.
 */
import { env } from "cloudflare:workers";
import { sendHostingerMailbox } from "./hostinger-mail.mjs";
import { cnOdooCall, odooConfigured } from "./odoo-cn";

/**
 * Site mail goes out through Odoo as sales@customnation.co.za (Odoo's outgoing server for that
 * address is mail.customnation.co.za, the domains.co.za mailbox), so Reply reaches sales@.
 * If Odoo can't send, the Hostinger mailbox (jonathan@tervory.tech) is the fallback so nothing is lost.
 * Verified 12 Oct 2026: Odoo test mail from sales@ to sales@ reached state "sent".
 */
export const SITE_MAIL_FROM = "Custom Nation <sales@customnation.co.za>";

type MailEnv = {
  HOSTINGER_AGENTIC_EMAIL_API_KEY?: string;
  HOSTINGER_MAILBOX_RESOURCE_ID?: string;
  CN_STAFF_NOTIFY_TO?: string;
  CN_SIGNUP_NOTIFY_TO?: string;
};

/** Where staff alerts go unless the Worker sets CN_STAFF_NOTIFY_TO. */
export const DEFAULT_STAFF_NOTIFY_TO = "sales@customnation.co.za";

function mailEnv(): MailEnv {
  return env as unknown as MailEnv;
}

export function mailConfigured(): boolean {
  const config = mailEnv();
  return odooConfigured() || Boolean(config.HOSTINGER_AGENTIC_EMAIL_API_KEY?.trim() && config.HOSTINGER_MAILBOX_RESOURCE_ID?.trim());
}

export function staffNotifyAddresses(): string[] {
  const raw = String(mailEnv().CN_STAFF_NOTIFY_TO || DEFAULT_STAFF_NOTIFY_TO);
  return raw
    .split(/[,;\s]+/)
    .map((value) => value.trim().toLowerCase())
    .filter((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
}

export type MailResult = { ok: boolean; error?: string };

function textToHtml(text: string) {
  return `<div style="font:15px/1.6 Arial,Helvetica,sans-serif;white-space:pre-wrap;">${escapeHtml(text)}</div>`;
}

/**
 * Send one email through Odoo (mail.mail) as sales@. Returns ok when Odoo sent it.
 * If the mail was created but did not go out, it is cancelled in Odoo before we report failure,
 * so the fallback can never deliver a second copy. If it can't be cancelled, Odoo's queue will
 * still deliver it, so we report ok and do not fall back.
 */
async function sendViaOdoo(input: { to: string[]; subject: string; text: string; html?: string }): Promise<MailResult> {
  if (!odooConfigured()) return { ok: false, error: "Odoo is not configured." };
  let id = 0;
  try {
    const created = await cnOdooCall<number | number[]>("mail.mail", "create", {
      vals_list: [
        {
          email_from: SITE_MAIL_FROM,
          reply_to: "sales@customnation.co.za",
          email_to: input.to.join(", "),
          subject: input.subject,
          body_html: input.html || textToHtml(input.text),
          auto_delete: true,
        },
      ],
    });
    id = Array.isArray(created) ? Number(created[0]) : Number(created);
  } catch {
    return { ok: false, error: "Odoo mail could not be created." };
  }
  if (!id) return { ok: false, error: "Odoo did not create the email." };
  let state = "";
  try {
    await cnOdooCall("mail.mail", "send", { ids: [id] });
    const rows = await cnOdooCall<Array<{ state: string }>>("mail.mail", "read", { ids: [id], fields: ["state"] });
    // auto_delete removes a sent mail, so an empty read means it went out.
    state = Array.isArray(rows) && rows[0] ? rows[0].state : "sent";
  } catch {
    state = "unknown";
  }
  if (state === "sent") return { ok: true };
  try {
    await cnOdooCall("mail.mail", "write", { ids: [id], vals: { state: "cancel" } });
    return { ok: false, error: `Odoo mail ${state}; cancelled.` };
  } catch {
    // Could not cancel: Odoo's queue may still deliver it. Don't send a second copy.
    return { ok: true };
  }
}

export async function sendMail(input: { to: string | string[]; subject: string; text: string; html?: string }): Promise<MailResult> {
  const recipients = (Array.isArray(input.to) ? input.to : [input.to]).map((value) => String(value || "").trim()).filter(Boolean);
  if (!recipients.length) return { ok: false, error: "No recipient." };
  const viaOdoo = await sendViaOdoo({ to: recipients, subject: input.subject, text: input.text, html: input.html });
  if (viaOdoo.ok) return viaOdoo;
  console.error("[mail] Odoo send failed; using fallback mailbox");
  const config = mailEnv();
  const result = await sendHostingerMailbox({
    apiKey: config.HOSTINGER_AGENTIC_EMAIL_API_KEY,
    mailboxResourceId: config.HOSTINGER_MAILBOX_RESOURCE_ID,
    to: input.to,
    subject: input.subject,
    text: input.text,
    html: input.html,
  });
  return result.ok ? { ok: true } : { ok: false, error: result.error || "Mail could not be sent." };
}

/** Staff alert. Best effort: a failed alert never fails the client's request. */
/** New-client sign-ups go to the data-capture inbox (CN_SIGNUP_NOTIFY_TO), falling back to the staff list. */
export function signupNotifyAddresses(): string[] {
  const raw = String(mailEnv().CN_SIGNUP_NOTIFY_TO || "");
  const list = raw
    .split(/[,;\s]+/)
    .map((value) => value.trim().toLowerCase())
    .filter((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
  // Jonathan 13 Oct 2026: new sign-ups go to members@ unless CN_SIGNUP_NOTIFY_TO overrides it.
  return list.length ? list : ["members@customnation.co.za"];
}

export async function notifyStaff(subject: string, lines: string[], to: string[] = staffNotifyAddresses()): Promise<MailResult> {
  if (!mailConfigured()) return { ok: false, error: "Mail is not configured." };
  try {
    return await sendMail({
      to,
      subject: `[Custom Nation] ${subject}`.slice(0, 200),
      text: [...lines.filter(Boolean), "", "Open Operations: https://customnation.co.za/operations"].join("\n"),
    });
  } catch {
    return { ok: false, error: "Mail could not be sent." };
  }
}

/** Staff alert with a full HTML body (quote requests). Best effort, like notifyStaff. */
export async function notifyStaffMail(mail: { subject: string; text: string; html: string }): Promise<MailResult> {
  if (!mailConfigured()) return { ok: false, error: "Mail is not configured." };
  try {
    return await sendMail({
      to: staffNotifyAddresses(),
      subject: `[Custom Nation] ${mail.subject}`.slice(0, 200),
      text: mail.text,
      html: mail.html,
    });
  } catch {
    return { ok: false, error: "Mail could not be sent." };
  }
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string);
}
