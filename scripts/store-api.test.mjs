/**
 * Store API (server/store-api.ts) against a SQLite D1 double with migration 0012 applied.
 * Gate, staff auth, validation, drafts, reorder, photos, settings and rate limits.
 */
import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { storeD1 } from "./d1-sqlite.mjs";
import { accessResponse, seal } from "./staff-access.mjs";
import { handleStoreApi } from "../server/store-api.ts";

const ORIGIN = "https://customnation.co.za";
const STAFF = { email: "staff@example.invalid", name: "Staff" };
const PHOTO = "/images/uploads/0f8c5a8e-7a0b-4b6e-9c1f-1234567890ab.jpg";

let db;
beforeEach(async () => {
  db = await storeD1();
});

function get(path) {
  return new Request(`${ORIGIN}${path}`);
}
function post(body) {
  return new Request(`${ORIGIN}/api/store/admin`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: ORIGIN },
    body: JSON.stringify(body),
  });
}
async function call(path, request, { staff = null, hidden = true, limit } = {}) {
  const response = await handleStoreApi(path, request, { db, staff, hidden, limit });
  assert.ok(response, `${path} handled`);
  return { status: response.status, body: await response.json() };
}
const admin = (body, options = {}) => call("/api/store/admin", post(body), { staff: STAFF, ...options });

const valid = (overrides = {}) => ({
  slug: "test-scope",
  title: "Test Scope 5-25x56",
  brand: "Test Brand",
  shelf: "optics",
  priceZar: "12500",
  summary: "Fake test product.",
  description: "Fake.\n\nNot real.",
  specs: [{ label: "Magnification", value: "5-25x" }],
  images: [{ src: PHOTO, alt: "Test scope" }],
  ...overrides,
});

describe("store API gate while /store is staff preview only", () => {
  it("public reads are a 404, staff reads are 200", async () => {
    for (const path of ["/api/store/products", "/api/store/products/test-scope"]) {
      assert.equal((await call(path, get(path))).status, 404, path);
    }
    assert.equal((await call("/api/store/products", get("/api/store/products"), { staff: STAFF })).status, 200);
  });
  it("defaults to the live gate (STAFF_PREVIEW_ONLY includes /store)", async () => {
    const response = await handleStoreApi("/api/store/products", get("/api/store/products"), { db, staff: null });
    assert.equal(response.status, 404);
  });
  it("after launch (hidden: false) the public sees live products only", async () => {
    await admin({ action: "create", product: valid({ active: true }) });
    await admin({ action: "create", product: valid({ slug: "test-draft", title: "Test Draft" }) });
    const list = await call("/api/store/products", get("/api/store/products"), { hidden: false });
    assert.equal(list.status, 200);
    assert.deepEqual(list.body.products.map((p) => p.slug), ["test-scope"]);
    assert.equal(list.body.products[0].updatedBy, undefined, "no staff emails in public data");
    assert.equal((await call("/api/store/products/test-draft", get("/api/store/products/test-draft"), { hidden: false })).status, 404);
    assert.equal((await call("/api/store/products/test-draft", get("/api/store/products/test-draft?preview=1"), { hidden: false })).status, 404);
    assert.equal((await call("/api/store/products/test-draft", get("/api/store/products/test-draft?preview=1"), { staff: STAFF })).status, 200);
    assert.equal((await call("/api/store/products/nope", get("/api/store/products/nope"), { staff: STAFF })).status, 404);
    assert.equal((await call("/api/store/products/..%2Fx", get("/api/store/products/..%2Fx"), { staff: STAFF })).status, 404);
  });
  it("the access layer lets store reads through to the handler and keeps admin staff-only", async () => {
    const env = { AUTH_SECRET: "store-api-test-secret-value-32-chars", CUSTOM_NATION_PUBLIC_ORIGIN: ORIGIN, CUSTOM_NATION_ADMIN_EMAILS: STAFF.email };
    assert.equal(await accessResponse(get("/api/store/products"), { env }), null);
    assert.equal(await accessResponse(get("/api/store/products/test-scope"), { env }), null);
    assert.equal((await accessResponse(get("/api/store/admin"), { env })).status, 401);
    assert.equal((await accessResponse(post({ action: "create" }), { env })).status, 401);
    const cookie = `cn_staff_session=${seal({ sub: "t", email: STAFF.email, exp: Math.floor(Date.now() / 1000) + 600 }, "staff", env.AUTH_SECRET)}`;
    const foreign = new Request(`${ORIGIN}/api/store/admin`, { method: "POST", headers: { cookie, origin: "https://evil.example" }, body: "{}" });
    assert.equal((await accessResponse(foreign, { env })).status, 403);
    const own = new Request(`${ORIGIN}/api/store/admin`, { method: "POST", headers: { cookie, origin: ORIGIN }, body: "{}" });
    assert.equal(await accessResponse(own, { env }), null);
  });
});

