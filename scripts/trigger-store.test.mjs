import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { storeD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { handleStoreApi } from "../server/store-api.ts";
import { handleOperationsApi } from "../server/operations-api.ts";
import { createOrderRecord } from "../server/operations-store.ts";
import { sendOrdersToTrigger } from "../server/trigger-store.ts";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms.ts";

const staff = { name: "Staff Example", email: "staff@customnation.example" };
const client = { id: "cl-1", name: "Riaan Example", email: "riaan@shopper.example", phone: "0820000000" };
const KEY = "tstore_example";

const call = (handler, path, body, ctx) => handler(path, new Request(`https://customnation.co.za${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), ...ctx);

async function shop(needsApproval) {
  const db = await storeD1();
  await ensureRelationalSchema(db);
  const { product } = await (await call(handleStoreApi, "/api/store/admin", { action: "create", title: "Example mount", brand: "Example", shelf: "actions", slug: "example-mount", priceZar: 1500, needsApproval, summary: "A mount." }, [{ db, staff }])).json();
  await call(handleStoreApi, "/api/store/admin", { action: "publish", id: product.id }, [{ db, staff }]);
  await call(handleStoreApi, "/api/store/cart", { action: "add", productId: product.id, quantity: 2 }, [{ db, staff, client }]);
  const placed = await (await call(handleStoreApi, "/api/store/checkout", { termsAccepted: true, termsVersion: ORDER_TERMS_VERSION, idempotencyKey: "k1" }, [{ db, staff, client }])).json();
  assert.ok(placed.ok, JSON.stringify(placed));
  const sent = [];
  const state = { status: 200 };
  const send = async (url, init) => {
    sent.push({ url, auth: init.headers.authorization, ...JSON.parse(init.body) });
    return new Response("{}", { status: state.status });
  };
  const run = (...key) => sendOrdersToTrigger(db, key.length ? key[0] : KEY, undefined, send);
  const order = (action, more = {}) => call(handleOperationsApi, "/api/operations/orders/action", { action, id: placed.order.id, orderId: placed.order.id, ...more }, [staff, db, {}]);
  return { db, sent, state, run, order, placed };
}

describe("store orders shown in Trigger", () => {
  it("sends nothing without a key, then each order once until it changes", async () => {
    const { db, sent, run, placed } = await shop(false);
    assert.equal(await run(""), 0);
    assert.equal(await run(undefined), 0);
    assert.equal(sent.length, 0);
    // Quotes stay on this site: only orders from the store are sent.
    await createOrderRecord(db, { source: "quote", clientName: "Q", clientEmail: "q@shopper.example", title: "A quote", totalCents: null });
    assert.equal(await run(), 1);
    const [first] = sent;
    assert.equal(first.url, "https://app.tervory.com/api/store-orders");
    assert.equal(first.auth, `Bearer ${KEY}`);
    assert.deepEqual(
      [first.reference, first.status, first.paid, first.total_cents, first.invoice, first.items],
      [placed.order.reference, "confirmed", false, 300000, placed.invoice.number, [{ description: "Example mount", quantity: 2, total_cents: 300000 }]],
    );
    assert.equal(await run(), 0);
    assert.equal(sent.length, 1);
  });

  it("follows an order from the team's check to paid, refunded and cancelled", async () => {
    const { sent, run, order } = await shop(true);
    await run();
    assert.deepEqual([sent.at(-1).status, sent.at(-1).invoice], ["waiting", ""]);
    assert.equal((await order("create-invoice", { totalCents: 300000 })).status, 200);
    await run();
    assert.deepEqual([sent.at(-1).status, sent.at(-1).paid], ["confirmed", false]);
    assert.equal((await order("mark-paid", { amountCents: 100000 })).status, 200);
    assert.equal(await run(), 0, "part of the money is not paid");
    assert.equal((await order("mark-paid", { amountCents: 200000 })).status, 200);
    await run();
    assert.equal(sent.at(-1).paid, true);
    assert.equal((await order("refund", { amountCents: 300000 })).status, 200);
    await run();
    assert.equal(sent.at(-1).paid, false);
    assert.equal((await order("cancel-order", { reason: "Out of stock" })).status, 200);
    await run();
    assert.equal(sent.at(-1).status, "cancelled");
  });

  it("tries again later when Trigger is away or refuses", async () => {
    const { sent, state, run } = await shop(false);
    state.status = 503;
    assert.equal(await run(), 0);
    state.status = 200;
    assert.equal(await run(), 1);
    assert.equal(sent.length, 2);
  });
});
