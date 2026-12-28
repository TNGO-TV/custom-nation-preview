import assert from "node:assert/strict";
import { test } from "node:test";
import "./node-test-hooks.mjs";

const { default: access } = await import("../server/middleware/custom-nation-access.ts");
const origin = "https://customnation.co.za";
const requests = [];
globalThis.caches = { default: {
  async match(request) { requests.push(["match", new URL(request.url).pathname]); },
  async put(request) { requests.push(["put", new URL(request.url).pathname]); },
} };

async function render(path, method = "GET", headers = {}) {
  const req = new Request(origin + path, { method });
  return access({ req }, () => new Response(method === "HEAD" ? null : "fixture", {
    headers: { "content-type": "text/html", ...headers },
  }));
}

test("account documents bypass shared cache and keep referrers on site", async () => {
  for (const path of ["/account", "/Account", "/account/documents/fixture"]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await render(path, method);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal(response.headers.get("referrer-policy"), "same-origin");
      assert.equal(response.headers.get("x-content-type-options"), "nosniff");
      assert.match(response.headers.get("content-security-policy"), /base-uri 'self'/);
      assert.equal(await response.text(), method === "GET" ? "fixture" : "");
    }
  }
  assert.deepEqual(requests, []);
});

test("private redirects keep their destination and never become public cache entries", async () => {
  const response = await render("/account/");
  assert.equal(response.status, 301);
  assert.equal(response.headers.get("location"), "/account");
  const staff = await render("/operations");
  assert.equal(staff.headers.get("location"), "/auth/staff");
  assert.equal(staff.headers.get("cache-control"), "private, no-store");
  assert.equal(staff.headers.get("referrer-policy"), "same-origin");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("referrer-policy"), "same-origin");
});

test("stricter existing policy survives and public pages retain caching", async () => {
  const response = await render("/account", "GET", {
    "referrer-policy": "no-referrer", "content-security-policy": "base-uri 'none'; object-src 'none'",
  });
  assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  assert.match(response.headers.get("content-security-policy"), /base-uri 'none'; object-src 'none'/);
  const privacy = await render("/privacy");
  assert.equal(privacy.headers.get("cache-control"), "public, max-age=120");
  assert.equal(privacy.headers.has("referrer-policy"), false);
});
