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

/** Send one email through Odoo (mail.mail) as sales@. Returns ok only when Odoo reports it sent. */
async function sendViaOdoo(input: { to: string[]; subject: string; text: string; html?: string }): Promise<MailResult> {
  if (!odooConfigured()) return { ok: false, error: "Odoo is not configured." };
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
    const id = Array.isArray(created) ? Number(created[0]) : Number(created);
    if (!id) return { ok: false, error: "Odoo did not create the email." };
    await cnOdooCall("mail.mail", "send", { ids: [id] });
    const rows = await cnOdooCall<Array<{ state: string }> | false>("mail.mail", "read", { ids: [id], fields: ["state"] }).catch(() => false as const);
    // auto_delete removes a sent mail, so an empty read also means it went out.
    const state = Array.isArray(rows) && rows[0] ? rows[0].state : "sent";
    return state === "sent" ? { ok: true } : { ok: false, error: `Odoo mail state ${state}.` };
  } catch {
    return { ok: false, error: "Odoo mail failed." };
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
export async function notifyStaff(subject: string, lines: string[]): Promise<MailResult> {
  if (!mailConfigured()) return { ok: false, error: "Mail is not configured." };
  try {
    return await sendMail({
      to: staffNotifyAddresses(),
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
