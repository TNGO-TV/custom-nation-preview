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

  // ---------- options and extras (Jonathan, 23 Dec 2026) ----------

  const menu = (id, name, choices, more = {}) => ({ id, group: "", name, kind: "menu", required: true, hint: "", only: {}, choices: choices.map(([choice, add_cents = 0, only = {}]) => ({ name: choice, add_cents, only })), ...more });
  /** A chassis in two colours, each its own product, with a rail that adds R 500 and only fits the short action. */
  async function chassis() {
    const { db, priced } = await setup();
    const make = async (title, priceCents, more = {}) => {
      const product = await admin(db, { action: "create", title, slug: title.toLowerCase().replaceAll(" ", "-"), brand: "MDT", shelf: "chassis-stocks", priceCents, needsApproval: false });
      await admin(db, { action: "update", id: product.id, product: more });
      return product;
    };
    const black = await make("ACC Black", 3000000, { stockQty: 4 });
    const blue = await make("ACC Blue", 3200000, { stockQty: 2 });
    const main = await make("ACC Elite", 2900000);
    const options = {
      menus: [menu("colour", "Color", [["Black"], ["Blue"]]), menu("inlet", "Action", [["Short"], ["Long"]]), menu("rail", "Rail", [["None"], ["Full length", 50000, { inlet: ["Short"] }]])],
      versions: [{ picks: { colour: "Black" }, productId: black.id }, { picks: { colour: "Blue" }, productId: blue.id }],
      heading: "Complete your build",
      extras: [priced.id],
    };
    await admin(db, { action: "update", id: main.id, product: { options } });
    await admin(db, { action: "publish", id: main.id });
    return { db, priced, black, blue, main, options };
  }
  const open = (db, path) => handleStoreApi(path, new Request(`https://customnation.co.za${path}`), { db, staff: null, client, hidden: false }).then((res) => res.json());
  const choose = (db, productId, picks, more = {}) => call(db, "/api/store/cart", { action: "add", productId, picks, quantity: 1, ...more });

  it("shows a product with its options and extras, and keeps its versions off the shelf", async () => {
    const { db, blue, main, priced } = await chassis();
    await admin(db, { action: "publish", id: blue.id });
    const { products } = await open(db, "/api/store/products");
    assert.ok(!products.some((product) => product.id === blue.id));
    const listed = products.find((product) => product.id === main.id);
    assert.deepEqual([listed.choose, listed.from, listed.priceCents], [true, true, 3000000]);
    const { product } = await open(db, "/api/store/products/acc-elite");
    assert.deepEqual(product.options.versions.map((version) => [version.priceCents, version.available]), [[3000000, true], [3200000, true]]);
    assert.equal(product.options.heading, "Complete your build");
    assert.deepEqual(product.extraProducts.map((extra) => extra.id), [priced.id]);
    assert.doesNotMatch(JSON.stringify(product), /stockQty/);
    assert.equal((await open(db, "/api/store/products/acc-blue")).error, "Not found.");
  });

  it("refuses a product whose options are missing, unknown or do not go together", async () => {
    const { db, main } = await chassis();
    for (const picks of [undefined, {}, { colour: "Blue" }, { colour: "Red", inlet: "Short", rail: "None" }, { colour: "Blue", inlet: "Long", rail: "Full length" }, { colour: "Blue", inlet: "Short", rail: "None", extra: "x" }, "Blue", { colour: 1 }]) {
      assert.equal((await choose(db, main.id, picks)).status, 400, JSON.stringify(picks));
    }
    assert.equal((await open(db, "/api/store/cart")).items.length, 0);
  });

  it("carries the options through the cart, the order and the stock of the right version", async () => {
    const { db, main, black, blue, priced } = await chassis();
    const picks = { colour: "Blue", inlet: "Short", rail: "Full length" };
    assert.equal((await choose(db, main.id, picks)).status, 200);
    await choose(db, priced.id);
    let cart = await (await choose(db, main.id, { colour: "Black", inlet: "Long", rail: "None" })).json();
    assert.deepEqual(cart.items.map((item) => item.unitPriceCents), [3250000, 2450000, 3000000]);
    // Changing the options of a line replaces it.
    const [line] = cart.items;
    cart = await (await choose(db, main.id, { ...picks, rail: "None" }, { instead: line.line })).json();
    assert.equal(cart.items.length, 3);
    assert.ok(!cart.items.some((item) => item.line === line.line));
    assert.equal(cart.totalCents, 3200000 + 2450000 + 3000000);
    assert.equal((await choose(db, main.id, picks, { quantity: 2 })).status, 400, "two lines can't sell more of one version than there is");
    const placed = await (await checkout(db)).json();
    assert.equal(placed.order.total_cents, 8650000);
    assert.deepEqual([stockOf(db, blue.id), stockOf(db, black.id)], [1, 3]);
    const titles = db.raw.prepare("SELECT title FROM cn_order_items WHERE order_id = ?").all(placed.order.id).map((row) => row.title);
    assert.ok(titles.includes("ACC Elite (Color: Blue; Action: Short; Rail: None)"), titles.join());
    assert.equal((await ops(db, { action: "cancel-order", orderId: placed.order.id })).status, 200);
    assert.deepEqual([stockOf(db, blue.id), stockOf(db, black.id)], [2, 4]);
  });

  it("does not order what staff changed after it was put in the cart", async () => {
    const { db, main, options } = await chassis();
    await choose(db, main.id, { colour: "Blue", inlet: "Short", rail: "None" });
    await admin(db, { action: "update", id: main.id, product: { options: { ...options, versions: [], menus: [options.menus[1]] } } });
    assert.equal((await checkout(db)).status, 409);
    assert.equal(db.raw.prepare("SELECT COUNT(*) AS n FROM cn_orders").get().n, 0);
  });

  it("refuses options no client could work through, and keeps the options when something else is saved", async () => {
    const { db, main, options, black } = await chassis();
    const save = (change) => call(db, "/api/store/admin", { action: "update", id: main.id, product: { options: { ...options, ...change } } }, { staff });
    for (const change of [
      { menus: [menu("a", "", [["x"]])], versions: [] },
      { menus: [menu("a", "Size", [])], versions: [] },
      { menus: [menu("a", "Size", [["x"], ["X"]])], versions: [] },
      { menus: [menu("a", "Size", [["x", -1]])], versions: [] },
      { menus: [menu("a", "Size", [["x", 0, { later: ["y"] }]])], versions: [] },
      { versions: [{ picks: { colour: "Green" }, productId: black.id }] },
      { versions: [options.versions[0], options.versions[0]] },
      { versions: [{ picks: { colour: "Black" }, productId: "gone" }] },
      { extras: [main.id] },
      { extras: ["gone"] },
    ]) assert.equal((await save(change)).status, 400, JSON.stringify(change));
    assert.equal((await call(db, "/api/store/admin", { action: "update", id: main.id, product: { options } })).status, 401);
    const saved = await admin(db, { action: "update", id: main.id, product: { summary: "New text." } });
    assert.equal(saved.options.menus.length, 3);
    assert.equal(saved.options.versions.length, 2);
  });

  it("copies options and extras to a shelf without touching what is there, unless asked", async () => {
    const { db, main, priced } = await chassis();
    const other = await admin(db, { action: "create", title: "Other chassis", slug: "other-chassis", brand: "MDT", shelf: "chassis-stocks", priceCents: 1000000 });
    const own = [menu("size", "Size", [["One"]])];
    const kept = await admin(db, { action: "create", title: "Third chassis", slug: "third-chassis", brand: "MDT", shelf: "chassis-stocks", priceCents: 1000000, options: { menus: own } });
    const copy = async (what, replace = false) => (await (await call(db, "/api/store/admin", { action: "copy-options", id: main.id, shelf: "chassis-stocks", what, replace }, { staff })).json()).count;
    const options = (id) => JSON.parse(db.raw.prepare("SELECT options_json FROM store_products WHERE id = ?").get(id).options_json);
    assert.equal(await copy("menus"), 1);
    assert.equal(options(other.id).menus.length, 3);
    assert.equal(options(other.id).versions.length, 0);
    assert.equal(options(kept.id).menus[0].name, "Size");
    assert.equal(await copy("extras"), 2);
    assert.deepEqual(options(kept.id).extras, [priced.id]);
    assert.equal(await copy("menus", true), 2);
    assert.equal(options(kept.id).menus.length, 3);
  });
});
