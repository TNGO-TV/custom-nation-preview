/**
 * Outgoing mail for the Worker (sign-in codes, staff alerts, client confirmations).
 * Cloudflare Email Sending first (the EMAIL binding; customnation.co.za onboarded 25 Nov 2026):
 * mail comes from sales@customnation.co.za and replies land in the sales@ inbox at domains.co.za.
 * The Hostinger mailbox (jonathan@tervory.tech) stays as a fallback while Email Sending is in beta.
 * Never logs a token or a code.
 */
import { env } from "cloudflare:workers";
import { checkHostingerKey, sendHostingerMailbox } from "./hostinger-mail.mjs";
import { deliverStaffAlert, type AlertMail, type MailRoutes } from "./staff-alerts.ts";

export const SITE_MAIL_FROM = "Custom Nation <sales@customnation.co.za>";
export const SITE_MAIL_FROM_ADDRESS = "sales@customnation.co.za";
export const SITE_MAIL_FROM_NAME = "Custom Nation";

/** Cloudflare Email Sending binding (wrangler.jsonc send_email EMAIL). */
type SendEmailBinding = {
  send(message: {
    to: string | string[];
    from: string | { email: string; name: string };
    subject: string;
    text?: string;
    html?: string;
    replyTo?: string | { email: string; name: string };
  }): Promise<{ messageId: string }>;
};

type MailEnv = {
  DB?: D1Database;
  EMAIL?: SendEmailBinding;
  HOSTINGER_AGENTIC_EMAIL_API_KEY?: string;
  HOSTINGER_MAILBOX_RESOURCE_ID?: string;
  CN_STAFF_NOTIFY_TO?: string;
  CN_SIGNUP_NOTIFY_TO?: string;
};

/** Where staff alerts go unless the Worker sets CN_STAFF_NOTIFY_TO. */
export const DEFAULT_STAFF_NOTIFY_TO = "sales@customnation.co.za";
/** Quote alerts (new and accepted) also go to info@ (Jonathan, 22 Dec 2026). CN_STAFF_NOTIFY_TO overrides both. */
export const DEFAULT_QUOTE_NOTIFY_TO = "sales@customnation.co.za, info@customnation.co.za";

function mailEnv(): MailEnv {
  return env as unknown as MailEnv;
}

export function mailConfigured(): boolean {
  const config = mailEnv();
  return cloudflareMail(config) !== null || hostingerConfigured(config);
}

function cloudflareMail(config: MailEnv): SendEmailBinding | null {
  return config.EMAIL && typeof config.EMAIL.send === "function" ? config.EMAIL : null;
}

function hostingerConfigured(config: MailEnv): boolean {
  return Boolean(config.HOSTINGER_AGENTIC_EMAIL_API_KEY?.trim() && config.HOSTINGER_MAILBOX_RESOURCE_ID?.trim());
}

