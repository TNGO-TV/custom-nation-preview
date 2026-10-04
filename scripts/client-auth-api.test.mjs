import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { accessResponse } from "./staff-access.mjs";
import { handleClientAuthApi } from "../server/client-auth-api.ts";
import { handleQuoteApi } from "../server/quote-api.ts";
import { handleCrmApi } from "../server/crm-api.ts";

const ORIGIN = "https://customnation.co.za";
const env = {
  AUTH_SECRET: "client-auth-test-secret-".repeat(3),
  CUSTOM_NATION_PUBLIC_ORIGIN: ORIGIN,
  CUSTOM_NATION_ADMIN_EMAILS: "editor@example.com",
};
const client = {
  fullName: "Jane Client",
  email: "Jane.Client@Example.com",
  phone: "082 000 0000",
  city: "Cape Town",
  channel: "whatsapp",
};

function memoryDb() {
  let payload = "";
  return {
    snapshot() {
      return payload ? JSON.parse(payload) : null;
    },
    restore(value) {
      payload = JSON.stringify(value);
    },
    prepare(sql) {
      const statement = String(sql);
      return {
        bind(...values) {
          return {
            async run() {
              if (statement.includes("INSERT INTO cn_workspace_state")) payload = String(values[0] ?? "");
              return { success: true };
            },
            async first() {
              return payload ? { payload } : null;
            },
          };
        },
        async first() {
          return payload ? { payload } : null;
        },
        async run() {
          return { success: true };
        },
      };
    },
  };
}

function req(path, { method = "GET", body, cookie, origin, headers = {} } = {}) {
  const finalHeaders = { ...headers };
  if (body !== undefined) finalHeaders["content-type"] = "application/json";
  if (origin) finalHeaders.origin = origin;
  if (cookie) finalHeaders.cookie = cookie;
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function cookiePair(response) {
  const header = response.headers.get("set-cookie") || "";
  return header.split(";", 1)[0];
}

describe("client auth api", { concurrency: false }, () => {
test.before(() => {
  delete process.env.SMS_API_KEY;
  delete process.env.WHATSAPP_TOKEN;
});

test("unauthenticated client auth is public and other APIs stay staff-only", async () => {
  assert.equal(await accessResponse(req("/api/auth/me"), { env }), null);
  for (const path of ["/api/auth/register", "/api/auth/otp", "/api/auth/verify", "/api/auth/sign-out"]) {
    assert.equal(await accessResponse(req(path, { method: "POST", origin: ORIGIN }), { env }), null, path);
    assert.equal(await accessResponse(req(path, { method: "POST" }), { env }), null, path);
    const cross = await accessResponse(req(path, { method: "POST", origin: "https://attacker.example" }), { env });
    assert.equal(cross.status, 403, path);
    assert.equal((await cross.json()).error, "Request origin rejected.");
  }
  for (const path of ["/api/auth/me", "/api/content", "/api/auth/unknown"]) {
    const denied = await accessResponse(req(path, { method: "POST", origin: ORIGIN }), { env });
    assert.equal(denied.status, 401, path);
    assert.equal((await denied.json()).error, "Staff sign-in required.");
  }
  // Accept-quote is a client post. accessResponse lets /api/workspace POST through;
  // custom-nation-access still requires staff for every other workspace action.
  assert.equal(await accessResponse(req("/api/workspace", { method: "POST", origin: ORIGIN }), { env }), null);
  assert.equal((await accessResponse(req("/api/auth/register"), { env })).status, 401);
  assert.equal(await accessResponse(req("/api/quote?catalogue=1"), { env }), null);
  assert.equal(await accessResponse(req("/api/quote", { method: "POST", origin: ORIGIN }), { env }), null);
  assert.equal(await accessResponse(req("/api/crm/health"), { env }), null);
  assert.equal(await accessResponse(req("/api/matrix/health"), { env }), null);
  assert.equal(await accessResponse(req("/api/usa/prices"), { env }), null);

  const health = await handleCrmApi("/api/crm/health", req("/api/crm/health"), null);
  const body = await health.json();
  assert.equal(health.status, 200);
  assert.equal(body.companyId, 2);
  assert.equal(body.comingSoon, true);

  const middleware = await readFile(new URL("../server/middleware/custom-nation-access.ts", import.meta.url), "utf8");
  const gate = await readFile(new URL("../src/lib/coming-soon-gate.ts", import.meta.url), "utf8");
  assert.match(middleware, /handleClientAuthApi\(env\.DB, request\)/);
  assert.match(gate, /export const COMING_SOON_ONLY = true/);
});

test("register, verify, and me return the verified client", async () => {
  const db = memoryDb();
  const anonymous = await handleClientAuthApi(db, req("/api/auth/me"));
  assert.equal(anonymous.status, 200);
  assert.match(anonymous.headers.get("cache-control") || "", /no-store/);
  assert.deepEqual(await anonymous.json(), { user: null });

  const registered = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
  assert.equal(registered.status, 200);
  const registration = await registered.json();
  assert.equal(registration.ok, true);
  assert.equal(registration.channel, "whatsapp");
  assert.match(registration.previewCode, /^\d{6}$/);
  const stored = db.snapshot();
  assert.equal(stored.clients[0].phone, "27820000000");
  assert.equal(stored.clients[0].phone_verified, false);
  assert.equal(stored.clients[0].city, "Cape Town");
  assert.equal(stored.otps[0].hash, createHash("sha256").update(registration.previewCode).digest("hex"));
  assert.equal(stored.otps[0].code, undefined);
  assert.equal(Object.values(stored.otps[0]).includes(registration.previewCode), false);

  const wrong = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: "000000" } }),
  );
  assert.equal(wrong.status, 400);
  assert.equal((await wrong.json()).error, "That code is not correct.");

  const verified = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: registration.previewCode } }),
  );
  assert.equal(verified.status, 200);
  const session = await verified.json();
  assert.equal(session.ok, true);
  assert.equal(session.user.phone_verified, true);
  assert.equal(session.user.name, "Jane Client");
  assert.equal(session.user.email, "jane.client@example.com");
  assert.equal(session.user.phone, "27820000000");
  assert.equal(session.user.city, "Cape Town");
  const setCookie = verified.headers.get("set-cookie") || "";
  assert.match(setCookie, /^cn_session=[0-9a-f-]{36}; Path=\/; HttpOnly; SameSite=Lax; Max-Age=2592000; Secure$/);
  const after = db.snapshot();
  assert.equal(after.otps.length, 0);
  assert.equal(after.sessions[0].token, cookiePair(verified).slice("cn_session=".length));
  assert.equal(after.clients[0].phone_verified, true);
  assert.ok(Date.parse(after.sessions[0].expires_at) - Date.now() > 29 * 24 * 60 * 60 * 1000);

  const me = await handleClientAuthApi(db, req("/api/auth/me", { cookie: cookiePair(verified) }));
  assert.equal(me.status, 200);
  assert.deepEqual(await me.json(), { user: session.user });
});

