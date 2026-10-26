import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";
import { sendWhatsAppQuoteReady, whatsappConfigured, whatsappQuoteConfigured } from "../server/whatsapp.ts";

let graphCalls = [];
const realFetch = globalThis.fetch;

globalThis.fetch = async (url, init = {}) => {
  const target = String(url);
  if (target.startsWith("https://graph.facebook.com/")) {
    graphCalls.push({ url: target, body: JSON.parse(String(init.body || "{}")), headers: init.headers || {} });
    const status = workerEnv.__WA_STATUS || 200;
    if (status >= 400) {
      return Response.json({ error: { code: status } }, { status });
    }
    return Response.json({ messages: [{ id: "wamid.test" }] });
  }
  throw new Error(`Unexpected network call in test: ${target}`);
};

after(() => {
  globalThis.fetch = realFetch;
});

function configure(extra = {}) {
  for (const key of Object.keys(workerEnv)) delete workerEnv[key];
  Object.assign(workerEnv, extra);
  graphCalls = [];
}

describe("WhatsApp quote-ready", { concurrency: false }, () => {
  beforeEach(() => configure());

  test("whatsappQuoteConfigured needs token + phone id + WHATSAPP_QUOTE_TEMPLATE (not OTP template)", () => {
    configure({ WHATSAPP_TOKEN: "tok", WHATSAPP_PHONE_NUMBER_ID: "1343450212187429" });
    assert.equal(whatsappQuoteConfigured(), false);
    configure({
      WHATSAPP_TOKEN: "tok",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
    });
    assert.equal(whatsappQuoteConfigured(), true);
    assert.equal(whatsappConfigured(), false);
  });

  test("sendWhatsAppQuoteReady posts the correct Graph URL, template, language and body parameters", async () => {
    configure({
      WHATSAPP_TOKEN: "tok",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
      WHATSAPP_TEMPLATE_LANG: "en",
    });
    const result = await sendWhatsAppQuoteReady("+27 82 000 0001", "Jane", "ABCD1234");
    assert.equal(result.ok, true);
    assert.equal(graphCalls.length, 1);
    assert.equal(graphCalls[0].url, "https://graph.facebook.com/v21.0/1343450212187429/messages");
    assert.equal(graphCalls[0].body.to, "27820000001");
    assert.equal(graphCalls[0].body.type, "template");
    assert.equal(graphCalls[0].body.template.name, "cn_quote_ready");
    assert.deepEqual(graphCalls[0].body.template.language, { code: "en" });
    assert.deepEqual(graphCalls[0].body.template.components, [
      {
        type: "body",
        parameters: [
          { type: "text", text: "Jane" },
          { type: "text", text: "ABCD1234" },
        ],
      },
    ]);
  });

  test("language defaults to en when WHATSAPP_TEMPLATE_LANG is unset", async () => {
    configure({
      WHATSAPP_TOKEN: "tok",
      WHATSAPP_PHONE_NUMBER_ID: "99",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
    });
    await sendWhatsAppQuoteReady("27820000001", "Sam", "REF00001");
    assert.equal(graphCalls[0].body.template.name, "cn_quote_ready");
    assert.deepEqual(graphCalls[0].body.template.language, { code: "en" });
  });

  test("no Graph call when WHATSAPP_QUOTE_TEMPLATE is unset", async () => {
    configure({ WHATSAPP_TOKEN: "tok", WHATSAPP_PHONE_NUMBER_ID: "1343450212187429" });
    const result = await sendWhatsAppQuoteReady("27820000001", "Jane", "ABCD1234");
    assert.equal(result.ok, false);
    assert.equal(result.error, "not-configured");
    assert.equal(graphCalls.length, 0);
  });

  test("no Graph call when secrets are missing", async () => {
    configure({});
    const result = await sendWhatsAppQuoteReady("27820000001", "Jane", "ABCD1234");
    assert.equal(result.ok, false);
    assert.equal(result.error, "not-configured");
    assert.equal(graphCalls.length, 0);
  });

  test("Meta 4xx is reported without throwing", async () => {
    configure({
      WHATSAPP_TOKEN: "tok",
      WHATSAPP_PHONE_NUMBER_ID: "99",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
      __WA_STATUS: 400,
    });
    const result = await sendWhatsAppQuoteReady("27820000001", "Jane", "ABCD1234");
    assert.equal(result.ok, false);
    assert.match(result.error, /^meta-/);
  });
});