function addressList(raw: string): string[] {
  return raw
    .split(/[,;\s]+/)
    .map((value) => value.trim().toLowerCase())
    .filter((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
}

export function staffNotifyAddresses(): string[] {
  return addressList(String(mailEnv().CN_STAFF_NOTIFY_TO || DEFAULT_STAFF_NOTIFY_TO));
}

export function quoteNotifyAddresses(): string[] {
  return addressList(String(mailEnv().CN_STAFF_NOTIFY_TO || DEFAULT_QUOTE_NOTIFY_TO));
}

export type MailResult = { ok: boolean; error?: string };

export async function sendMail(input: { to: string | string[]; subject: string; text: string; html?: string }): Promise<MailResult> {
  const recipients = (Array.isArray(input.to) ? input.to : [input.to]).map((value) => String(value || "").trim()).filter(Boolean);
  if (!recipients.length) return { ok: false, error: "No recipient." };
  const config = mailEnv();
  const routes = mailRoutes();
  const mail = { subject: input.subject, text: input.text, html: input.html };
  if (routes.cloudflare) {
    try {
      await routes.cloudflare(recipients, mail);
      return { ok: true };
    } catch (error) {
      // Code only (e.g. E_RATE_LIMIT_EXCEEDED); never the recipient or the body.
      console.error(`[mail] Cloudflare Email Sending failed (${(error as { code?: string })?.code || "error"})`);
      if (!routes.backup) return { ok: false, error: "Mail could not be sent." };
    }
  }
  const result = await sendBackup(config, recipients, mail);
  return result.ok ? { ok: true } : { ok: false, error: result.error || "Mail could not be sent." };
}

function sendBackup(config: MailEnv, to: string[], mail: AlertMail) {
  return sendHostingerMailbox({
    apiKey: config.HOSTINGER_AGENTIC_EMAIL_API_KEY,
    mailboxResourceId: config.HOSTINGER_MAILBOX_RESOURCE_ID,
    to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  });
}

/** For the Operations health check: is the backup mail route usable right now? */
export async function backupMailHealth(): Promise<{ status: "working" | "error" | "not_configured"; detail: string }> {
  const config = mailEnv();
  if (!hostingerConfigured(config)) return { status: "not_configured", detail: "No backup mailbox is set up." };
  const key = await checkHostingerKey(config.HOSTINGER_AGENTIC_EMAIL_API_KEY);
  if (key === "working") return { status: "working", detail: "Hostinger accepts the backup mailbox key." };
  return {
    status: "error",
    detail:
      key === "refused"
        ? "Hostinger refuses the saved key. Make a new one in Hostinger and save it as HOSTINGER_AGENTIC_EMAIL_API_KEY on the Worker."
        : "Hostinger could not be reached. Try the check again.",
  };
}

/** The two ways mail can leave the Worker. A route is null when it isn't set up. */
export function mailRoutes(): MailRoutes {
  const config = mailEnv();
  const cloudflare = cloudflareMail(config);
  return {
    cloudflare: cloudflare
      ? (to, mail) =>
          cloudflare.send({
            to,
            from: { email: SITE_MAIL_FROM_ADDRESS, name: SITE_MAIL_FROM_NAME },
            replyTo: SITE_MAIL_FROM_ADDRESS,
            subject: mail.subject,
            text: mail.text,
            ...(mail.html ? { html: mail.html } : {}),
          })
      : null,
    backup: hostingerConfigured(config)
      ? async (to, mail) => {
          const result = await sendBackup(config, to, mail);
          if (!result.ok) throw new Error(result.error || "Hostinger mail failed.");
        }
      : null,
  };
}

/** Sends a staff alert and records it, so it is sent again if the mail host refuses it later. */
async function sendStaffAlert(to: string[], mail: AlertMail): Promise<MailResult> {
  if (!mailConfigured()) return { ok: false, error: "Mail is not configured." };
  const db = mailEnv().DB;
  try {
    if (db) return (await deliverStaffAlert(db, mailRoutes(), to, mail)) ? { ok: true } : { ok: false, error: "Mail could not be sent." };
  } catch (error) {
    // The record could not be written (for example before the schema is applied): still send the alert.
    console.error(`[staff-alert] not recorded (${String((error as Error)?.message ?? error).slice(0, 200)})`);
  }
  try {
    return await sendMail({ to, ...mail });
  } catch {
    return { ok: false, error: "Mail could not be sent." };
  }
}

/** New-client sign-ups go to the data-capture inbox (CN_SIGNUP_NOTIFY_TO), falling back to the staff list. */
export function signupNotifyAddresses(): string[] {
  const list = addressList(String(mailEnv().CN_SIGNUP_NOTIFY_TO || ""));
  // Jonathan 13 Oct 2026: new sign-ups go to members@ unless CN_SIGNUP_NOTIFY_TO overrides it.
  return list.length ? list : ["members@customnation.co.za"];
}

/** Staff alert. Best effort: a failed alert never fails the client's request. */
export async function notifyStaff(subject: string, lines: string[], to: string[] = staffNotifyAddresses()): Promise<MailResult> {
  return sendStaffAlert(to, {
    subject: `[Custom Nation] ${subject}`.slice(0, 200),
    text: [...lines.filter(Boolean), "", "Open Operations: https://customnation.co.za/operations"].join("\n"),
  });
}

/** Quote alert with a full HTML body. Best effort, like notifyStaff. */
export async function notifyStaffMail(mail: { subject: string; text: string; html: string }): Promise<MailResult> {
  return sendStaffAlert(quoteNotifyAddresses(), {
    subject: `[Custom Nation] ${mail.subject}`.slice(0, 200),
    text: mail.text,
    html: mail.html,
  });
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string);
}
