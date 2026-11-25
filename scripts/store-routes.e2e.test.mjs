/**
 * Store routes on a running site (skipped unless STORE_E2E_ORIGIN is set), e.g.
 *   STORE_E2E_ORIGIN=http://127.0.0.1:8200 STORE_E2E_SECRET=<AUTH_SECRET> STORE_E2E_STAFF=<admin email> node --test scripts/store-routes.e2e.test.mjs
 * Public: every /store page and store read API is a 404. Staff: pages 200, unknown shelf/product 404.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { seal } from "./staff-access.mjs";

const ORIGIN = process.env.STORE_E2E_ORIGIN || "";
const SECRET = process.env.STORE_E2E_SECRET || "";
const STAFF = process.env.STORE_E2E_STAFF || "";
const skip = !ORIGIN || !SECRET || !STAFF ? "set STORE_E2E_ORIGIN, STORE_E2E_SECRET and STORE_E2E_STAFF to run" : false;

const staffCookie = () => `cn_staff_session=${seal({ sub: "e2e", email: STAFF, exp: Math.floor(Date.now() / 1000) + 600 }, "staff", SECRET)}`;
const status = async (path, cookie) => (await fetch(`${ORIGIN}${path}`, { headers: cookie ? { cookie } : {}, redirect: "manual" })).status;

test("public: store pages and store APIs are 404", { skip }, async () => {
  for (const path of ["/store", "/store/optics", "/store/optics/any-product", "/api/store/products", "/api/store/products/any-product"]) {
    assert.equal(await status(path), 404, path);
  }
  assert.equal(await status("/api/store/admin"), 401);
});

test("staff: store pages 200; unknown, retired or empty shelf and unknown product 404", { skip }, async () => {
  const cookie = staffCookie();
  for (const path of ["/store", "/api/store/products"]) assert.equal(await status(path, cookie), 200, path);
  const { products } = await (await fetch(`${ORIGIN}/api/store/products`, { headers: { cookie } })).json();
  const stocked = new Set(products.map((product) => product.shelf));
  // Owner rule: a shelf is only there once something is on it.
  for (const slug of ["chassis-stocks", "actions", "barrels", "barreled-actions", "rifles", "optics", "suppressors", "accessories"]) {
    assert.equal(await status(`/store/${slug}`, cookie), stocked.has(slug) ? 200 : 404, slug);
  }
  for (const path of ["/store/not-a-shelf", "/store/triggers", "/store/mounts-rings", "/store/optics/not-a-product", "/store/optics/Bad_Slug"]) {
    assert.equal(await status(path, cookie), 404, path);
  }
  const html = await (await fetch(`${ORIGIN}/store`, { headers: { cookie } })).text();
  assert.match(html, /<meta name="robots" content="noindex, nofollow"\/?>/);
  assert.doesNotMatch(html, /"@type":"(?:Product|Offer)"/);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, "one h1");
});
