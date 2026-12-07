import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { accessResponse } from "./staff-access.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { ensureOperationsReady } from "../server/operations-store.ts";
import { handleStoreApi } from "../server/store-api.ts";
import { normalizeCmsHotspotBanner, normalizeCmsSpecial } from "../src/lib/cms-normalizers.ts";
import { asPublishedHotspotBanners } from "../src/lib/hotspot-banner.ts";
import { publicSitemapXml } from "../src/lib/sitemap.ts";

function readRepo(rel) {
  return readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
}

function makeD1() {
  const sqlite = new DatabaseSync(":memory:");
  return {
    sqlite,
    prepare(sql) {
      return {
        args: [],
        bind(...args) {
          this.args = args;
          return this;
        },
        async first() {
          const stmt = sqlite.prepare(sql);
          return stmt.get(...this.args) ?? null;
        },
        async all() {
          const stmt = sqlite.prepare(sql);
          return { results: stmt.all(...this.args) };
        },
        async run() {
          const stmt = sqlite.prepare(sql);
          const info = stmt.run(...this.args);
          return { success: true, meta: { changes: info.changes } };
        },
      };
    },
    async batch(stmts) {
      const out = [];
      for (const s of stmts) out.push(await s.run());
      return out;
    },
    async exec(sql) {
      sqlite.exec(sql);
    },
  };
}

