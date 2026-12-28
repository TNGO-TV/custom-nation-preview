import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { workspaceD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { handleOperationsApi } from "../server/operations-api.ts";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms.ts";

describe("relational Operations API (Inbox, Orders, Clients, Settings, Health)", () => {
  const staff = { name: "Jonathan", email: "jonathan@customnation.co.za" };
  const env = { AUTH_SECRET: "test-auth-secret-32-chars-minimum-value", CUSTOM_NATION_ADMIN_EMAILS: "jonathan@customnation.co.za,secure@customnation.co.za" };

  async function setup() {
    const db = await workspaceD1();
    db.raw.exec(await readFile(new URL("../migrations/enquiries/0001_general_enquiries.sql", import.meta.url), "utf8"));
    await ensureRelationalSchema(db);
    // Seed 3 website enquiries (mirroring the 3 live enquiries)
    for (let i = 1; i <= 3; i += 1) {
      db.raw
        .prepare(
          "INSERT INTO cn_general_enquiries (id, fingerprint, name, email, phone, subject, message, status, revision, created_at, updated_at, consent_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'new', 1, ?, ?, ?)",
        )
        .run(`enq-${i}`, `fp-${i}`, `Enquirer ${i}`, `enq${i}@example.co.za`, "0820000001", `Enquiry ${i}`, `Details ${i}`, 1700000000 + i, 1700000000 + i, 1700000000 + i);
    }
    return db;
  }

  async function req(db, path, method = "GET", body, actor = staff) {
    const init = { method, headers: { "content-type": "application/json" } };
    if (body !== undefined) init.body = JSON.stringify(body);
    const url = new URL(path, "https://customnation.co.za");
    return handleOperationsApi(url.pathname, new Request(url.toString(), init), actor, db, env);
  }

  it("blocks unauthenticated callers with 401 and returns all 3 enquiries in unified Inbox", async () => {
    const db = await setup();
    const denied = await req(db, "/api/operations/inbox", "GET", undefined, null);
    assert.equal(denied.status, 401);

    const res = await req(db, "/api/operations/inbox");
    assert.equal(res.status, 200);
    const data = await res.json();
    const enquiries = data.items.filter((item) => item.kind === "enquiry");
    assert.equal(enquiries.length, 3);
    assert.equal(data.counts.needsAction, 3);
  });

  it("runs the full Order lifecycle: create -> price & send quote -> accept (with terms) -> EFT invoice -> mark paid -> journey with wa.me link", async () => {
    const db = await setup();

    // Create a quote order
    const createdRes = await req(db, "/api/operations/orders/action", "POST", {
      action: "create-order",
      source: "quote",
      clientName: "Andre van Wyk",
      clientEmail: "andre@example.co.za",
      clientPhone: "0825551234",
      title: "ARC Coup De Grace + IBI Carbon",
      originRegion: "usa",
      items: [{ title: "ARC Coup De Grace Action", kind: "component", quantity: 1 }],
    });
    assert.equal(createdRes.status, 200);
    const { order } = await createdRes.json();
    assert.ok(order.id);

    // Price & send quote
    const quoteRes = await req(db, "/api/operations/orders/action", "POST", {
      action: "send-quote",
      orderId: order.id,
      totalCents: 3850000,
    });
    assert.equal(quoteRes.status, 200);
    const quoted = await quoteRes.json();
    assert.equal(quoted.order.status, "quoted");
    assert.equal(quoted.order.total_cents, 3850000);

    // Accept without terms must fail
    const badAccept = await req(db, "/api/operations/orders/action", "POST", {
      action: "accept-quote",
      orderId: order.id,
      termsAccepted: false,
    });
    assert.equal(badAccept.status, 400);

    // Accept with verbatim terms version creates EFT invoice
    const acceptRes = await req(db, "/api/operations/orders/action", "POST", {
      action: "accept-quote",
      orderId: order.id,
      termsAccepted: true,
      termsVersion: ORDER_TERMS_VERSION,
    });
    assert.equal(acceptRes.status, 200);
    const accepted = await acceptRes.json();
    assert.equal(accepted.order.status, "invoiced");
    assert.ok(accepted.invoice.number.startsWith("INV-"));

    // Mark paid opens journey
    const paidRes = await req(db, "/api/operations/orders/action", "POST", {
      action: "mark-paid",
      orderId: order.id,
      documentId: accepted.invoice.id,
      amountCents: 3850000,
      reference: "EFT-9981",
    });
    assert.equal(paidRes.status, 200);
    const paid = await paidRes.json();
    assert.equal(paid.order.status, "paid");
    assert.equal(paid.journey.current_step, "ordered");

    // Advance journey step returns prefilled wa.me link (never crashes Meta API)
    const stepRes = await req(db, "/api/operations/orders/action", "POST", {
      action: "update-journey",
      orderId: order.id,
      originRegion: "usa",
      currentStep: "landed_ortambo",
      dealerName: "Swartland Armory",
      serials: "ARC-7741",
      notifyEmail: false,
    });
    assert.equal(stepRes.status, 200);
    const stepped = await stepRes.json();
    assert.equal(stepped.journey.current_step, "landed_ortambo");
    assert.match(stepped.whatsappUrl, /^https:\/\/wa\.me\/27825551234\?text=/);
  });

  it("saves EFT banking details + staff roles and returns structured connection health checks without secrets", async () => {
    const db = await setup();
    const saveRes = await req(db, "/api/operations/settings", "POST", {
      eft: { bankName: "FNB", accountName: "Swartland Armory (Pty) Ltd", accountNumber: "62000000001", branchCode: "250655" },
      staffRoles: { "jonathan@customnation.co.za": "Owner", "secure@customnation.co.za": "Owner" },
    });
    assert.equal(saveRes.status, 200);

    const incomplete = await (await req(db, "/api/operations/health-check", "POST", {})).json();
    const diagnostic = incomplete.checks.find(c => c.id === "d1");
    assert.equal(diagnostic.status, "error");
    assert.doesNotMatch(diagnostic.detail, /tables ready/i);
    for (const file of ["0001_editorial", "0007_sync_state", "0010_newsletter_signups"]) {
      db.raw.exec(await readFile(new URL("../migrations/cms/" + file + ".sql", import.meta.url), "utf8"));
    }
    const healthRes = await req(db, "/api/operations/health-check", "POST", {});
    assert.equal(healthRes.status, 200);
    const health = await healthRes.json();
    assert.ok(Array.isArray(health.checks));
    assert.ok(health.checks.some((c) => c.id === "d1" && c.status === "working"));
    assert.ok(health.checks.some((c) => c.id === "quickbooks"));
    assert.ok(health.checks.some((c) => c.id === "notion_news"));
    assert.equal(JSON.stringify(health).includes("test-auth-secret"), false);
  });

  it("connects Inbox enquiries -> Orders -> Customer Journeys -> Clients -> Documents end-to-end", async () => {
    const db = await setup();
    await db
      .prepare(
        `INSERT INTO cn_general_enquiries (id, fingerprint, name, email, phone, subject, message, status, revision, created_at, updated_at, consent_at)
         VALUES ('enq-e2e', 'fp-e2e', 'Johan Smit', 'johan@example.co.za', '0825550001', 'MDT ACC Elite', 'Need a quote for 6.5 CM', 'new', 1, 1730000000, 1730000000, 1730000000)`,
      )
      .run();

    // 1. Convert an enquiry in Inbox directly into a Quote/Order
    const convRes = await req(db, "/api/operations/inbox/action", "POST", {
      action: "convert-to-order",
      kind: "enquiry",
      id: "enq-e2e",
    });
    assert.equal(convRes.status, 200);
    const conv = await convRes.json();
    assert.ok(conv.orderId);
    assert.ok(conv.clientId);

    // 2. Open a Customer Journey directly for that client & order
    const createJ = await req(db, "/api/operations/journeys/action", "POST", {
      action: "create",
      clientId: conv.clientId,
      orderId: conv.orderId,
      title: "MDT ACC Elite Import",
      originRegion: "usa",
      dealerName: "Swartland Armory",
    });
    assert.equal(createJ.status, 200);
    const { id: journeyId } = await createJ.json();
    assert.ok(journeyId);

    // 3. List journeys & update stage + checklist + queue USA Purchase Order
    const listJ = await req(db, "/api/operations/journeys?step=active");
    assert.equal(listJ.status, 200);
    const jData = await listJ.json();
    assert.equal(jData.counts.active, 1);
    assert.equal(jData.journeys[0].id, journeyId);

    const updJ = await req(db, "/api/operations/journeys/action", "POST", {
      action: "update",
      journeyId,
      originRegion: "usa",
      currentStep: "saps_271_issued",
      checks: ["usa-order", "dl-saps-217"],
      serials: "MDT-2026-01",
      notifyClient: false,
    });
    assert.equal(updJ.status, 200);

    const poRes = await req(db, "/api/operations/journeys/action", "POST", {
      action: "send-purchase-order",
      journeyId,
      note: "Urgent airfreight batch",
    });
    assert.equal(poRes.status, 200);
    const po = await poRes.json();
    assert.match(po.poNumber, /^PO-/);

    // 4. Documents list shows the internal PO; Client detail shows journeys + direct message
    const docsRes = await req(db, "/api/operations/documents?kind=purchase-order");
    assert.equal(docsRes.status, 200);
    const docs = await docsRes.json();
    assert.equal(docs.documents.length, 1);
    assert.equal(docs.documents[0].number, po.poNumber);

    const msgRes = await req(db, "/api/operations/clients/action", "POST", {
      action: "send-message",
      clientId: conv.clientId,
      body: "Your SAPS 271 is ready for collection.",
    });
    assert.equal(msgRes.status, 200);

    const clientRes = await req(db, `/api/operations/clients/${conv.clientId}`);
    assert.equal(clientRes.status, 200);
    const clientDetail = await clientRes.json();
    assert.equal(clientDetail.journeys.length, 1);
    assert.equal(clientDetail.journeys[0].current_step, "saps_271_issued");
    assert.equal(clientDetail.messages.length, 1);
    assert.equal(clientDetail.messages[0].body, "Your SAPS 271 is ready for collection.");
  });
});

it("news health distinguishes absent, unreadable, running, stale, failed and empty runs without exposing source data", async () => {
  const db = await workspaceD1();
  await ensureRelationalSchema(db);
  const path = "/api/operations/health-check";
  const inspect = async (environment = { NOTION_TOKEN: "fixture-only-token" }) => {
    const response = await handleOperationsApi(path, new Request("https://local.invalid" + path), { name: "Fixture", email: "staff@example.invalid" }, db, environment);
    assert.equal(response.status, 200);
    const check = (await response.json()).checks.find(row => row.id === "notion_news");
    assert.doesNotMatch(JSON.stringify(check), /private fixture|fixture-only-token/i);
    return check;
  };
  assert.equal((await inspect({})).status, "not_configured");
  assert.equal((await inspect()).status, "error");
  await db.prepare("CREATE TABLE IF NOT EXISTS cn_sync_state (name TEXT PRIMARY KEY, last_started_at TEXT, last_finished_at TEXT, last_result TEXT)").run();
  assert.match((await inspect()).detail, /no recorded run/i);
  const ago = minutes => new Date(Date.now() - minutes * 60_000).toISOString();
  const run = async (start, finish, result) => {
    await db.prepare("INSERT OR REPLACE INTO cn_sync_state VALUES ('notion-articles', ?, ?, ?)").bind(start, finish, result).run();
    const before = db.raw.prepare("SELECT total_changes() n").get().n;
    const check = await inspect();
    assert.equal(db.raw.prepare("SELECT total_changes() n").get().n, before);
    return check;
  };
  const finish = ago(1);
  const oldFinish = ago(120);
  const result = { ran: true, finishedAt: finish, imported: [], queued: [], waiting: [], errors: [], warnings: [] };
  assert.match((await run(ago(0.5), finish, JSON.stringify(result))).detail, /in progress/i);
  assert.match((await run(ago(4), null, null)).detail, /stale/i);
  assert.match((await run(ago(1.5), finish, "{")).detail, /invalid/i);
  assert.match((await run(ago(1.5), finish, JSON.stringify({ ...result, errors: ["private fixture"] }))).detail, /failed/i);
  assert.match((await run(ago(1.5), finish, JSON.stringify({ ...result, warnings: ["private fixture"] }))).detail, /warning/i);
  assert.match((await run(ago(1.5), finish, JSON.stringify({ ...result, queued: ["private fixture"] }))).detail, /queued/i);
  const empty = await run(ago(1.5), finish, JSON.stringify(result));
  assert.equal(empty.status, "working");
  assert.match(empty.detail, /no approved/i);
  assert.match((await run(ago(121), oldFinish, JSON.stringify({ ...result, finishedAt: oldFinish }))).detail, /stale/i);
  db.raw.exec("ALTER TABLE cn_sync_state RENAME TO offline_state");
  const unavailable = await inspect();
  assert.equal(unavailable.status, "error");
  assert.match(unavailable.detail, /could not read/i);
});
