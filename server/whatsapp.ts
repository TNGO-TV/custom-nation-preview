/**
 * WhatsApp messages through the WhatsApp Business Platform (Meta Cloud API).
 *
 * Sign-in codes (AUTHENTICATION template) need all three secrets:
 *   WHATSAPP_TOKEN            permanent system-user access token
 *   WHATSAPP_PHONE_NUMBER_ID  the Cloud API phone number id
 *   WHATSAPP_OTP_TEMPLATE     approved AUTHENTICATION template (live: sign_up_otp)
 * Quote-ready notices (UTILITY template) need token + phone number id + template name:
 *   WHATSAPP_QUOTE_TEMPLATE   approved template name (live: cn_quote_ready) — unset keeps the feature off
 * Optional: WHATSAPP_TEMPLATE_LANG (default "en"; live uses en).
 * Never logs the token or a code. Full phone numbers are never logged (last 4 digits only).
 */
import { env } from "cloudflare:workers";

type WaEnv = {
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_OTP_TEMPLATE?: string;
  WHATSAPP_QUOTE_TEMPLATE?: string;
  WHATSAPP_TEMPLATE_LANG?: string;
};

const GRAPH = "https://graph.facebook.com/v21.0";

function waEnv(): WaEnv {
  return env as unknown as WaEnv;
}

export function whatsappConfigured(): boolean {
  const config = waEnv();
  return Boolean(config.WHATSAPP_TOKEN?.trim() && config.WHATSAPP_PHONE_NUMBER_ID?.trim() && config.WHATSAPP_OTP_TEMPLATE?.trim());
}

/** Token + phone id + quote template — inert until WHATSAPP_QUOTE_TEMPLATE is set (after Meta approval). */
export function whatsappQuoteConfigured(): boolean {
  const config = waEnv();
  return Boolean(
    config.WHATSAPP_TOKEN?.trim() &&
      config.WHATSAPP_PHONE_NUMBER_ID?.trim() &&
      config.WHATSAPP_QUOTE_TEMPLATE?.trim(),
  );
}

function templateLang(config: WaEnv): string {
  return String(config.WHATSAPP_TEMPLATE_LANG || "en").trim() || "en";
}

function digitsOnly(to: string): string {
  return String(to || "").replace(/\D/g, "");
}

/** Send a one-time code with the approved authentication template. `to` is digits only, e.g. 27821234567. */
export async function sendWhatsAppCode(to: string, code: string): Promise<{ ok: boolean; error?: string }> {
  const config = waEnv();
  if (!whatsappConfigured()) return { ok: false, error: "not-configured" };
  const response = await fetch(`${GRAPH}/${encodeURIComponent(String(config.WHATSAPP_PHONE_NUMBER_ID).trim())}/messages`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${String(config.WHATSAPP_TOKEN).trim()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to,
      type: "template",
      template: {
        name: String(config.WHATSAPP_OTP_TEMPLATE).trim(),
        language: { code: String(config.WHATSAPP_TEMPLATE_LANG || "en").trim() },
        components: [
          { type: "body", parameters: [{ type: "text", text: code }] },
          { type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: code }] },
        ],
      },
    }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response) return { ok: false, error: "network" };
  if (response.ok) return { ok: true };
  // Meta error 131026 / 131047 etc: number not on WhatsApp or can't receive. Report a code, never the body.
  const detail = (await response.json().catch(() => ({}))) as { error?: { code?: number } };
  return { ok: false, error: `meta-${detail.error?.code ?? response.status}` };
}

/**
 * Notify a client that their quotation is ready in the client space.
 * Template name from WHATSAPP_QUOTE_TEMPLATE (UTILITY), e.g. cn_quote_ready:
 * "Hi {{1}}, your Custom Nation quotation {{2}} is ready in your client space."
 * `to` is normalised to digits only.
 */
export async function sendWhatsAppQuoteReady(
  to: string,
  firstName: string,
  quoteRef: string,
): Promise<{ ok: boolean; error?: string }> {
  const config = waEnv();
  if (!whatsappQuoteConfigured()) return { ok: false, error: "not-configured" };
  const recipient = digitsOnly(to);
  if (!recipient) return { ok: false, error: "bad-to" };
  const templateName = String(config.WHATSAPP_QUOTE_TEMPLATE).trim();
  const response = await fetch(`${GRAPH}/${encodeURIComponent(String(config.WHATSAPP_PHONE_NUMBER_ID).trim())}/messages`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${String(config.WHATSAPP_TOKEN).trim()}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: recipient,
      type: "template",
      template: {
        name: templateName,
        language: { code: templateLang(config) },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: String(firstName || "").trim() || "there" },
              { type: "text", text: String(quoteRef || "").trim() },
            ],
          },
        ],
      },
    }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!response) return { ok: false, error: "network" };
  if (response.ok) return { ok: true };
  const detail = (await response.json().catch(() => ({}))) as { error?: { code?: number } };
  return { ok: false, error: `meta-${detail.error?.code ?? response.status}` };
}