test("quote create requires the verified session and still refuses markSent", async () => {
  const db = memoryDb();
  const staff = { name: "Editor", email: "editor@example.com" };
  const locked = await handleQuoteApi(
    db,
    req("/api/quote", { method: "POST", origin: ORIGIN, body: { markSent: true, lines: [] } }),
    null,
  );
  assert.equal(locked.status, 400);
  assert.equal((await locked.json()).code, "MARK_SENT_LOCKED");

  const anonymous = await handleQuoteApi(
    db,
    req("/api/quote", { method: "POST", origin: ORIGIN, body: { lines: [{ name: "Barrel" }], message: "Build" } }),
    null,
  );
  assert.equal(anonymous.status, 401);
  assert.equal((await anonymous.json()).code, "CLIENT_SIGNIN_REQUIRED");
  assert.equal(db.snapshot(), null);

  const registered = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
  const { previewCode } = await registered.json();
  const verified = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: previewCode } }),
  );
  const cookie = cookiePair(verified);
  const created = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      cookie,
      body: { lines: [{ name: "Barrel", qty: 1 }], message: "Build", specFamily: "rifle", fullName: "Someone Else" },
    }),
    null,
  );
  assert.equal(created.status, 200);
  const quote = await created.json();
  assert.equal(quote.ok, true);
  assert.equal(typeof quote.id, "string");
  assert.equal(db.snapshot().quoteRequests[0].full_name, "Jane Client");
  assert.equal(db.snapshot().quoteRequests[0].email, "jane.client@example.com");

  const sent = await handleQuoteApi(
    db,
    req("/api/quote", { method: "POST", origin: ORIGIN, cookie, body: { action: "send-to-odoo", id: quote.id, markSent: true } }),
    staff,
  );
  assert.equal(sent.status, 400);
  assert.equal((await sent.json()).code, "MARK_SENT_LOCKED");
  assert.equal(db.snapshot().quoteRequests.length, 1);

  const signedOut = await handleClientAuthApi(db, req("/api/auth/sign-out", { method: "POST", origin: ORIGIN, cookie }));
  assert.equal(signedOut.status, 200);
  assert.match(signedOut.headers.get("set-cookie") || "", /^cn_session=; Path=\/; HttpOnly; SameSite=Lax; Max-Age=0; Secure$/);
  assert.equal(db.snapshot().sessions.length, 0);
  const me = await handleClientAuthApi(db, req("/api/auth/me", { cookie }));
  assert.deepEqual(await me.json(), { user: null });
  const again = await handleQuoteApi(
    db,
    req("/api/quote", { method: "POST", origin: ORIGIN, cookie, body: { lines: [] } }),
    null,
  );
  assert.equal(again.status, 401);
  assert.equal((await again.json()).code, "CLIENT_SIGNIN_REQUIRED");
});

