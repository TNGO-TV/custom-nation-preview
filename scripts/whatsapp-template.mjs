#!/usr/bin/env node
/**
 * Create the Custom Nation sign-in code template on a WhatsApp Business Account through the Graph API.
 * Use when WhatsApp Manager's "Create template" refuses ("does not have permission to create message template").
 *
 *   WHATSAPP_TOKEN=<system-user token> node scripts/whatsapp-template.mjs <WABA_ID> [template_name]
 *
 * The token comes from the environment only. It is never printed, logged or written anywhere.
 * Defaults: name sign_up_otp (live AUTHENTICATION template on the CN WABA), language en,
 * category AUTHENTICATION, copy-code button, security recommendation on, code expires in 10 minutes.
 * Nothing else is created or changed. Do not invent a second login template name.
 */

const GRAPH = "https://graph.facebook.com/v21.0";

const token = String(process.env.WHATSAPP_TOKEN || "").trim();
const wabaId = String(process.argv[2] || "").trim();
const name = String(process.argv[3] || "sign_up_otp").trim();

if (!token) fail("Set WHATSAPP_TOKEN in the environment (the permanent system-user token). It is not printed.");
if (!/^\d{6,}$/.test(wabaId)) fail("Pass the WhatsApp Business Account id, e.g. node scripts/whatsapp-template.mjs 3673705886116306");
if (!/^[a-z0-9_]{1,512}$/.test(name)) fail("Template name must be lowercase letters, digits and underscores.");

const body = {
  name,
  language: "en",
  category: "AUTHENTICATION",
  message_send_ttl_seconds: 600,
  components: [
    { type: "BODY", add_security_recommendation: true },
    { type: "FOOTER", code_expiration_minutes: 10 },
    { type: "BUTTONS", buttons: [{ type: "OTP", otp_type: "COPY_CODE", text: "Copy code" }] },
  ],
};

const response = await fetch(`${GRAPH}/${encodeURIComponent(wabaId)}/message_templates`, {
  method: "POST",
  headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
  body: JSON.stringify(body),
});
const payload = await response.json().catch(() => ({}));

if (!response.ok) {
  const err = payload && payload.error ? payload.error : {};
  const detail = err.error_user_msg || err.message || `HTTP ${response.status}`;
  if (/already exists|duplicate/i.test(detail)) {
    console.log(`Template "${name}" already exists on ${wabaId}. Check its status in WhatsApp Manager → Manage templates.`);
    process.exit(0);
  }
  fail(`Meta refused: ${detail}${err.code ? ` (code ${err.code}${err.error_subcode ? `/${err.error_subcode}` : ""})` : ""}`);
}

console.log(`Created template "${name}" on ${wabaId}.`);
console.log(`  id: ${payload.id}   status: ${payload.status}   category: ${payload.category}`);
console.log("Once status is APPROVED, set these Worker variables in Cloudflare (Settings → Variables and Secrets):");
console.log(`  WHATSAPP_OTP_TEMPLATE = ${name}`);
console.log("  WHATSAPP_TEMPLATE_LANG = en");
console.log("  WHATSAPP_PHONE_NUMBER_ID = <the Cloud API phone number id>   WHATSAPP_TOKEN = <secret>");

function fail(message) {
  console.error(message);
  process.exit(1);
}
