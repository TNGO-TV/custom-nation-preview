import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { storeD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { handleStoreApi } from "../server/store-api.ts";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms.ts";
import { readUnifiedInbox } from "../server/operations-store.ts";

describe("store cart & EFT checkout (individual components)", () => {
  const staff = { name: "Jonathan", email: "jonathan@customnation.co.za" };
  const client = { id: "cl-buyer", name: "Riaan Meyer", email: "riaan@example.co.za", phone: "0824445566" };

  async function setup() {
    const db = await storeD1();
    await ensureRelationalSchema(db);
    // Create one priced individual component (Action) and one unpriced component (Get Quote)
    const mk = async (payload) => {
      const res = await handleStoreApi(
        "/api/store/admin",
        new Request("https://customnation.co.za/api/store/admin", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "create", ...payload }),
        }),
        { db, staff },
      );
      assert.equal(res.status, 201);
      const { product } = await res.json();
      await handleStoreApi(
        "/api/store/admin",
        new Request("https://customnation.co.za/api/store/admin", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "publish", id: product.id }),
        }),
        { db, staff },
      );
      return product;
    };
    const priced = await mk({
      slug: "arc-coup-de-grace-short",
      title: "ARC Coup De Grace Short Action",
      brand: "American Rifle Company",
      shelf: "actions",
      priceCents: 2450000,
      summary: "Controlled-round-feed precision bolt action.",
    });
    const unpriced = await mk({
      slug: "ibi-carbon-blank-65",
      title: "IBI 6.5mm Carbon Barrel Blank",
      brand: "International Barrels",
      shelf: "barrels",
      priceCents: null,
      summary: "Match-grade carbon-wrapped barrel blank.",
    });
    return { db, priced, unpriced };
  }

  it("returns 404 on /api/store/cart and /api/store/checkout for public visitors while store is hidden", async () => {
    const { db } = await setup();
    const cartRes = await handleStoreApi(
      "/api/store/cart",
      new Request("https://customnation.co.za/api/store/cart", { method: "GET" }),
      { db, staff: null, hidden: true },
    );
    assert.equal(cartRes.status, 404);
    const checkoutRes = await handleStoreApi(
      "/api/store/checkout",
      new Request("https://customnation.co.za/api/store/checkout", { method: "POST", body: "{}" }),
      { db, staff: null, hidden: true },
    );
    assert.equal(checkoutRes.status, 404);
  });

  it("rejects unpriced Get Quote items in cart, requires mandatory 5-point terms on checkout, creates tax-inclusive EFT invoice, and deduplicates repeat submissions", async () => {
    const { db, priced, unpriced } = await setup();

    // Unpriced item rejected from cart
    const badAdd = await handleStoreApi(
      "/api/store/cart",
      new Request("https://customnation.co.za/api/store/cart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "set", productId: unpriced.id, quantity: 1 }),
      }),
      { db, staff, client, sessionKey: "sess-1" },
    );
    assert.equal(badAdd.status, 400);

    // Priced component added to cart
    const addRes = await handleStoreApi(
      "/api/store/cart",
      new Request("https://customnation.co.za/api/store/cart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "set", productId: priced.id, quantity: 2 }),
      }),
      { db, staff, client, sessionKey: "sess-1" },
    );
    assert.equal(addRes.status, 200);
    const cartData = await addRes.json();
    assert.equal(cartData.totalCents, 4900000);
    assert.equal(cartData.items.length, 1);

    // Checkout without termsAccepted must fail with 400
    const noTerms = await handleStoreApi(
      "/api/store/checkout",
      new Request("https://customnation.co.za/api/store/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ termsAccepted: false, idempotencyKey: "idem-1" }),
      }),
      { db, staff, client, sessionKey: "sess-1" },
    );
    assert.equal(noTerms.status, 400);

    // Checkout with verbatim terms succeeds -> tax_cents === 0, INV-ST-... created
    const okRes = await handleStoreApi(
      "/api/store/checkout",
      new Request("https://customnation.co.za/api/store/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          termsAccepted: true,
          termsVersion: ORDER_TERMS_VERSION,
          idempotencyKey: "idem-1",
        }),
      }),
      { db, staff, client, sessionKey: "sess-1" },
    );
    assert.equal(okRes.status, 201);
    const placed = await okRes.json();
    assert.equal(placed.order.source, "store");
    assert.equal(placed.order.total_cents, 4900000);
    assert.equal(placed.invoice.tax_cents, 0);
    assert.equal(placed.invoice.amount_cents, 4900000);
    assert.match(placed.invoice.number, /^INV-ST-/);

    // Duplicate click with same idempotencyKey returns the same order without creating a second invoice
    const dupRes = await handleStoreApi(
      "/api/store/checkout",
      new Request("https://customnation.co.za/api/store/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          termsAccepted: true,
          termsVersion: ORDER_TERMS_VERSION,
          idempotencyKey: "idem-1",
        }),
      }),
      { db, staff, client, sessionKey: "sess-1" },
    );
    assert.equal(dupRes.status, 200);
    const dupData = await dupRes.json();
    assert.equal(dupData.order.id, placed.order.id);
    assert.equal(dupData.deduplicated, true);

    // Cart is cleared and Operations Inbox shows the new Store order
    const afterCart = await (
      await handleStoreApi(
        "/api/store/cart",
        new Request("https://customnation.co.za/api/store/cart", { method: "GET" }),
        { db, staff, client, sessionKey: "sess-1" },
      )
    ).json();
    assert.equal(afterCart.items.length, 0);

    const inbox = await readUnifiedInbox(db);
    assert.ok(inbox.items.some((i) => i.kind === "store_order" && i.id === placed.order.id));
  });
});