test("brand tile quote stores company-2 default_code and stays in Ops", async () => {
  const db = memoryDb();
  const guest = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      body: { source: "brand-tile", lines: [{ name: "spoof", code: "X40iA", qty: 1 }] },
    }),
    null,
  );
  assert.equal(guest.status, 401);
  assert.equal((await guest.json()).code, "CLIENT_SIGNIN_REQUIRED");
  assert.equal(db.snapshot(), null);

  const registered = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
  const { previewCode } = await registered.json();
  const verified = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: previewCode } }),
  );
  const cookie = cookiePair(verified);

  const invented = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      cookie,
      body: { source: "brand-tile", brandSlug: "voere", lines: [{ name: "VOERE", code: "VOERE-INVENTED" }] },
    }),
    null,
  );
  assert.equal(invented.status, 400);
  assert.equal((await invented.json()).code, "BRAND_TILE_SKU_REQUIRED");
  assert.equal(db.snapshot().quoteRequests, undefined);

  const created = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      cookie,
      body: {
        source: "brand-tile",
        brandSlug: "american-rifle-company",
        lines: [{ name: "client label", code: "X40iA", qty: 2, sku: "SHOULD-NOT-WIN" }],
        message: "from falcon tile",
        markSent: false,
      },
    }),
    null,
  );
  assert.equal(created.status, 200);
  const quote = await created.json();
  assert.equal(quote.ok, true);
  const row = db.snapshot().quoteRequests[0];
  assert.equal(row.status, "new");
  assert.equal(row.books_sale_order_id, undefined);
  assert.equal(row.spec_family, "falcon-optics");
  assert.deepEqual(JSON.parse(row.line_items_json), [
    { name: "Falcon X40i Ultra ELR 5-40x56 (X40iA)", code: "X40iA", qty: 2 },
  ]);

  const ibi = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      cookie,
      body: {
        source: "brand-tile",
        lines: [{ default_code: "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223", name: "wrong name" }],
      },
    }),
    null,
  );
  assert.equal(ibi.status, 200);
  const ibiRow = db.snapshot().quoteRequests[0];
  assert.equal(ibiRow.spec_family, "international-barrels");
  assert.equal(JSON.parse(ibiRow.line_items_json)[0].code, "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223");
  assert.match(JSON.parse(ibiRow.line_items_json)[0].name, /Ultimatum Deadline Gen 2/);

  const locked = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      cookie,
      body: { source: "brand-tile", lines: [{ code: "X40iA" }], markSent: true },
    }),
    { name: "Editor", email: "editor@example.com" },
  );
  assert.equal(locked.status, 400);
  assert.equal((await locked.json()).code, "MARK_SENT_LOCKED");
});