describe("staff auth", () => {
  it("a public user can't list drafts or write", async () => {
    assert.equal((await call("/api/store/admin", get("/api/store/admin"))).status, 401);
    for (const action of ["create", "update", "publish", "unpublish", "delete", "reorder", "attach-image", "settings"]) {
      assert.equal((await call("/api/store/admin", post({ action, product: valid() }))).status, 401, action);
    }
    const rows = db.raw.prepare("SELECT COUNT(*) AS n FROM store_products").get();
    assert.equal(rows.n, 0);
  });
  it("public reads only allow GET", async () => {
    const response = await call("/api/store/products", new Request(`${ORIGIN}/api/store/products`, { method: "POST", body: "{}" }), { staff: STAFF });
    assert.equal(response.status, 405);
  });
});

describe("validation", () => {
  const cases = [
    ["bad slug", { slug: "Bad Slug" }, "slug"],
    ["slug with path", { slug: "../x" }, "slug"],
    ["unknown shelf", { shelf: "cart" }, "shelf"],
    ["negative price", { priceZar: "-1" }, "price"],
    ["text price", { priceZar: "lots" }, "price"],
    ["huge price", { priceZar: "1000000000" }, "price"],
    ["missing title", { title: "" }, "title"],
    ["long title", { title: "x".repeat(121) }, "title"],
    ["missing brand", { brand: " " }, "brand"],
    ["long brand", { brand: "x".repeat(61) }, "brand"],
    ["off-site photo", { images: [{ src: "https://evil.example/a.jpg", alt: "" }] }, "images"],
    ["protocol-relative photo", { images: [{ src: "//evil.example/a.jpg", alt: "" }] }, "images"],
    ["svg upload", { images: [{ src: "/images/uploads/0f8c5a8e-7a0b-4b6e-9c1f-1234567890ab.svg", alt: "" }] }, "images"],
    ["half a spec", { specs: [{ label: "Weight", value: "" }] }, "specs"],
    ["VAT copy", { summary: "Price excl. VAT" }, "summary"],
    ["stock copy", { description: "Only 2 in stock" }, "description"],
    ["licence label", { specs: [{ label: "Note", value: "Licence required" }] }, "specs"],
    ["price on request", { title: "Scope (price on request)" }, "title"],
  ];
  for (const [name, overrides, field] of cases) {
    it(`rejects ${name}`, async () => {
      const result = await admin({ action: "create", product: valid(overrides) });
      assert.equal(result.status, 400, JSON.stringify(result.body));
      assert.equal(result.body.field, field);
    });
  }
  it("accepts a blank price as Get Quote, and 0", async () => {
    const quote = await admin({ action: "create", product: valid({ priceZar: "" }) });
    assert.equal(quote.status, 201);
    assert.equal(quote.body.product.priceCents, null);
    assert.equal(quote.body.product.active, false, "new products are drafts");
    const zero = await admin({ action: "create", product: valid({ slug: "free-item", priceZar: "0" }) });
    assert.equal(zero.body.product.priceCents, 0);
    const cents = await admin({ action: "create", product: valid({ slug: "with-cents", priceZar: "R 1 234,50" }) });
    assert.equal(cents.body.product.priceCents, 123_450);
  });
  it("keeps slugs unique", async () => {
    await admin({ action: "create", product: valid() });
    const again = await admin({ action: "create", product: valid() });
    assert.equal(again.status, 400);
    assert.equal(again.body.field, "slug");
  });
  it("rejects bodies it can't read", async () => {
    const bad = new Request(`${ORIGIN}/api/store/admin`, { method: "POST", headers: { origin: ORIGIN }, body: "not json" });
    assert.equal((await call("/api/store/admin", bad, { staff: STAFF })).status, 400);
    assert.equal((await admin({ action: "launch-rockets" })).status, 400);
    assert.equal((await admin({ action: "update", id: "missing", product: {} })).status, 404);
  });
});

