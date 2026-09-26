import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CN_COMPANY_ID, CN_COMPANY_NAME, createCnSalesQuotation } from "./cn-odoo.ts";
import { handleQuoteApi } from "./quote-api.ts";
import { booksAutoQueueEnabled, publicSaleOrderNotice, scrubPublicPayload } from "./quote-books-gate.mjs";
import { mutateWorkspace } from "./workspace-store.ts";

const staff = { name: "Editor", email: "editor@example.com" };

function memoryDb(seed?: unknown) {
  let payload = seed === undefined ? null : JSON.stringify(seed);
  const db = {
    read() {
      return payload ? JSON.parse(payload) : null;
    },
    prepare() {
      return {
        async first() {
          return payload ? { payload } : null;
        },
        bind(...values: unknown[]) {
          return {
            async run() {
              payload = String(values[0] ?? "");
              return {};
            },
            async first() {
              return payload ? { payload } : null;
            },
          };
        },
      };
    },
  };
  return db;
}

function post(body: unknown) {
  return new Request("https://customnation.co.za/api/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json", origin: "https://customnation.co.za" },
    body: JSON.stringify(body),
  });
}

test("auto-queue is hard off and notices carry only a sale order id", () => {
  assert.equal(booksAutoQueueEnabled(), false);
  assert.equal(publicSaleOrderNotice(42), "Sales quotation 42");
  assert.equal(publicSaleOrderNotice("42"), "Sales quotation 42");
  assert.equal(publicSaleOrderNotice("https://tngo-tv.odoo.com/odoo/sales/42"), "Sales quotation saved.");
  const scrubbed = scrubPublicPayload({ note: "see https://custom-nation.zenas-capetown.workers.dev/secret" });
  assert.equal(JSON.stringify(scrubbed).includes("workers.dev"), false);
  assert.equal(JSON.stringify(scrubbed).includes("odoo.com"), false);
});

