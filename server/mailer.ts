/**
 * Outgoing mail for the Worker (sign-in codes, staff alerts, client confirmations).
 * Cloudflare Email Sending first (the EMAIL binding; customnation.co.za onboarded 25 Nov 2026):
 * mail comes from sales@customnation.co.za and replies land in the sales@ inbox at domains.co.za.
 * The Hostinger mailbox (jonathan@tervory.tech) stays as a fallback while Email Sending is in beta.
 * Never logs a token or a code.
 */
import { env } from "cloudflare:workers";
import { sendHostingerMailbox } from "./hostinger-mail.mjs";

/**
 * Site mail goes out through the Hostinger Agentic Mail mailbox on the Worker token.
 * (Odoo was removed in Nov 2026; there is no second mail path any more.)
 */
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
  EMAIL?: SendEmailBinding;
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
  return cloudflareMail(config) !== null || hostingerConfigured(config);
}

function cloudflareMail(config: MailEnv): SendEmailBinding | null {
  return config.EMAIL && typeof config.EMAIL.send === "function" ? config.EMAIL : null;
}

function hostingerConfigured(config: MailEnv): boolean {
  return Boolean(config.HOSTINGER_AGENTIC_EMAIL_API_KEY?.trim() && config.HOSTINGER_MAILBOX_RESOURCE_ID?.trim());
}

export function staffNotifyAddresses(): string[] {
  const raw = String(mailEnv().CN_STAFF_NOTIFY_TO || DEFAULT_STAFF_NOTIFY_TO);
  return raw
    .split(/[,;\s]+/)
    .map((value) => value.trim().toLowerCase())
    .filter((value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
}

export type MailResult = { ok: boolean; error?: string };

export async function sendMail(input: { to: string | string[]; subject: string; text: string; html?: string }): Promise<MailResult> {
  const recipients = (Array.isArray(input.to) ? input.to : [input.to]).map((value) => String(value || "").trim()).filter(Boolean);
  if (!recipients.length) return { ok: false, error: "No recipient." };
  const config = mailEnv();
  const cloudflare = cloudflareMail(config);
  if (cloudflare) {
    try {
      await cloudflare.send({
        to: recipients,
        from: { email: SITE_MAIL_FROM_ADDRESS, name: SITE_MAIL_FROM_NAME },
        replyTo: SITE_MAIL_FROM_ADDRESS,
        subject: input.subject,
        text: input.text,
        ...(input.html ? { html: input.html } : {}),
      });
      return { ok: true };
    } catch (error) {
      // Code only (e.g. E_RATE_LIMIT_EXCEEDED); never the recipient or the body.
      console.error(`[mail] Cloudflare Email Sending failed (${(error as { code?: string })?.code || "error"})`);
      if (!hostingerConfigured(config)) return { ok: false, error: "Mail could not be sent." };
    }
  }
  const result = await sendHostingerMailbox({
    apiKey: config.HOSTINGER_AGENTIC_EMAIL_API_KEY,
    mailboxResourceId: config.HOSTINGER_MAILBOX_RESOURCE_ID,
    to: recipients,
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