describe("staff CRUD", () => {
  it("creates, updates, publishes, unpublishes and deletes, recording who did it", async () => {
    const created = (await admin({ action: "create", product: valid() })).body.product;
    assert.equal(created.updatedBy, STAFF.email);
    const updated = await admin({ action: "update", id: created.id, product: { priceZar: "", title: "Test Scope Renamed" } });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.product.priceCents, null);
    assert.equal(updated.body.product.title, "Test Scope Renamed");
    assert.equal(updated.body.product.brand, "Test Brand", "untouched fields stay");
    assert.equal((await admin({ action: "publish", id: created.id })).body.product.active, true);
    assert.equal((await call("/api/store/products", get("/api/store/products"), { staff: STAFF })).body.products.length, 1);
    assert.equal((await admin({ action: "unpublish", id: created.id })).body.product.active, false);
    assert.equal((await call("/api/store/products", get("/api/store/products"), { staff: STAFF })).body.products.length, 0);
    assert.equal((await admin({ action: "delete", id: created.id })).status, 200);
    assert.equal((await call("/api/store/admin", get("/api/store/admin"), { staff: STAFF })).body.products.length, 0);
  });
  it("features a product (top of its shelf) and takes it out again", async () => {
    const created = (await admin({ action: "create", product: valid({ active: true }) })).body.product;
    assert.equal(created.featured, false, "new products are not featured");
    assert.equal((await admin({ action: "update", id: created.id, product: { featured: true } })).body.product.featured, true);
    const live = (await call("/api/store/products", get("/api/store/products"), { staff: STAFF })).body.products;
    assert.equal(live[0].featured, true);
    assert.equal(live[0].title, created.title, "a featured toggle leaves the rest alone");
    assert.equal((await admin({ action: "update", id: created.id, product: { featured: false } })).body.product.featured, false);
    const second = (await admin({ action: "create", product: valid({ slug: "second-scope", featured: true }) })).body.product;
    assert.equal(second.featured, true, "can be featured when created");
  });
  it("a product left on a retired shelf never reaches shoppers", async () => {
    const created = (await admin({ action: "create", product: valid({ active: true }) })).body.product;
    db.raw.prepare("UPDATE store_products SET shelf = 'triggers' WHERE id = ?").run(created.id);
    const open = { staff: null, hidden: false };
    assert.equal((await call("/api/store/products", get("/api/store/products"), open)).body.products.length, 0);
    assert.equal((await call(`/api/store/products/${created.slug}`, get(`/api/store/products/${created.slug}`), open)).status, 404);
    assert.equal((await call("/api/store/admin", get("/api/store/admin"), { staff: STAFF })).body.products.length, 1, "staff still see it to move it");
  });
  it("reorders a shelf and the public order follows", async () => {
    const ids = [];
    for (const slug of ["one-item", "two-item", "three-item"]) {
      ids.push((await admin({ action: "create", product: valid({ slug, title: slug, active: true }) })).body.product.id);
    }
    assert.equal((await admin({ action: "reorder", ids: [ids[2], ids[0], ids[1]] })).status, 200);
    const list = await call("/api/store/products", get("/api/store/products"), { staff: STAFF });
    assert.deepEqual(list.body.products.map((p) => p.slug), ["three-item", "one-item", "two-item"]);
    assert.equal((await admin({ action: "reorder", ids: [ids[0], ids[0]] })).status, 400);
    assert.equal((await admin({ action: "reorder", ids: ["nope"] })).status, 404);
  });
  it("attaches same-site photos only, up to the limit", async () => {
    const created = (await admin({ action: "create", product: valid({ images: [] }) })).body.product;
    const ok = await admin({ action: "attach-image", id: created.id, src: PHOTO, alt: "Side view" });
    assert.deepEqual(ok.body.product.images, [{ src: PHOTO, alt: "Side view" }]);
    assert.equal((await admin({ action: "attach-image", id: created.id, src: "https://evil.example/x.jpg", alt: "" })).status, 400);
  });
  it("saves the store hero (same-site, with alt text) and intro", async () => {
    assert.equal((await admin({ action: "settings", heroImage: "https://evil.example/h.jpg", heroAlt: "x", intro: "" })).status, 400);
    assert.equal((await admin({ action: "settings", heroImage: PHOTO, heroAlt: "", intro: "" })).body.field, "heroAlt");
    const saved = await admin({ action: "settings", heroImage: PHOTO, heroAlt: "Shooter on a ridge", heroRight: true, intro: "Our shelves." });
    assert.equal(saved.status, 200);
    const read = await call("/api/store/products", get("/api/store/products"), { staff: STAFF });
    assert.deepEqual([read.body.settings.heroImage, read.body.settings.heroAlt, read.body.settings.heroRight, read.body.settings.intro], [PHOTO, "Shooter on a ridge", true, "Our shelves."]);
  });
  it("drops stored photos that no longer pass the same-site rule", async () => {
    const created = (await admin({ action: "create", product: valid({ active: true }) })).body.product;
    db.raw.prepare("UPDATE store_products SET images_json = ? WHERE id = ?").run(JSON.stringify([{ src: "https://evil.example/x.jpg", alt: "" }, { src: PHOTO, alt: "ok" }]), created.id);
    const list = await call("/api/store/products", get("/api/store/products"), { staff: STAFF });
    assert.deepEqual(list.body.products[0].images, [{ src: PHOTO, alt: "ok" }]);
  });
});

