/**
 * WhatsApp verification codes through the WhatsApp Business Platform (Meta Cloud API).
 *
 * Switched on only when the Worker has all three secrets:
 *   WHATSAPP_TOKEN            permanent system-user access token
 *   WHATSAPP_PHONE_NUMBER_ID  the Cloud API phone number id
 *   WHATSAPP_OTP_TEMPLATE     name of the approved AUTHENTICATION template (copy-code button)
 * Optional: WHATSAPP_TEMPLATE_LANG (default "en"). Until then the site keeps email-only sign-up.
 * Never logs the token or a code.
 */
import { env } from "cloudflare:workers";

type WaEnv = {
  WHATSAPP_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  WHATSAPP_OTP_TEMPLATE?: string;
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
