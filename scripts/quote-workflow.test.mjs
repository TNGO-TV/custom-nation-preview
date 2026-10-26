import { describe, test, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { env as workerEnv } from "./cloudflare-workers-stub.mjs";
import { workspaceD1, workspaceSnapshot } from "./d1-sqlite.mjs";
import { handleClientAuthApi } from "../server/client-auth-api.ts";
import { handleQuoteApi } from "../server/quote-api.ts";
import { handleGoCustomPricesApi } from "../server/go-custom-api.ts";
import { mutateWorkspace } from "../server/workspace-store.ts";
import { commitWorkspace } from "../server/workspace-row.ts";

const ORIGIN = "https://customnation.co.za";
const SECRET = "quote-workflow-test-secret-".repeat(2);
const MARKER = "TEST QUOTE DO NOT PROCESS";
const staff = { name: "Editor", email: "editor@example.com" };
const shopper = {
  fullName: "TEST QUOTE DO NOT PROCESS",
  email: "test-quote-do-not-process@example.com",
  phone: "082 000 0001",
  city: "Test City",
  consent: true,
};

let outbox = [];
let waOutbox = [];
let odooCalls = [];
const realFetch = globalThis.fetch;

globalThis.fetch = async (url, init = {}) => {
  const target = String(url);
  if (target.startsWith("https://api.mail.hostinger.com/")) {
    outbox.push(JSON.parse(String(init.body || "{}")));
    return new Response(null, { status: 204 });
  }
  if (target.startsWith("https://graph.facebook.com/")) {
    waOutbox.push(JSON.parse(String(init.body || "{}")));
    return Response.json({ messages: [{ id: "wamid.test" }] });
  }
  if (target.startsWith("https://tngo-tv.odoo.com/json/2/")) {
    const path = target.slice("https://tngo-tv.odoo.com/json/2/".length);
    const [model, method] = path.split("/");
    const body = JSON.parse(String(init.body || "{}"));
    odooCalls.push({ model, method, body });
    if (body.context?.allowed_company_ids?.length !== 1 || body.context.allowed_company_ids[0] !== 2) {
      return Response.json({ error: "company" }, { status: 400 });
    }
    return Response.json(odooResult(model, method, body));
  }
  throw new Error(`Unexpected network call in test: ${target}`);
};

after(() => {
  globalThis.fetch = realFetch;
});

function odooResult(model, method, body) {
  if (model === "res.company" && method === "read") return [{ id: 2, name: "Custom Nation" }];
  if (model === "res.partner.category" && method === "search_read") return [{ id: 9 }];
  if (model === "res.partner" && method === "search_read") return [];
  if (model === "res.partner" && method === "create") {
    assert.equal(body.vals_list[0].company_id, 2);
    return [42];
  }
  if (model === "product.product" && method === "search_read") return [];
  if (model === "product.template" && method === "search_read") return [];
  if (model === "sale.order" && method === "create") {
    assert.equal(body.vals_list[0].company_id, 2);
    assert.match(String(body.vals_list[0].note || ""), /TEST QUOTE DO NOT PROCESS/);
    return [9001];
  }
  if (model === "sale.order" && method === "read") return [{ id: 9001, company_id: [2, "Custom Nation"], state: "draft" }];
  if (model === "sale.order" && method === "fields_get") return { opportunity_id: { type: "many2one" }, company_id: { type: "many2one" } };
  if (model === "sale.order" && method === "write") return true;
  if (model === "sale.order.line" && method === "search_read") return [];
  if (model === "crm.lead" && method === "fields_get") return { type: { type: "selection" }, company_id: { type: "many2one" } };
  if (model === "crm.lead" && method === "search_read") return [];
  if (model === "crm.lead" && method === "create") {
    assert.equal(body.vals_list[0].company_id, 2);
    assert.equal(body.vals_list[0].type, "opportunity");
    return [77];
  }
  if (model === "crm.lead" && method === "read") return [{ id: 77, company_id: [2, "Custom Nation"] }];
  if (model === "mail.activity.type" && method === "search_read") return [{ id: 1, name: "To-Do", category: "default" }];
  if (model === "mail.activity" && method === "fields_get") return { company_id: { type: "many2one" } };
  if (model === "mail.activity" && method === "create") {
    assert.equal(body.vals_list[0].company_id, 2);
    return [5];
  }
  if (model === "mail.mail" && method === "create") {
    outbox.push({
      to: String(body.vals_list[0].email_to || ""),
      subject: String(body.vals_list[0].subject || ""),
      html: String(body.vals_list[0].body_html || ""),
    });
    return [11];
  }
  if (model === "mail.mail" && method === "send") return true;
  if (model === "mail.mail" && method === "read") return [{ state: "sent" }];
  throw new Error(`Unmocked Odoo ${model}/${method}`);
}

function configureWorker(extra = {}) {
  for (const key of Object.keys(workerEnv)) delete workerEnv[key];
  Object.assign(workerEnv, {
    AUTH_SECRET: SECRET,
    HOSTINGER_AGENTIC_EMAIL_API_KEY: "test-token",
    HOSTINGER_MAILBOX_RESOURCE_ID: "mailbox-1",
    CN_STAFF_NOTIFY_TO: "sales@example.test",
    ...extra,
  });
}

let ipCounter = 0;
function req(path, { method = "GET", body, cookie } = {}) {
  const headers = { origin: ORIGIN, "cf-connecting-ip": `198.51.100.${(ipCounter++ % 200) + 1}` };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (cookie) headers.cookie = cookie;
  return new Request(`${ORIGIN}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
}

const cookiePair = (response) => (response.headers.get("set-cookie") || "").split(";", 1)[0];
const codeFor = (email) => {
  const mail = [...outbox].reverse().find((item) => String(item.to).includes(email.toLowerCase()) && /code/i.test(item.subject));
  return mail?.subject.match(/(\d{6})/)?.[1] || "";
};

async function signUp(db) {
  const registered = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", body: shopper }));
  assert.equal(registered.status, 200, await registered.clone().text());
  const verified = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", body: { email: shopper.email, code: codeFor(shopper.email) } }),
  );
  assert.equal(verified.status, 200, await verified.clone().text());
  return cookiePair(verified);
}

describe("quote workflow", { concurrency: false }, () => {
  beforeEach(() => {
    outbox = [];
    waOutbox = [];
    odooCalls = [];
    configureWorker();
  });

  test("a shopper total is ignored, mail goes out, and staff Send to Odoo opens company 2 then the quote is closed", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    outbox = [];
    const created = await handleQuoteApi(
      db,
      req("/api/quote", {
        method: "POST",
        cookie,
        body: {
          source: "test",
          lines: [{ name: "TEST QUOTE DO NOT PROCESS barrel", qty: 1 }],
          message: MARKER,
          totalCents: 999999,
          website: "", acceptTerms: true,
        },
      }),
      null,
    );
    assert.equal(created.status, 200, await created.clone().text());
    const { id } = await created.json();
    const stored = workspaceSnapshot(db).quoteRequests.find((row) => row.id === id);
    assert.equal(stored.total_cents, 0);
    assert.equal(stored.status, "new");
    assert.match(stored.message, /TEST QUOTE DO NOT PROCESS/);
    assert.equal(odooCalls.some((call) => call.model === "sale.order"), false);
    assert.ok(outbox.some((mail) => mail.subject.includes("New quote request") && mail.html.includes(MARKER)));
    assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email) && /received your quote request/i.test(mail.subject)));
    assert.equal(waOutbox.length, 0);

    configureWorker({ CN_ODOO_API_KEY: "test-odoo-key" });
    const sent = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "send-to-odoo", id } }),
      staff,
    );
    assert.equal(sent.status, 200, await sent.clone().text());
    const payload = await sent.json();
    assert.equal(payload.companyId, 2);
    assert.equal(payload.saleOrderId, 9001);
    assert.equal(payload.opportunityId, 77);
    assert.equal(JSON.stringify(payload).includes("odoo.com"), false);
    const sale = odooCalls.find((call) => call.model === "sale.order" && call.method === "create");
    const lead = odooCalls.find((call) => call.model === "crm.lead" && call.method === "create");
    assert.ok(sale);
    assert.ok(lead);
    assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).odoo_sale_order_id, 9001);

    const closed = await handleQuoteApi(db, req("/api/quote", { method: "POST", body: { action: "deny", id } }), staff);
    assert.equal(closed.status, 200, await closed.clone().text());
    assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).status, "closed");
  });

  test("automatic Send to Odoo follows the same company 2 quotation when the switch is on", async () => {
    const db = await workspaceD1();
    await mutateWorkspace(db, staff, { action: "save-automation", autoQueueOdoo: true, autoPublishQuoteDocument: false });
    configureWorker({ CN_ODOO_API_KEY: "test-odoo-key" });
    const cookie = await signUp(db);
    odooCalls = [];
    const created = await handleQuoteApi(
      db,
      req("/api/quote", {
        method: "POST",
        cookie,
        body: { lines: [{ name: "Auto TEST QUOTE DO NOT PROCESS", qty: 1 }], message: MARKER , acceptTerms: true },
      }),
      null,
    );
    assert.equal(created.status, 200, await created.clone().text());
    const { id } = await created.json();
    assert.ok(odooCalls.some((call) => call.model === "sale.order" && call.method === "create"));
    assert.ok(odooCalls.some((call) => call.model === "crm.lead" && call.method === "create"));
    const row = workspaceSnapshot(db).quoteRequests.find((item) => item.id === id);
    assert.equal(row.odoo_sale_order_id, 9001);
    assert.equal(row.books_opportunity_id, 77);
    const closed = await handleQuoteApi(db, req("/api/quote", { method: "POST", body: { action: "deny", id } }), staff);
    assert.equal(closed.status, 200);
    assert.equal(workspaceSnapshot(db).quoteRequests.find((item) => item.id === id).status, "closed");
  });

  test("WhatsApp is the sign-in gate, not a quote notification", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    configureWorker({
      WHATSAPP_TOKEN: "wa-token",
      WHATSAPP_PHONE_NUMBER_ID: "123",
      WHATSAPP_OTP_TEMPLATE: "sign_up_otp",
    });
    waOutbox = [];
    const blocked = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true } }),
      null,
    );
    assert.equal(blocked.status, 403);
    assert.equal((await blocked.json()).code, "WHATSAPP_REQUIRED");
    assert.equal(waOutbox.length, 0);
    assert.equal(workspaceSnapshot(db).quoteRequests.length, 0);
  });

  test("Go Custom prices are one total per card and the formula stays off the client", async () => {
    const hidden = await handleGoCustomPricesApi(req("/api/go-custom/prices"));
    assert.equal(hidden.status, 200);
    const body = await hidden.json();
    assert.equal(Object.hasOwn(body, "prices"), true);
    assert.equal(JSON.stringify(body).includes("list_price"), false);
    assert.equal(JSON.stringify(body).includes("terms"), false);
    assert.ok(Object.values(body.prices).every((value) => value === null));

    const clientFiles = [
      "src/lib/go-custom-cards.ts",
      "src/components/go-custom-page.tsx",
      "src/components/rifle-configurator.tsx",
      "src/components/cpq-shell.tsx",
    ];
    for (const file of clientFiles) {
      const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
      assert.doesNotMatch(source, /go-custom-price|cardFromPrice|priceForBuild|list_price|configurator-price/, file);
    }
  });

  test("a honeypot submission stores nothing", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    const ignored = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER }], message: MARKER, website: "https://spam.example" , acceptTerms: true} }),
      null,
    );
    assert.equal(ignored.status, 200);
    assert.equal((await ignored.json()).id, "ignored");
    assert.equal(workspaceSnapshot(db).quoteRequests.length, 0);
  });


  test("a signed-in shopper must accept terms before a quote is created", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    const missing = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER } }),
      null,
    );
    assert.equal(missing.status, 400);
    assert.equal((await missing.json()).code, "TERMS_REQUIRED");
    assert.equal(workspaceSnapshot(db).quoteRequests.length, 0);

    const denied = await handleQuoteApi(
      db,
      req("/api/quote", {
        method: "POST",
        cookie,
        body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER, acceptTerms: false },
      }),
      null,
    );
    assert.equal(denied.status, 400);
    assert.equal((await denied.json()).code, "TERMS_REQUIRED");
    assert.equal(workspaceSnapshot(db).quoteRequests.length, 0);

    const created = await handleQuoteApi(
      db,
      req("/api/quote", {
        method: "POST",
        cookie,
        body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER, acceptTerms: true },
      }),
      null,
    );
    assert.equal(created.status, 200, await created.clone().text());
    assert.equal(workspaceSnapshot(db).quoteRequests.length, 1);
  });

  test("marking quoted emails the client and sends cn_quote_ready when WhatsApp is verified", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    // Confirm WhatsApp on the client record (same shape as verifyWhatsApp).
    await commitWorkspace(db, (state) => {
      const client = state.clients.find((row) => String(row.email || "").toLowerCase() === shopper.email.toLowerCase());
      assert.ok(client);
      client.phone = "27820000001";
      client.whatsapp_verified = true;
      client.whatsapp_verified_at = new Date().toISOString();
    });
    configureWorker({
      WHATSAPP_TOKEN: "wa-token",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
    });
    outbox = [];
    waOutbox = [];
    const created = await handleQuoteApi(
      db,
      req("/api/quote", {
        method: "POST",
        cookie,
        body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true },
      }),
      null,
    );
    // Without OTP template, quote gate is off — create succeeds.
    assert.equal(created.status, 200, await created.clone().text());
    const { id } = await created.json();
    outbox = [];
    waOutbox = [];
    const quoted = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted", totalCents: 125000 } }),
      staff,
    );
    assert.equal(quoted.status, 200, await quoted.clone().text());
    assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).status, "quoted");
    assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email) && /quotation .* is ready/i.test(mail.subject)));
    assert.equal(waOutbox.length, 1);
    const wa = waOutbox[0];
    assert.equal(wa.to, "27820000001");
    assert.equal(wa.template.name, "cn_quote_ready");
    assert.deepEqual(wa.template.language, { code: "en" });
    assert.deepEqual(wa.template.components[0].parameters.map((p) => p.text), ["TEST", id.slice(0, 8).toUpperCase()]);
  });

  test("no WhatsApp quote notice when mobile is unverified or secrets are missing", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    outbox = [];
    waOutbox = [];
    const created = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true } }),
      null,
    );
    const { id } = await created.json();

    // Secrets + template present but mobile not verified → no WA.
    configureWorker({ WHATSAPP_TOKEN: "wa-token", WHATSAPP_PHONE_NUMBER_ID: "1343450212187429", WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready" });
    outbox = [];
    waOutbox = [];
    let quoted = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
      staff,
    );
    assert.equal(quoted.status, 200);
    assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email)));
    assert.equal(waOutbox.length, 0);

    // Reset to reviewing then try with verified mobile but no secrets.
    await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "reviewing" } }),
      staff,
    );
    await commitWorkspace(db, (state) => {
      const client = state.clients.find((row) => String(row.email || "").toLowerCase() === shopper.email.toLowerCase());
      client.phone = "27820000001";
      client.whatsapp_verified = true;
    });
    configureWorker({}); // clears WA secrets; keep mail for email path
    configureWorker({ HOSTINGER_AGENTIC_EMAIL_API_KEY: "test-token", HOSTINGER_MAILBOX_RESOURCE_ID: "mailbox-1", CN_STAFF_NOTIFY_TO: "sales@example.test" });
    outbox = [];
    waOutbox = [];
    quoted = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
      staff,
    );
    assert.equal(quoted.status, 200);
    assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email)));
    assert.equal(waOutbox.length, 0);
  });

  test("WhatsApp 5xx does not fail the email or the quoted status change", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    await commitWorkspace(db, (state) => {
      const client = state.clients.find((row) => String(row.email || "").toLowerCase() === shopper.email.toLowerCase());
      client.phone = "27820000001";
      client.whatsapp_verified = true;
    });
    const created = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true } }),
      null,
    );
    const { id } = await created.json();
    configureWorker({
      WHATSAPP_TOKEN: "wa-token",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
    });
    const realFetchInner = globalThis.fetch;
    globalThis.fetch = async (url, init = {}) => {
      if (String(url).startsWith("https://graph.facebook.com/")) {
        return new Response(JSON.stringify({ error: { code: 500 } }), { status: 500 });
      }
      return realFetchInner(url, init);
    };
    try {
      outbox = [];
      const quoted = await handleQuoteApi(
        db,
        req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
        staff,
      );
      assert.equal(quoted.status, 200, await quoted.clone().text());
      assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).status, "quoted");
      assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email) && /ready/i.test(mail.subject)));
    } finally {
      globalThis.fetch = realFetchInner;
    }
  });

  test("empty client.phone with quote.phone set does not call Graph", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    const created = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true } }),
      null,
    );
    const { id } = await created.json();
    // Quote keeps the shopper phone; client.phone is cleared after (verification stores the confirmed number there).
    await commitWorkspace(db, (state) => {
      const client = state.clients.find((row) => String(row.email || "").toLowerCase() === shopper.email.toLowerCase());
      assert.ok(client);
      client.phone = "";
      client.whatsapp_verified = true;
      client.whatsapp_verified_at = new Date().toISOString();
    });
    const quote = workspaceSnapshot(db).quoteRequests.find((row) => row.id === id);
    assert.ok(String(quote.phone || "").replace(/\D/g, "").length > 0, "quote.phone must be present for this case");
    configureWorker({
      WHATSAPP_TOKEN: "wa-token",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
    });
    outbox = [];
    waOutbox = [];
    const quoted = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
      staff,
    );
    assert.equal(quoted.status, 200, await quoted.clone().text());
    assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).status, "quoted");
    assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email) && /ready/i.test(mail.subject)));
    assert.equal(waOutbox.length, 0);
  });

  test("WhatsApp helper throw still returns 200 with quoted status and email", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    await commitWorkspace(db, (state) => {
      const client = state.clients.find((row) => String(row.email || "").toLowerCase() === shopper.email.toLowerCase());
      assert.ok(client);
      client.phone = "27820000001";
      client.whatsapp_verified = true;
      client.whatsapp_verified_at = new Date().toISOString();
    });
    const created = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true } }),
      null,
    );
    const { id } = await created.json();
    configureWorker({
      WHATSAPP_TOKEN: "wa-token",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
    });
    // update-status: (1) route loadWorkspace (2) commitWorkspace read (3) helper loadWorkspace — fail the helper read.
    let workspaceReads = 0;
    const rawPrepare = db.prepare.bind(db);
    db.prepare = (sql) => {
      const textSql = String(sql);
      if (/SELECT\s+payload,\s*revision\s+FROM\s+cn_workspace_state/i.test(textSql)) {
        workspaceReads += 1;
        if (workspaceReads >= 3) throw new Error("simulated loadWorkspace failure");
      }
      return rawPrepare(sql);
    };
    try {
      outbox = [];
      waOutbox = [];
      const quoted = await handleQuoteApi(
        db,
        req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
        staff,
      );
      assert.equal(quoted.status, 200, await quoted.clone().text());
      assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).status, "quoted");
      assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email) && /ready/i.test(mail.subject)));
      assert.equal(waOutbox.length, 0);
    } finally {
      db.prepare = rawPrepare;
    }
  });

  test("WHATSAPP_QUOTE_TEMPLATE unset → Graph never called, quote still returns 200", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    await commitWorkspace(db, (state) => {
      const client = state.clients.find((row) => String(row.email || "").toLowerCase() === shopper.email.toLowerCase());
      assert.ok(client);
      client.phone = "27820000001";
      client.whatsapp_verified = true;
      client.whatsapp_verified_at = new Date().toISOString();
    });
    const created = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true } }),
      null,
    );
    const { id } = await created.json();
    configureWorker({
      WHATSAPP_TOKEN: "wa-token",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      // WHATSAPP_QUOTE_TEMPLATE intentionally unset — feature inert
    });
    outbox = [];
    waOutbox = [];
    const quoted = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
      staff,
    );
    assert.equal(quoted.status, 200, await quoted.clone().text());
    assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).status, "quoted");
    assert.ok(outbox.some((mail) => String(mail.to).includes(shopper.email) && /ready/i.test(mail.subject)));
    assert.equal(waOutbox.length, 0);
  });

  test("quoted → reviewing → quoted does not resend WhatsApp", async () => {
    const db = await workspaceD1();
    const cookie = await signUp(db);
    await commitWorkspace(db, (state) => {
      const client = state.clients.find((row) => String(row.email || "").toLowerCase() === shopper.email.toLowerCase());
      assert.ok(client);
      client.phone = "27820000001";
      client.whatsapp_verified = true;
      client.whatsapp_verified_at = new Date().toISOString();
    });
    configureWorker({
      WHATSAPP_TOKEN: "wa-token",
      WHATSAPP_PHONE_NUMBER_ID: "1343450212187429",
      WHATSAPP_QUOTE_TEMPLATE: "cn_quote_ready",
    });
    const created = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", cookie, body: { lines: [{ name: MARKER, qty: 1 }], message: MARKER , acceptTerms: true } }),
      null,
    );
    const { id } = await created.json();
    waOutbox = [];
    const first = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
      staff,
    );
    assert.equal(first.status, 200, await first.clone().text());
    assert.equal(waOutbox.length, 1);
    const stamp = await db.prepare("SELECT wa_quote_ready_sent_at FROM cn_wa_quote_ready_sent WHERE quote_id = ?").bind(id).first();
    assert.ok(stamp?.wa_quote_ready_sent_at);

    await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "reviewing" } }),
      staff,
    );
    waOutbox = [];
    const second = await handleQuoteApi(
      db,
      req("/api/quote", { method: "POST", body: { action: "update-status", id, status: "quoted" } }),
      staff,
    );
    assert.equal(second.status, 200, await second.clone().text());
    assert.equal(workspaceSnapshot(db).quoteRequests.find((row) => row.id === id).status, "quoted");
    assert.equal(waOutbox.length, 0);
  });


});