test("registration keeps the dev-server validation, cooldown, and attempt limit", async () => {
  const db = memoryDb();
  const cases = [
    [{ ...client, fullName: "Jane" }, "Enter your full name."],
    [{ ...client, email: "not-an-email" }, "Enter a real email address."],
    [{ ...client, phone: "123" }, "Enter a South African mobile number."],
    [{ ...client, city: "A" }, "Enter your city."],
  ];
  for (const [body, message] of cases) {
    const response = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body }));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, message);
  }
  assert.equal(db.snapshot(), null);

  const broken = await handleClientAuthApi(
    db,
    new Request(`${ORIGIN}/api/auth/register`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: "{",
    }),
  );
  assert.equal(broken.status, 400);
  assert.equal((await broken.json()).error, "We couldn’t read that request.");

  const first = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
  const firstBody = await first.json();
  const second = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
  assert.equal(second.status, 400);
  assert.equal((await second.json()).error, "Wait a minute before requesting another code.");

  const missing = await handleClientAuthApi(
    db,
    req("/api/auth/otp", { method: "POST", origin: ORIGIN, body: { phone: "083 000 0000", channel: "sms" } }),
  );
  assert.equal(missing.status, 400);
  assert.equal((await missing.json()).error, "No account for that number. Register first.");

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const wrong = await handleClientAuthApi(
      db,
      req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: "000000" } }),
    );
    assert.equal((await wrong.json()).error, "That code is not correct.");
  }
  const locked = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: firstBody.previewCode } }),
  );
  assert.equal(locked.status, 400);
  assert.equal((await locked.json()).error, "Too many attempts. Request a new code.");

  const state = db.snapshot();
  state.otps[0].created_at = new Date(Date.now() - 120_000).toISOString();
  state.otps[0].expires_at = new Date(Date.now() - 1000).toISOString();
  db.restore(state);
  const expired = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: firstBody.previewCode } }),
  );
  assert.equal((await expired.json()).error, "That code has expired. Request a new one.");

  const resent = await handleClientAuthApi(
    db,
    req("/api/auth/otp", { method: "POST", origin: ORIGIN, body: { phone: client.phone, channel: "sms" } }),
  );
  const login = await resent.json();
  assert.equal(resent.status, 200);
  assert.equal(login.channel, "sms");
  const verified = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: client.phone, code: login.previewCode } }),
  );
  assert.equal((await verified.json()).user.phone_verified, true);
  const duplicate = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
  assert.equal(duplicate.status, 400);
  assert.equal((await duplicate.json()).error, "This mobile is already registered. Sign in instead.");
});

test("an SMS provider key withholds the preview code", async () => {
  const db = memoryDb();
  process.env.SMS_API_KEY = "test-key";
  try {
    const response = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: client }));
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.previewCode, "");
    assert.equal(typeof db.snapshot().otps[0].hash, "string");
    assert.equal(db.snapshot().otps[0].code, undefined);
  } finally {
    delete process.env.SMS_API_KEY;
  }
});

test("http requests omit the Secure cookie flag", async () => {
  const db = memoryDb();
  const response = await handleClientAuthApi(
    db,
    new Request("http://127.0.0.1:8080/api/auth/register", {
      method: "POST",
      headers: { "content-type": "application/json", origin: "http://127.0.0.1:8080" },
      body: JSON.stringify(client),
    }),
  );
  const { previewCode } = await response.json();
  const verified = await handleClientAuthApi(
    db,
    new Request("http://127.0.0.1:8080/api/auth/verify", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ phone: client.phone, code: previewCode }),
    }),
  );
  const header = verified.headers.get("set-cookie") || "";
  assert.match(header, /HttpOnly/);
  assert.equal(header.includes("Secure"), false);
});

test("send-to-odoo stores the sale order id Ops reads and does not create another", async () => {
  const db = memoryDb();
  const staff = { name: "Editor", email: "editor@example.com" };
  db.restore({
    quoteRequests: [
      {
        id: "q-books-only",
        full_name: "Jane Client",
        email: "jane.client@example.com",
        phone: "0820000000",
        status: "quoted",
        total_cents: 150000,
        line_items_json: "[]",
        message: "",
        spec_family: "",
        created_at: "2026-10-04T00:00:00.000Z",
        updated_at: "2026-10-04T00:00:00.000Z",
        books_sale_order_id: 22,
        books_partner_id: 5,
      },
    ],
  });
  const sent = await handleQuoteApi(
    db,
    req("/api/quote", { method: "POST", origin: ORIGIN, body: { action: "send-to-odoo", id: "q-books-only" } }),
    staff,
  );
  assert.equal(sent.status, 200);
  const body = await sent.json();
  assert.equal(body.alreadySent, true);
  assert.equal(body.saleOrderId, 22);
  assert.equal(body.odoo.saleOrderId, 22);
  const row = db.snapshot().quoteRequests[0];
  assert.equal(row.odoo_sale_order_id, 22);
  assert.equal(row.books_sale_order_id, 22);
  assert.equal(row.status, "quoted");
});

