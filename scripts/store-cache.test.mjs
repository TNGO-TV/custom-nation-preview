/**
 * While /store is staff preview only, the Worker sends every store page and store API response
 * as private, no-store with noindex, and never puts a store page in the shared edge cache.
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { env } from "cloudflare:workers";
import customNationAccess from "../server/middleware/custom-nation-access.ts";
import { storeD1 } from "./d1-sqlite.mjs";
import { seal } from "./staff-access.mjs";

const ORIGIN = "https://customnation.co.za";
const SECRET = "store-cache-test-secret-value-32-chars";
Object.assign(env, {
  AUTH_SECRET: SECRET,
  CUSTOM_NATION_PUBLIC_ORIGIN: ORIGIN,
  CUSTOM_NATION_ADMIN_EMAILS: "staff@example.invalid",
  DB: await storeD1(),
});
const staffCookie = `cn_staff_session=${seal({ sub: "t", email: "staff@example.invalid", exp: Math.floor(Date.now() / 1000) + 600 }, "staff", SECRET)}`;

/** A cache that records every write, standing in for caches.default. */
const stored = [];
globalThis.caches = {
  default: {
    match: async () => undefined,
    put: async (request) => {
      stored.push(new URL(request.url).pathname);
    },
  },
};

async function page(path, cookie = "", status = 200) {
  const req = new Request(`${ORIGIN}${path}`, { headers: cookie ? { cookie } : {} });
  const next = () => new Response("<!doctype html><title>x</title>", { status, headers: { "content-type": "text/html; charset=utf-8" } });
  return customNationAccess({ req }, next);
}

describe("store responses are private while hidden", () => {
  it("staff store pages: private, no-store and noindex; never stored at the edge", async () => {
    for (const path of ["/store", "/store/optics", "/store/optics/test-item"]) {
      const response = await page(path, staffCookie);
      assert.equal(response.headers.get("cache-control"), "private, no-store", path);
      assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow", path);
    }
    assert.deepEqual(stored, []);
  });
  it("an anonymous store 404 looks exactly like any other 404, and is never cached", async () => {
    const store = await page("/store/optics", "", 404);
    const other = await page("/no-such-page", "", 404);
    for (const header of ["cache-control", "x-robots-tag"]) assert.equal(store.headers.get(header), other.headers.get(header), header);
    assert.equal(stored.some((path) => path.startsWith("/store")), false);
  });
  it("store API responses are private, no-store (public 404 and staff 200)", async () => {
    for (const cookie of ["", staffCookie]) {
      const response = await customNationAccess({ req: new Request(`${ORIGIN}/api/store/products`, { headers: cookie ? { cookie } : {} }) }, () => {
        throw new Error("the store API never reaches the page renderer");
      });
      assert.equal(response.status, cookie ? 200 : 404);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
    }
  });
  it("a normal public page is still shared-cacheable (control)", async () => {
    const response = await page("/about");
    assert.equal(response.headers.get("cache-control"), "public, max-age=120");
    assert.ok(stored.includes("/about"));
  });
});
