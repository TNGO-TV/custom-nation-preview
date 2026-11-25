import assert from "node:assert/strict";
import test from "node:test";
import {
  CN_USA_PO_TO,
  deliverUsaPoEmail,
  usaPoAddresses,
  usaPoMessage,
} from "../server/hostinger-mail.mjs";

test("empty USA list still includes accounts@", () => {
  assert.deepEqual(usaPoAddresses(""), [CN_USA_PO_TO]);
  assert.deepEqual(usaPoAddresses("buyer@example.com"), ["accounts@customnation.co.za", "buyer@example.com"]);
});

test("purchase order subject includes the PO number", () => {
  const message = usaPoMessage({ purchaseOrder: "PO-ABC", client: "Ada", build: "MDT" });
  assert.match(message.subject, /PO-ABC/);
  assert.match(message.text, /accounts@customnation\.co\.za/);
  assert.doesNotMatch(message.text, /jonathan@tervory\.tech/); // sent as sales@ through Cloudflare since 25 Nov 2026
  assert.match(message.text, /Ada/);
});

test("USA PO delivery refuses any recipient other than accounts@", async () => {
  let called = false;
  const original = globalThis.fetch;
  globalThis.fetch = async () => {
    called = true;
    return new Response(null, { status: 204 });
  };
  try {
    const blocked = await deliverUsaPoEmail({
      apiKey: "not-a-real-token",
      mailboxResourceId: "ACexample",
      payload: { to: "jonathan@tervory.tech", purchaseOrder: "PO-1" },
    });
    assert.equal(blocked.ok, false);
    assert.match(blocked.error, /accounts@customnation\.co\.za/);
    assert.equal(called, false);
    const missing = await deliverUsaPoEmail({
      apiKey: "",
      mailboxResourceId: "",
      payload: { to: CN_USA_PO_TO },
    });
    assert.equal(missing.ok, false);
    assert.match(missing.error, /not configured/);
    assert.equal(called, false);
  } finally {
    globalThis.fetch = original;
  }
});