test("accept stops when books_invoice_id is already linked", async () => {
  const db = memoryDb();
  const staff = { name: "Editor", email: "editor@example.com" };
  const base = {
    id: "q-inv",
    full_name: "Jane Client",
    email: "jane.client@example.com",
    phone: "0820000000",
    status: "quoted",
    total_cents: 150000,
    line_items_json: "[]",
    message: "",
    spec_family: "",
    created_at: "2026-10-04T00:00:00.000Z",
    updated_at: "2026-10-04T00:00:00.000Z",
    books_sale_order_id: 22,
    odoo_sale_order_id: 22,
    books_partner_id: 5,
    books_invoice_id: 9,
  };
  db.restore({ quoteRequests: [{ ...base, books_invoice_state: "draft" }] });
  const draft = await handleQuoteApi(
    db,
    req("/api/quote", { method: "POST", origin: ORIGIN, body: { action: "accept", id: "q-inv" } }),
    staff,
  );
  assert.equal(draft.status, 200);
  const draftBody = await draft.json();
  assert.equal(draftBody.alreadyInvoiced, true);
  assert.equal(draftBody.invoiceId, 9);
  assert.equal(draftBody.accepted, false);
  assert.equal(db.snapshot().quoteRequests[0].status, "quoted");
  assert.equal(db.snapshot().quoteRequests[0].books_invoice_id, 9);
  assert.equal(db.snapshot().quoteRequests[0].books_invoice_state, "draft");

  db.restore({ quoteRequests: [{ ...base, books_invoice_state: "posted" }] });
  const posted = await handleQuoteApi(
    db,
    req("/api/quote", { method: "POST", origin: ORIGIN, body: { action: "accept", id: "q-inv", totalCents: 1 } }),
    staff,
  );
  assert.equal(posted.status, 200);
  const postedBody = await posted.json();
  assert.equal(postedBody.alreadyInvoiced, true);
  assert.equal(postedBody.invoiceId, 9);
  assert.equal(postedBody.accepted, false);
  const saved = db.snapshot().quoteRequests[0];
  assert.equal(saved.status, "quoted");
  assert.equal(saved.total_cents, 150000);
  assert.equal(saved.books_invoice_id, 9);
  assert.equal(saved.books_invoice_state, "posted");
  assert.equal(saved.odoo_sale_order_id, 22);
});


test("shelf quote stores a new company-2 code and does not check out", async () => {
  const db = memoryDb();
  const registered = await handleClientAuthApi(db, req("/api/auth/register", { method: "POST", origin: ORIGIN, body: { ...client, email: "shelf.client@example.com", phone: "082 000 0001" } }));
  const { previewCode } = await registered.json();
  const verified = await handleClientAuthApi(
    db,
    req("/api/auth/verify", { method: "POST", origin: ORIGIN, body: { phone: "082 000 0001", code: previewCode } }),
  );
  const cookie = cookiePair(verified);
  const missing = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      cookie,
      body: { source: "shelf", lines: [{ name: "Mission First Tactical", code: "NF-ATACR-735" }] },
    }),
    null,
  );
  assert.equal(missing.status, 400);
  assert.equal((await missing.json()).code, "SHELF_SKU_REQUIRED");

  const created = await handleQuoteApi(
    db,
    req("/api/quote", {
      method: "POST",
      origin: ORIGIN,
      cookie,
      body: {
        source: "shelf",
        specFamily: "optics",
        lines: [{ name: "Nightforce ATACR 7-35", code: "NF-ATACR-735", qty: 4 }],
        totalCents: 1,
      },
    }),
    null,
  );
  assert.equal(created.status, 200);
  const saved = db.snapshot().quoteRequests[0];
  assert.equal(saved.spec_family, "optics");
  assert.equal(saved.total_cents, 0);
  assert.deepEqual(JSON.parse(saved.line_items_json), [
    { name: "Nightforce ATACR 7-35", code: "NF-ATACR-735", qty: 1 },
  ]);
  assert.equal(saved.books_invoice_id, undefined);
});

});