describe("rate limits and missing tables", () => {
  it("answers 429 when the limiter says so", async () => {
    const limit = async () => {
      throw Object.assign(new Error("slow down"), { status: 429 });
    };
    assert.equal((await call("/api/store/products", get("/api/store/products"), { hidden: false, limit })).status, 429);
    assert.equal((await admin({ action: "create", product: valid() }, { limit })).status, 429);
  });
  it("public reads use the connection key; staff writes use the staff email", async () => {
    const keys = [];
    const limit = async (key) => {
      keys.push(key);
    };
    await handleStoreApi("/api/store/products", get("/api/store/products"), { db, staff: null, hidden: false, limit, clientKey: "1.2.3.4" });
    await handleStoreApi("/api/store/admin", post({ action: "create", product: valid() }), { db, staff: STAFF, limit });
    assert.deepEqual(keys, ["store-read:1.2.3.4", `store-write:${STAFF.email}`]);
  });
  it("before the migration: reads are empty, writes say what is missing", async () => {
    const bare = (await import("./d1-sqlite.mjs")).sqliteD1();
    const read = await handleStoreApi("/api/store/products", get("/api/store/products"), { db: bare, staff: STAFF });
    assert.equal(read.status, 200);
    assert.deepEqual((await read.json()).products, []);
    const write = await handleStoreApi("/api/store/admin", post({ action: "create", product: valid() }), { db: bare, staff: STAFF });
    assert.equal(write.status, 503);
    assert.match((await write.json()).error, /0012_store_products/);
  });
});