test("site submit lands as new and marking quoted does not call Books", async () => {
  const calls: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (input) => {
    calls.push(String(input));
    return Response.json([]);
  };
  try {
    const db = memoryDb({
      quoteRequests: [
        {
          id: "q-1",
          full_name: "Ada",
          email: "ada@example.com",
          phone: "0820000000",
          status: "new",
          total_cents: 0,
          line_items_json: "[]",
          message: "",
          spec_family: "centrefire",
          created_at: "2026-09-26T00:00:00.000Z",
          updated_at: "2026-09-26T00:00:00.000Z",
        },
      ],
      automation: { autoQueueOdoo: true, autoQueueQuickBooks: true },
      outbox: [],
    });
    const created = await handleQuoteApi(
      db as unknown as D1Database,
      post({ fullName: "Bea", email: "bea@example.com", phone: "0830000000", lines: [{ name: "Stock" }] }),
      null,
    );
    assert.equal(created.status, 200);
    const createdBody = await created.json();
    assert.equal(typeof createdBody.id, "string");
    assert.equal(createdBody.odoo, undefined);
    const saved = db.read();
    const fresh = saved.quoteRequests.find((row: { email: string }) => row.email === "bea@example.com");
    assert.equal(fresh.status, "new");
    assert.equal(fresh.odoo_sale_order_id, undefined);

    const quoted = await handleQuoteApi(
      db as unknown as D1Database,
      post({ action: "update-status", id: "q-1", status: "quoted", totalCents: 150000 }),
      staff,
    );
    assert.equal(quoted.status, 200);
    const after = db.read();
    const quote = after.quoteRequests.find((row: { id: string }) => row.id === "q-1");
    assert.equal(quote.status, "quoted");
    assert.equal(quote.odoo_sale_order_id, undefined);
    assert.equal((after.outbox || []).some((job: { type?: string }) => String(job.type || "").includes("odoo")), false);
    assert.equal(calls.length, 0);

    const anonymous = await handleQuoteApi(
      db as unknown as D1Database,
      post({ action: "send-to-odoo", id: "q-1" }),
      null,
    );
    assert.equal(anonymous.status, 401);
    assert.equal(calls.length, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("Send → Books creates a company 2 partner and sale order and hides hosts", async () => {
  const original = globalThis.fetch;
  const calls: { url: string; body: Record<string, unknown> }[] = [];
  process.env.CN_ODOO_API_KEY = "test-key";
  globalThis.fetch = async (input, init) => {
    const url = String(input);
    const body = JSON.parse(String(init?.body || "{}")) as Record<string, unknown>;
    calls.push({ url, body });
    const context = body.context as { allowed_company_ids?: number[] };
    assert.deepEqual(context.allowed_company_ids, [CN_COMPANY_ID]);
    if (url.endsWith("/res.company/read")) return Response.json([{ id: CN_COMPANY_ID, name: CN_COMPANY_NAME }]);
    if (url.endsWith("/res.partner/search_read")) return Response.json([]);
    if (url.endsWith("/res.partner/create")) {
      const vals = (body.vals_list as Array<{ company_id: number }>)[0];
      assert.equal(vals.company_id, CN_COMPANY_ID);
      return Response.json([11]);
    }
    if (url.endsWith("/product.product/search_read") || url.endsWith("/product.template/search_read")) return Response.json([]);
    if (url.endsWith("/sale.order/create")) {
      const vals = (body.vals_list as Array<{ company_id: number; partner_id: number }>)[0];
      assert.equal(vals.company_id, CN_COMPANY_ID);
      assert.equal(vals.partner_id, 11);
      return Response.json([42]);
    }
    if (url.endsWith("/sale.order/read")) return Response.json([{ id: 42, company_id: [CN_COMPANY_ID, CN_COMPANY_NAME], state: "draft" }]);
    return Response.json({ unexpected: url }, { status: 500 });
  };
  try {
    const db = memoryDb({
      quoteRequests: [
        {
          id: "q-2",
          full_name: "Cara",
          email: "cara@example.com",
          phone: "0840000000",
          status: "reviewing",
          total_cents: 0,
          line_items_json: JSON.stringify([{ name: "Action", code: "ACT" }]),
          message: "Please quote",
          spec_family: "centrefire",
          created_at: "2026-09-26T00:00:00.000Z",
          updated_at: "2026-09-26T00:00:00.000Z",
        },
      ],
      outbox: [],
      clients: [],
      journeys: [],
    });
    const response = await handleQuoteApi(
      db as unknown as D1Database,
      post({ action: "send-to-odoo", id: "q-2", totalCents: 250000, markSent: false }),
      staff,
    );
    const text = JSON.stringify(await response.json());
    assert.equal(response.status, 200);
    assert.match(text, /"saleOrderId":42/);
    assert.match(text, /Sales quotation 42/);
    assert.equal(text.includes("odoo.com"), false);
    assert.equal(text.includes("workers.dev"), false);
    const saved = db.read();
    assert.equal(saved.quoteRequests[0].status, "quoted");
    assert.equal(saved.quoteRequests[0].odoo_sale_order_id, 42);
    assert.equal(saved.quoteRequests[0].total_cents, 250000);
    assert.equal(calls.some((call) => call.url.endsWith("/sale.order/action_quotation_sent")), false);
    assert.equal(calls.every((call) => (call.body.context as { allowed_company_ids: number[] }).allowed_company_ids[0] === 2), true);
  } finally {
    globalThis.fetch = original;
    delete process.env.CN_ODOO_API_KEY;
  }
});

test("a mismatched company never creates a sales quotation", async () => {
  const original = globalThis.fetch;
  const urls: string[] = [];
  process.env.CN_ODOO_API_KEY = "test-key";
  globalThis.fetch = async (input) => {
    const url = String(input);
    urls.push(url);
    if (url.endsWith("/res.company/read")) return Response.json([{ id: 2, name: "Other Company" }]);
    return Response.json([99]);
  };
  try {
    await assert.rejects(() => createCnSalesQuotation({ name: "No", email: "no@example.com" }), /company check failed/);
    assert.equal(urls.some((url) => url.includes("/sale.order/")), false);
    assert.equal(urls.some((url) => url.includes("/res.partner/")), false);
  } finally {
    globalThis.fetch = original;
    delete process.env.CN_ODOO_API_KEY;
  }
});

test("processing the queue cannot blind-send a quotation", async () => {
  const original = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    return Response.json([]);
  };
  try {
    const db = memoryDb({
      outbox: [{ id: "job-1", type: "odoo.sale.quotation", quote_id: "q-1", status: "queued" }],
      automation: { autoQueueOdoo: true },
      quoteRequests: [],
    });
    await mutateWorkspace(db as unknown as D1Database, staff, { action: "process-outbox" });
    await mutateWorkspace(db as unknown as D1Database, staff, {
      action: "save-automation",
      autoQueueOdoo: true,
      autoQueueQuickBooks: true,
    });
    const saved = db.read();
    assert.equal(saved.outbox[0].status, "blocked");
    assert.match(saved.outbox[0].error, /Send → Books/);
    assert.equal(saved.automation.autoQueueOdoo, false);
    assert.equal(saved.automation.autoQueueQuickBooks, false);
    assert.equal(calls, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("Ops copy keeps the human gate and Coming Soon stays on", () => {
  const operations = readFileSync(new URL("../src/routes/operations.tsx", import.meta.url), "utf8");
  const gate = readFileSync(new URL("../src/lib/coming-soon-gate.ts", import.meta.url), "utf8");
  const odoo = readFileSync(new URL("./cn-odoo.ts", import.meta.url), "utf8");
  assert.match(operations, /Send → Books/);
  assert.match(operations, /CRM step after Ops verify/);
  assert.match(operations, /adds or updates the CRM\/Books client and pushes a Sales quotation \(Custom Nation\)/);
  assert.match(operations, /action: "send-to-odoo"/);
  assert.equal(operations.includes("Auto-queue Send to Odoo"), false);
  assert.equal(operations.includes("odoo.com"), false);
  assert.equal(operations.includes("workers.dev"), false);
  assert.match(gate, /export const COMING_SOON_ONLY = true/);
  assert.match(odoo, /CN_COMPANY_NAME = "Custom Nation"/);
  assert.equal(odoo.includes("Shot Bonus"), false);
  assert.equal(odoo.includes("TNGo Media"), false);
  assert.equal(odoo.includes("company_id: 1"), false);
  assert.equal(odoo.includes("company_id: 3"), false);
});
