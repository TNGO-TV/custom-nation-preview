import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";

const { sendMail, mailConfigured } = await import("../server/mailer.ts");
const realFetch = globalThis.fetch;
afterEach(() => {
  for (const key of Object.keys(workerEnv)) delete workerEnv[key];
  globalThis.fetch = realFetch;
});

describe("site mail through Cloudflare Email Sending (25 Nov 2026)", () => {
  it("sends from sales@customnation.co.za with replies to sales@, and never calls Hostinger", async () => {
    const sent = [];
    let hostinger = 0;
    globalThis.fetch = async () => {
      hostinger += 1;
      return new Response(null, { status: 204 });
    };
    Object.assign(workerEnv, {
      EMAIL: { send: async (message) => (sent.push(message), { messageId: "m1" }) },
      HOSTINGER_AGENTIC_EMAIL_API_KEY: "h-token",
      HOSTINGER_MAILBOX_RESOURCE_ID: "mbox",
    });
    assert.equal(mailConfigured(), true);
    const result = await sendMail({ to: "client@example.com", subject: "Your Custom Nation code: 123456", text: "code", html: "<p>code</p>" });
    assert.deepEqual(result, { ok: true });
    assert.equal(sent.length, 1);
    assert.deepEqual(sent[0].from, { email: "sales@customnation.co.za", name: "Custom Nation" });
    assert.equal(sent[0].replyTo, "sales@customnation.co.za");
    assert.deepEqual(sent[0].to, ["client@example.com"]);
    assert.equal(sent[0].html, "<p>code</p>");
    assert.equal(hostinger, 0);
  });

  it("falls back to the Hostinger mailbox when Cloudflare refuses", async () => {
    let hostinger = 0;
    globalThis.fetch = async (url) => {
      assert.match(String(url), /api\.mail\.hostinger\.com/);
      hostinger += 1;
      return new Response(null, { status: 204 });
    };
    Object.assign(workerEnv, {
      EMAIL: { send: async () => { throw Object.assign(new Error("limit"), { code: "E_RATE_LIMIT_EXCEEDED" }); } },
      HOSTINGER_AGENTIC_EMAIL_API_KEY: "h-token",
      HOSTINGER_MAILBOX_RESOURCE_ID: "mbox",
    });
    const result = await sendMail({ to: "client@example.com", subject: "s", text: "t" });
    assert.deepEqual(result, { ok: true });
    assert.equal(hostinger, 1);
  });

  it("reports failure (never throws) when Cloudflare refuses and there is no fallback", async () => {
    Object.assign(workerEnv, { EMAIL: { send: async () => { throw new Error("down"); } } });
    assert.equal(mailConfigured(), true);
    assert.deepEqual(await sendMail({ to: "client@example.com", subject: "s", text: "t" }), { ok: false, error: "Mail could not be sent." });
  });

  it("still works on Hostinger alone (no binding)", async () => {
    globalThis.fetch = async () => new Response(null, { status: 204 });
    Object.assign(workerEnv, { HOSTINGER_AGENTIC_EMAIL_API_KEY: "h-token", HOSTINGER_MAILBOX_RESOURCE_ID: "mbox" });
    assert.deepEqual(await sendMail({ to: "client@example.com", subject: "s", text: "t" }), { ok: true });
  });
});
