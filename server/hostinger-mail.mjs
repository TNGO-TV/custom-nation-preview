/**
 * Hostinger Agentic Mail (Mail API) sender.
 * Docs: https://docs.hostinger.com/emails/agentic-mail
 * OpenAPI: https://raw.githubusercontent.com/hostinger/mail-api/main/openapi.json
 *
 * From is the mailbox the token can manage (GET /api/v1/me). This token's only
 * mailbox is jonathan@tervory.tech — not sales@customnation.co.za.
 * USA purchase-order mail is delivered only to accounts@customnation.co.za.
 * Never log the API token.
 */

export const HOSTINGER_MAIL_API = "https://api.mail.hostinger.com";
export const CN_MAIL_FROM = "jonathan@tervory.tech";
export const CN_MAIL_DISPLAY_NAME = "Custom Nation";
export const CN_USA_PO_TO = "accounts@customnation.co.za";

/** @param {string} raw */
export function usaPoAddresses(raw) {
  const list = String(raw || "")
    .split(/[,;\s]+/)
    .map((value) => value.trim().toLowerCase())
    .filter((value) => value.includes("@") && !value.includes(" "));
  if (!list.includes(CN_USA_PO_TO)) list.unshift(CN_USA_PO_TO);
  return list;
}

/** @param {Record<string, unknown>} payload */
export function usaPoMessage(payload) {
  const source = payload && typeof payload === "object" ? payload : {};
  const purchaseOrder = String(source.purchaseOrder || source.number || "").trim();
  const subject = purchaseOrder
    ? `Custom Nation purchase order ${purchaseOrder}`
    : "Custom Nation USA purchase order";
  const lines = [
    "Custom Nation staff purchase order (USA path).",
    `To: ${CN_USA_PO_TO}`,
    purchaseOrder ? `Purchase order: ${purchaseOrder}` : "",
    source.journey ? `Journey: ${source.journey}` : "",
    source.client ? `Client: ${source.client}` : "",
    source.email ? `Client email: ${source.email}` : "",
    source.phone ? `Phone: ${source.phone}` : "",
    source.city ? `City: ${source.city}` : "",
    source.build ? `Build: ${source.build}` : "",
    "Replies about this order go to sales@customnation.co.za. This mailbox is the Worker sender until a customnation.co.za mailbox is on the Hostinger token.",
  ].filter(Boolean);
  return { subject, text: lines.join("\n") };
}

/**
 * @param {number} status
 * @param {string} bodyText
 */
function safeError(status, bodyText) {
  let detail = "";
  try {
    const parsed = JSON.parse(bodyText);
    if (parsed && typeof parsed.error === "string") detail = parsed.error.slice(0, 240);
    else if (parsed && typeof parsed.code === "string") detail = parsed.code.slice(0, 80);
  } catch {
    detail = "";
  }
  return `Hostinger mail failed (${status})${detail ? `: ${detail}` : "."}`;
}

/**
 * POST /api/v1/mailboxes/{mailboxResourceId}/send
 * 204 = sent and saved to INBOX.Sent. Auth: Authorization: Bearer token.
 */
/**
 * @param {{
 *   apiKey?: string,
 *   mailboxResourceId?: string,
 *   to: string[] | string,
 *   subject?: string,
 *   text?: string,
 *   html?: string,
 *   displayName?: string,
 * }} input
 */
export async function sendHostingerMailbox(input) {
  const { apiKey, mailboxResourceId, to, subject, text, html, displayName } = input;
  const token = String(apiKey || "").trim();
  const mailbox = String(mailboxResourceId || "").trim();
  if (!token || !mailbox) {
    return { ok: false, status: 0, error: "Hostinger mail is not configured on this Worker." };
  }
  const recipients = (Array.isArray(to) ? to : [to])
    .map((value) => String(value || "").trim().toLowerCase())
    .filter(Boolean);
  if (!recipients.length) {
    return { ok: false, status: 0, error: "Hostinger mail needs a recipient." };
  }
  /** @type {{ to: string[], subject: string, text: string, displayName: string, html?: string }} */
  const body = {
    to: recipients,
    subject: String(subject || "").slice(0, 200),
    text: String(text || ""),
    displayName: String(displayName || CN_MAIL_DISPLAY_NAME).slice(0, 120),
  };
  if (html) body.html = String(html);
  let response;
  try {
    response = await fetch(
      `${HOSTINGER_MAIL_API}/api/v1/mailboxes/${encodeURIComponent(mailbox)}/send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      },
    );
  } catch {
    return { ok: false, status: 0, error: "Hostinger mail could not be reached." };
  }
  if (response.status === 204) {
    return {
      ok: true,
      status: 204,
      note: `Sent from ${CN_MAIL_FROM} to ${recipients.join(", ")}.`,
    };
  }
  const raw = await response.text().catch(() => "");
  return { ok: false, status: response.status, error: safeError(response.status, raw) };
}

/**
 * Does Hostinger accept this key? Asks for the account only; sends nothing.
 * @param {string | undefined} apiKey
 * @returns {Promise<"working" | "refused" | "unreachable">}
 */
export async function checkHostingerKey(apiKey) {
  try {
    const response = await fetch(`${HOSTINGER_MAIL_API}/api/v1/me`, {
      headers: { Authorization: `Bearer ${String(apiKey || "").trim()}`, Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (response.ok) return "working";
    return response.status === 401 || response.status === 403 ? "refused" : "unreachable";
  } catch {
    return "unreachable";
  }
}

/** USA purchase orders only. Refuses every other recipient before calling Hostinger. */
/**
 * @param {{ apiKey?: string, mailboxResourceId?: string, payload?: Record<string, unknown> }} input
 */
export async function deliverUsaPoEmail(input) {
  const { apiKey, mailboxResourceId, payload } = input;
  const source = payload && typeof payload === "object" ? payload : {};
  const to = String(source.to || CN_USA_PO_TO).trim().toLowerCase();
  if (to !== CN_USA_PO_TO) {
    return {
      ok: false,
      status: 0,
      error: `USA PO mail only delivers to ${CN_USA_PO_TO}.`,
    };
  }
  const message = usaPoMessage(source);
  return sendHostingerMailbox({
    apiKey,
    mailboxResourceId,
    to: [CN_USA_PO_TO],
    subject: message.subject,
    text: message.text,
    displayName: CN_MAIL_DISPLAY_NAME,
  });
}
