import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { storeD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { handleStoreApi } from "../server/store-api.ts";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms.ts";
import { readUnifiedInbox } from "../server/operations-store.ts";
import { handleOperationsApi } from "../server/operations-api.ts";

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
      needsApproval: false,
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

  // ---------- faults found in the store check of 22 Dec 2026 ----------

  const call = (db, path, body, extra = {}) =>
    handleStoreApi(
      path,
      new Request(`https://customnation.co.za${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      { db, staff: null, client, hidden: false, ...extra },
    );
  const admin = async (db, body) => {
    const res = await call(db, "/api/store/admin", body, { staff });
    assert.ok(res.status < 300, `admin ${body.action}: ${res.status}`);
    return (await res.json()).product;
  };
  const add = (db, productId, quantity = 1, extra) => call(db, "/api/store/cart", { action: "set", productId, quantity }, extra);
  const checkout = (db, body = {}, extra) => call(db, "/api/store/checkout", { termsAccepted: true, ...body }, extra);
  const ops = (db, body) =>
    handleOperationsApi(
      "/api/operations/orders/action",
      new Request("https://customnation.co.za/api/operations/orders/action", { method: "POST", body: JSON.stringify(body) }),
      staff,
      db,
      { AUTH_SECRET: "test-auth-secret-32-chars-minimum-value" },
    );
  const stockOf = (db, id) => db.raw.prepare("SELECT stock_qty FROM store_products WHERE id = ?").get(id).stock_qty;

  it("never orders an unpublished product, and says which one left the cart", async () => {
    const { db, priced } = await setup();
    assert.equal((await add(db, priced.id)).status, 200);
    await admin(db, { action: "unpublish", id: priced.id });
    const res = await checkout(db);
    assert.equal(res.status, 409);
    const data = await res.json();
    assert.equal(data.code, "CART_CHANGED");
    assert.match(data.error, /ARC Coup De Grace/);
    assert.equal(db.raw.prepare("SELECT COUNT(*) AS n FROM cn_orders").get().n, 0);
    assert.equal((await add(db, priced.id)).status, 404);
  });

  it("asks the client to confirm again when the price changed", async () => {
    const { db, priced } = await setup();
    await add(db, priced.id);
    await admin(db, { action: "update", id: priced.id, product: { priceCents: 9900000 } });
    const res = await checkout(db, { expectedTotalCents: 2450000 });
    assert.equal(res.status, 409);
    assert.equal((await res.json()).cart.totalCents, 9900000);
    assert.equal((await checkout(db, { expectedTotalCents: 9900000 })).status, 201);
  });

  it("sells no more than the counted stock, never shows the count, and gives it back once on cancel", async () => {
    const { db, priced } = await setup();
    await admin(db, { action: "update", id: priced.id, product: { stockQty: 2 } });
    const over = await add(db, priced.id, 99);
    assert.equal(over.status, 400);
    assert.doesNotMatch(JSON.stringify(await over.json()), /stockQty|\b2\b/);
    const other = { client: { ...client, id: "cl-2", email: "two@example.co.za" } };
    const cart = await add(db, priced.id, 2);
    assert.doesNotMatch(JSON.stringify(await cart.json()), /stockQty/);
    assert.equal((await add(db, priced.id, 1, other)).status, 200);
    const placed = await (await checkout(db)).json();
    assert.equal(stockOf(db, priced.id), 0);
    assert.equal((await checkout(db, {}, other)).status, 400);
    assert.equal((await ops(db, { action: "cancel-order", orderId: placed.order.id })).status, 200);
    assert.equal(stockOf(db, priced.id), 2);
    assert.equal((await ops(db, { action: "cancel-order", orderId: placed.order.id })).status, 409);
    assert.equal(stockOf(db, priced.id), 2);
    assert.equal(db.raw.prepare("SELECT status FROM cn_documents WHERE id = ?").get(placed.invoice.id).status, "void");
  });

  it("takes the last one for only one of two buyers at the same moment", async () => {
    const { db, priced } = await setup();
    await admin(db, { action: "update", id: priced.id, product: { stockQty: 1 } });
    const other = { client: { ...client, id: "cl-2", email: "two@example.co.za" } };
    await add(db, priced.id);
    await add(db, priced.id, 1, other);
    const statuses = (await Promise.all([checkout(db), checkout(db, {}, other)])).map((r) => r.status).sort();
    assert.deepEqual(statuses, [201, 400]);
    assert.equal(stockOf(db, priced.id), 0);
  });

  it("makes one order from two clicks at the same moment", async () => {
    const { db, priced } = await setup();
    await admin(db, { action: "update", id: priced.id, product: { stockQty: 5 } });
    await add(db, priced.id);
    const both = await Promise.all([checkout(db, { idempotencyKey: "same" }), checkout(db, { idempotencyKey: "same" })]);
    assert.ok(both.every((r) => r.status < 300 || r.status === 400), both.map((r) => r.status).join());
    assert.equal(db.raw.prepare("SELECT COUNT(*) AS n FROM cn_orders").get().n, 1);
    assert.equal(stockOf(db, priced.id), 4);
  });

  it("holds the invoice on items that need licence papers until staff issue it, with a due date", async () => {
    const { db, priced } = await setup();
    await admin(db, { action: "update", id: priced.id, product: { needsApproval: null } });
    const cart = await (await add(db, priced.id)).json();
    assert.equal(cart.needsApproval, true);
    const placed = await (await checkout(db)).json();
    assert.equal(placed.invoice, null);
    assert.equal(placed.order.status, "new");
    const issued = await (await ops(db, { action: "create-invoice", orderId: placed.order.id })).json();
    assert.equal(issued.order.status, "invoiced");
    assert.match(issued.invoice.due_date, /^\d{4}-\d\d-\d\d$/);
  });

  it("keeps payments honest: part, too much, twice, second invoice, refund and cancel", async () => {
    const { db, priced } = await setup();
    await add(db, priced.id);
    const { order, invoice } = await (await checkout(db)).json();
    assert.match(invoice.due_date, /^\d{4}-\d\d-\d\d$/);
    const pay = (amountCents) => ops(db, { action: "mark-paid", orderId: order.id, ...(amountCents === undefined ? {} : { amountCents }) });
    assert.equal((await ops(db, { action: "archive", orderId: order.id })).status, 409);
    assert.equal((await pay(0)).status, 400);
    assert.equal((await pay(2450001)).status, 400);
    const part = await (await pay(100)).json();
    assert.equal(part.partPaid, true);
    assert.equal(part.order.status, "invoiced");
    assert.equal(part.outstandingCents, 2449900);
    assert.equal((await ops(db, { action: "create-invoice", orderId: order.id, totalCents: 1 })).status, 409);
    const full = await (await pay()).json();
    assert.equal(full.order.status, "paid");
    assert.equal((await pay()).status, 409);
    assert.equal((await ops(db, { action: "create-invoice", orderId: order.id })).status, 409);
    assert.equal(db.raw.prepare("SELECT COUNT(*) AS n FROM cn_receipts").get().n, 2);
    assert.equal((await ops(db, { action: "cancel-order", orderId: order.id })).status, 409);
    assert.equal((await ops(db, { action: "refund", orderId: order.id, amountCents: 2450001 })).status, 400);
    assert.equal((await ops(db, { action: "refund", orderId: order.id })).status, 200);
    assert.equal((await ops(db, { action: "cancel-order", orderId: order.id })).status, 200);
    assert.equal((await ops(db, { action: "update-journey", orderId: order.id, currentStep: "shipped" })).status, 409);
  });

  it("replaces an unpaid invoice with a new number when the price changes", async () => {
    const { db, priced } = await setup();
    await add(db, priced.id);
    const { order, invoice } = await (await checkout(db)).json();
    assert.equal((await ops(db, { action: "create-invoice", orderId: order.id })).status, 409);
    const next = await (await ops(db, { action: "create-invoice", orderId: order.id, totalCents: 2000000 })).json();
    assert.equal(next.invoice.number, `${invoice.number}-2`);
    assert.equal(next.order.total_cents, 2000000);
    assert.equal(db.raw.prepare("SELECT status FROM cn_documents WHERE id = ?").get(invoice.id).status, "void");
  });
});