describe("Final code review fixes (Critical 1–4 + Important 1–3)", () => {
  it("C1: server/quote-api.ts enforces termsAccepted === true on accept-quote & syncs relational cn_orders", () => {
    const quoteApi = readRepo("server/quote-api.ts");
    assert.match(quoteApi, /body\.termsAccepted !== true/, "accept-quote must enforce termsAccepted on the server");
    assert.match(quoteApi, /cn_orders/, "accept-quote must support/sync relational cn_orders");
    const opsApi = readRepo("server/operations-api.ts");
    assert.match(opsApi, /commitWorkspace/, "operations-api send-quote should mirror quoted status to legacy workspace when present");
    const portal = readRepo("src/components/client-portal.tsx");
    assert.match(portal, /portal\.orders/, "ClientPortal must render relational portal.orders");
    assert.match(portal, /portal\.orderJourneys/, "ClientPortal must render relational portal.orderJourneys");
  });

  it("C2: TNGO Player posts quote requests to /api/quote, not /api/quote-requests", () => {
    const player = readRepo("src/components/tngo-player.tsx");
    assert.doesNotMatch(player, /\/api\/quote-requests/, "must not call non-existent /api/quote-requests");
    assert.match(player, /fetch\("\/api\/quote"/, "must call /api/quote");
  });

  it("C3a: staff-access.mjs allows /api/store/cart and /api/store/checkout through (enforcing origin on writes)", async () => {
    const env = {
      CUSTOM_NATION_PUBLIC_ORIGIN: "https://customnation.co.za",
      AUTH_SECRET: "test-secret-0123456789abcdef0123456789",
      CUSTOM_NATION_ADMIN_EMAILS: "staff@customnation.co.za",
    };
    const getCart = await accessResponse(
      new Request("https://customnation.co.za/api/store/cart", { method: "GET" }),
      { env },
    );
    assert.equal(getCart, null, "GET /api/store/cart should pass staff-access so handleStoreApi returns 404 when hidden");

    const postCheckout = await accessResponse(
      new Request("https://customnation.co.za/api/store/checkout", {
        method: "POST",
        headers: { origin: "https://customnation.co.za" },
      }),
      { env },
    );
    assert.equal(postCheckout, null, "same-origin POST /api/store/checkout should pass staff-access");

    const badOrigin = await accessResponse(
      new Request("https://customnation.co.za/api/store/checkout", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      }),
      { env },
    );
    assert.equal(badOrigin?.status, 403, "cross-origin POST /api/store/checkout must be rejected with 403");
  });

  it("C3b: guest cart items merge into authenticated client cart on sign-in before checkout", async () => {
    const db = makeD1();
    await ensureOperationsReady(db);
    const staff = { email: "jonathan@customnation.co.za", name: "Jonathan" };
    // Create a priced product
    const createdRes = await handleStoreApi(
      "/api/store/admin",
      new Request("https://customnation.co.za/api/store/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create",
          product: {
            title: "MDT ACC Chassis",
            brand: "MDT",
            slug: "mdt-acc-chassis",
            shelf: "chassis-stocks",
            priceZar: 24500,
            active: true,
          },
        }),
      }),
      { db, staff, hidden: false },
    );
    assert.equal(createdRes.status, 201);
    const { product } = await createdRes.json();

    // Guest adds to cart using x-cn-cart-key
    const guestKey = "guestkey_12345678";
    const addRes = await handleStoreApi(
      "/api/store/cart",
      new Request("https://customnation.co.za/api/store/cart", {
        method: "POST",
        headers: { "content-type": "application/json", "x-cn-cart-key": guestKey },
        body: JSON.stringify({ action: "add", productId: product.id, quantity: 2 }),
      }),
      { db, staff: null, client: null, hidden: false },
    );
    assert.equal(addRes.status, 200);

    // Client signs in and checks out with the same x-cn-cart-key
    const client = { id: "cli-merge-1", name: "Pieter", email: "pieter@example.com", phone: "0821234567" };
    const checkoutRes = await handleStoreApi(
      "/api/store/checkout",
      new Request("https://customnation.co.za/api/store/checkout", {
        method: "POST",
        headers: { "content-type": "application/json", "x-cn-cart-key": guestKey },
        body: JSON.stringify({ termsAccepted: true, idempotencyKey: "merge-idem-1" }),
      }),
      { db, staff: null, client, hidden: false },
    );
    assert.equal(checkoutRes.status, 201, "checkout should merge guest cart into client cart instead of returning empty cart");
    const checkoutJson = await checkoutRes.json();
    assert.equal(checkoutJson.order.total_cents, 4900000);
  });

  it("C4: store product archive/delete soft-archives (archived_at IS NOT NULL, never DELETE FROM store_products)", async () => {
    const storeApi = readRepo("server/store-api.ts");
    assert.doesNotMatch(storeApi, /DELETE FROM store_products/i, "must never hard-delete store_products");
    const storeTab = readRepo("src/components/store-tab.tsx");
    assert.doesNotMatch(storeTab, /Delete product/, "UI should label archive instead of Delete product");

    const db = makeD1();
    await ensureRelationalSchema(db);
    const staff = { email: "jonathan@customnation.co.za", name: "Jonathan" };
    const created = await (
      await handleStoreApi(
        "/api/store/admin",
        new Request("https://customnation.co.za/api/store/admin", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "create",
            product: {
              title: "IBI Carbon Barrel",
              brand: "IBI",
              slug: "ibi-carbon-barrel",
              shelf: "barrels",
              priceZar: 18500,
              active: true,
            },
          }),
        }),
        { db, staff, hidden: false },
      )
    ).json();

    const delRes = await handleStoreApi(
      "/api/store/admin",
      new Request("https://customnation.co.za/api/store/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "delete", id: created.product.id }),
      }),
      { db, staff, hidden: false },
    );
    assert.equal(delRes.status, 200);
    const row = db.sqlite.prepare("SELECT active, archived_at FROM store_products WHERE id = ?").get(created.product.id);
    assert.ok(row, "row must still exist in store_products after archive");
    assert.equal(row.active, 0);
    assert.ok(row.archived_at, "archived_at timestamp must be set");
  });

  it("I1: store_.cart.tsx & store_.checkout.tsx isolate store copy via store-seo.ts and cart button works post-launch", () => {
    const cartRoute = readRepo("src/routes/store_.cart.tsx");
    const checkoutRoute = readRepo("src/routes/store_.checkout.tsx");
    assert.doesNotMatch(cartRoute, /Custom Nation Store/, "must not hardcode store copy in route file");
    assert.doesNotMatch(checkoutRoute, /Custom Nation Store/, "must not hardcode store copy in route file");
    assert.match(cartRoute, /store-seo/, "must dynamically import store-seo");
    assert.match(checkoutRoute, /store-seo/, "must dynamically import store-seo");

    const blocks = readRepo("src/components/store-blocks.tsx");
    assert.match(blocks, /useStoreCartEnabled/, "must expose useStoreCartEnabled so Add-to-Cart stays active once launched");
  });

  it("I2: CMS normalizers convert Hotspot Editor & Special payloads cleanly and /terms preserves 5-point acknowledgment", () => {
    const normalized = normalizeCmsHotspotBanner({
      slug: "mdt-field",
      name: "MDT Field Rig",
      image: "/images/brand-photography/mdt/mdt-acc.jpg",
      placement: "homepage",
      pins: [{ id: "pin-1", label: "MDT ACC Elite", x: 42, y: 55, href: "/brands/mdt" }],
    });
    const published = asPublishedHotspotBanners([normalized]);
    assert.equal(published.length, 1, "CMS Hotspot Editor banner must survive asPublishedHotspotBanners");
    assert.equal(published[0].pins[0].name, "MDT ACC Elite");

    const sp = normalizeCmsSpecial({ slug: "custom-x", name: "Custom X", priceZar: 45000, summary: "Demo" });
    assert.equal(sp.priceCents, 4500000);
    assert.equal(sp.active, true);

    const homeView = readRepo("src/components/public-home-view.tsx");
    assert.match(homeView, /heroTitle/, "Homepage must support cmsHomepage.heroTitle");
    const termsRoute = readRepo("src/routes/terms.tsx");
    assert.match(termsRoute, /ORDER_TERMS_HEADING/, "/terms must enforce verbatim 5-point acknowledgment even with CMS override");
  });

  it("I3: publicSitemapXml includes CMS-published specials and specials_.$slug resolves D1 specials via loader", () => {
    const xml = publicSitemapXml([], [{ slug: "cms-only-special", updatedAt: "2026-12-06T10:00:00Z" }]);
    assert.match(xml, /https:\/\/customnation\.co\.za\/specials\/cms-only-special/);
    const specialRoute = readRepo("src/routes/specials_.$slug.tsx");
    assert.match(specialRoute, /loadPublishedSpecials/, "specials_.$slug must load D1 specials so CMS-only specials do not 404");
  });
});
