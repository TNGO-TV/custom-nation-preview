import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { env } from "./cloudflare-workers-stub.mjs";
import { handleNewsletterApi } from "../server/newsletter-api.ts";

// Resolve Wrangler's locked runtime, not the optional top-level peer.
const { Miniflare } = createRequire(import.meta.resolve("wrangler"))("miniflare");
const mf = new Miniflare({
  modules: true,
  script: "export default { fetch() { return new Response(null, { status: 404 }); } }",
  d1Databases: ["DB"],
  d1Persist: false,
  host: "127.0.0.1",
});
try {
  env.AUTH_SECRET = crypto.randomUUID();
  const db = await mf.getD1Database("DB");
  await db.prepare("CREATE TABLE cn_auth_limits(bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)").run();
  const email = "reader@example.invalid";
  let attempts = 0;
  env.EMAIL = { send: async () => { attempts++; } };
  const submit = address => handleNewsletterApi(new Request("https://app.invalid/api/newsletter", {
    method: "POST",
    headers: { "content-type": "application/json", "cf-connecting-ip": "192.0.2.18" },
    body: JSON.stringify({ email: address, confirmed: true }),
  }), db, { TANK_URL: "https://tank.invalid", TRIGGER_CRM_INTAKE_KEY_CUSTOMNATION_NL: crypto.randomUUID() },
    { fetcher: async () => { attempts++; return Response.json({}); } });
  const accepted = async response => {
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  };
  for (const res of await Promise.all([submit(email), submit(" Reader@EXAMPLE.invalid ")])) await accepted(res);
  await db.prepare("UPDATE cn_newsletter_signups SET unsubscribed_at='2025-01-01' WHERE email=?").bind(email).run();
  const snapshot = async () => (await db.prepare("SELECT * FROM cn_newsletter_signups").all()).results;
  const before = await snapshot();
  assert.equal(before.length, 1);
  assert.equal(before[0].unsubscribed_at, "2025-01-01");
  for (const res of await Promise.all([submit(email), submit(" Reader@EXAMPLE.invalid ")])) await accepted(res);
  assert.deepEqual(await snapshot(), before);
  assert.equal(attempts, 0);
  console.log("PASS local workerd D1: first, concurrent, normalized, withdrawn and zero forwarding");
} finally {
  await mf.dispose();
}
