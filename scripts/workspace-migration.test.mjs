import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { describe, it } from "node:test";
import { sqliteD1, workspaceD1 } from "./d1-sqlite.mjs";
import { ensureRelationalSchema } from "../server/db-bootstrap.ts";
import { carryOverLegacyEditorial } from "../server/cms-v2.ts";
import { mapLegacyJourneyStep, readWorkspaceParity, migrateWorkspaceToRelational } from "../server/workspace-migration.ts";
import { syncLegacyClients, upsertClient } from "../server/operations-store.ts";

describe("relational D1 bootstrap and idempotent workspace migration", () => {
  it("creates all relational, store, cart, and CMS v2 tables safely on a bare D1 database", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    await ensureRelationalSchema(db); // idempotent second call
    const rows = (await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all()).results;
    const names = new Set(rows.map((row) => row.name));
    for (const required of [
      "cn_clients",
      "cn_orders",
      "cn_order_items",
      "cn_order_journeys",
      "cn_documents",
      "cn_receipts",
      "cn_messages",
      "cn_licensing_files",
      "cn_outbox_jobs",
      "cn_audit_log",
      "cn_settings",
      "store_products",
      "store_settings",
      "store_carts",
      "cms_documents",
      "cms_revisions",
      "cms_media_usage",
    ]) {
      assert.ok(names.has(required), `missing table ${required}`);
    }
  });

  it("adds additive columns to existing cn_general_enquiries and cn_media without dropping data", async () => {
    const db = sqliteD1();
    db.raw.exec(await readFile(new URL("../migrations/enquiries/0001_general_enquiries.sql", import.meta.url), "utf8"));
    db.raw.exec(await readFile(new URL("../migrations/cms/0006_media.sql", import.meta.url), "utf8"));
    db.raw
      .prepare(
        "INSERT INTO cn_general_enquiries (id, fingerprint, name, email, phone, subject, message, status, revision, created_at, updated_at, consent_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
      )
      .run("enq-1", "fp-1", "Jaco", "jaco@example.com", "0821234567", "Barrel", "Need an IBI barrel", "new", 1, 1700000000, 1700000000, 1700000000);
    await ensureRelationalSchema(db);
    const enqCols = new Set(db.raw.prepare("PRAGMA table_info(cn_general_enquiries)").all().map((c) => c.name));
    assert.ok(enqCols.has("assigned_to"));
    assert.ok(enqCols.has("archived_at"));
    assert.ok(enqCols.has("staff_reply_note"));
    const mediaCols = new Set(db.raw.prepare("PRAGMA table_info(cn_media)").all().map((c) => c.name));
    assert.ok(mediaCols.has("alt_text"));
    assert.ok(mediaCols.has("category"));
    assert.ok(mediaCols.has("has_white_bg"));
    assert.ok(mediaCols.has("drive_file_id"));
    assert.ok(mediaCols.has("archived_at"));
    const existing = db.raw.prepare("SELECT name FROM cn_general_enquiries WHERE id = 'enq-1'").get();
    assert.equal(existing.name, "Jaco");
  });

  it("maps legacy 10-stage journeys deterministically to the 8-step order journey model", () => {
    assert.equal(mapLegacyJourneyStep("Booking Confirmed"), "ordered");
    assert.equal(mapLegacyJourneyStep("In Transit"), "shipped");
    assert.equal(mapLegacyJourneyStep("Cleared Customs"), "landed_ortambo");
    assert.equal(mapLegacyJourneyStep("In Dealer Stock"), "dealer_saps_registry");
    assert.equal(mapLegacyJourneyStep("Paperwork Ready"), "saps_271_issued");
    assert.equal(mapLegacyJourneyStep("Licence Pending"), "licensing");
    assert.equal(mapLegacyJourneyStep("Ready for Collection"), "ready_for_collection");
    assert.equal(mapLegacyJourneyStep("Collected"), "collected");
  });

  it("migrates cn_workspace_state idempotently with exact count parity and leaves backup & original untouched", async () => {
    const db = await workspaceD1();
    db.raw.exec(await readFile(new URL("../migrations/enquiries/0001_general_enquiries.sql", import.meta.url), "utf8"));
    db.raw.exec("CREATE TABLE cn_workspace_backup_20261014 (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)");
    db.raw.prepare("INSERT INTO cn_workspace_backup_20261014 (id, payload) VALUES (1, ?)").run('{"backup":true}');

    const seedPayload = {
      clients: [
        { id: "cl-1", name: "Pieter Nel", email: "pieter@example.co.za", phone: "0821112222" },
        { id: "cl-2", name: "Sarah Roux", email: "sarah@example.co.za", phone: "0833334444" },
      ],
      quoteRequests: [
        { id: "qr-1", reference: "CN-2026-0001", client_id: "cl-1", name: "Pieter Nel", email: "pieter@example.co.za", phone: "0821112222", title: "MDT ACC Elite", status: "quoted", total_cents: 4250000, created_at: "2026-10-10T10:00:00Z" },
        { id: "qr-2", reference: "CN-2026-0002", client_id: "cl-2", name: "Sarah Roux", email: "sarah@example.co.za", phone: "0833334444", title: "ARC Coup De Grace", status: "new", created_at: "2026-10-12T10:00:00Z" },
        { id: "qr-3", reference: "CN-2026-0003", client_id: "cl-1", name: "Pieter Nel", email: "pieter@example.co.za", phone: "0821112222", title: "IBI Carbon Barrel", status: "accepted", total_cents: 1950000, created_at: "2026-10-14T10:00:00Z" },
      ],
      journeys: [
        { id: "jr-1", client_id: "cl-1", order_id: "qr-1", title: "MDT ACC Elite", status: "In Transit", checks: ["usa-order"], dealer_name: "Swartland Armory", serials: "SN-101", created_at: "2026-10-11T10:00:00Z" },
        { id: "jr-2", client_id: "cl-1", title: "Legacy Rifle Build", status: "Paperwork Ready", checks: ["dl-saps-217"], created_at: "2026-10-15T10:00:00Z" },
      ],
      documents: [
        { id: "doc-1", client_id: "cl-1", order_id: "qr-1", kind: "invoice", number: "INV-CN-2026-0001", title: "Invoice MDT ACC Elite", amount_cents: 4250000, tax_cents: 0, status: "issued", created_at: "2026-10-11T11:00:00Z" },
        { id: "doc-2", client_id: "cl-1", kind: "quote", number: "QT-CN-2026-0003", title: "Quote IBI Carbon", amount_cents: 1950000, tax_cents: 0, status: "issued", created_at: "2026-10-14T11:00:00Z" },
      ],
      receipts: [
        { id: "rc-1", document_id: "doc-1", amount_cents: 4250000, created_at: "2026-10-12T12:00:00Z" },
      ],
      messages: [
        { id: "msg-1", client_id: "cl-1", direction: "inbound", body: "When does it land?", created_at: "2026-10-13T08:00:00Z" },
        { id: "msg-2", client_id: "cl-1", direction: "outbound", body: "Next week via OR Tambo.", created_at: "2026-10-13T09:00:00Z" },
      ],
      paperwork: [
        { id: "pw-1", client_id: "cl-1", kind: "id_document", status: "received", updated_at: "2026-10-12T08:00:00Z" },
        { id: "pw-2", client_id: "cl-1", kind: "competency", status: "verified", updated_at: "2026-10-12T09:00:00Z" },
      ],
      outbox: [
        { id: "ob-1", type: "usa-po", status: "sent", note: "Sent to accounts@", updated_at: "2026-10-12T10:00:00Z" },
      ],
      updates: [],
      audit: [
        { id: "au-1", actor: "jonathan@customnation.co.za", action: "quote-sent", created_at: "2026-10-10T10:05:00Z" },
      ],
      automation: { invoiceTaxPercent: 0, invoiceDueDays: 7 },
      terms: "Custom terms copy",
    };

    const rawBefore = JSON.stringify(seedPayload);
    db.raw
      .prepare("INSERT OR REPLACE INTO cn_workspace_state (id, payload, updated_at, revision) VALUES (1, ?, ?, 4)")
      .run(rawBefore, "2026-10-15T12:00:00Z");

    const first = await migrateWorkspaceToRelational(db);
    assert.equal(first.parityOk, true);
    assert.equal(first.counts.clients.after, 2);
    assert.equal(first.counts.orders.after, 3);
    assert.equal(first.counts.journeys.after, 2);
    assert.equal(first.counts.documents.after, 2);
    assert.equal(first.counts.receipts.after, 1);
    assert.equal(first.counts.messages.after, 2);
    assert.equal(first.counts.licensing.after, 2);
    assert.equal(first.counts.outbox.after, 1);

    // Re-running must be strictly idempotent (zero duplicates)
    const second = await migrateWorkspaceToRelational(db);
    assert.equal(second.parityOk, true);
    assert.equal(second.counts.clients.after, 2);
    assert.equal(second.counts.orders.after, 3);
    assert.equal(second.counts.journeys.after, 2);

    // Original row and backup table untouched
    const rawAfter = db.raw.prepare("SELECT payload, revision FROM cn_workspace_state WHERE id = 1").get();
    assert.equal(rawAfter.payload, rawBefore);
    assert.equal(rawAfter.revision, 4);
    const backupAfter = db.raw.prepare("SELECT payload FROM cn_workspace_backup_20261014 WHERE id = 1").get();
    assert.equal(backupAfter.payload, '{"backup":true}');
  });

  it("Cron backstop adds clients who signed up after the migration, keeping their id; never duplicates", async () => {
    const db = await workspaceD1();
    await ensureRelationalSchema(db);
    const payload = {
      clients: [
        { id: "c-old", name: "Old Client", email: "old@example.test", phone: "27820000001" },
        { id: "c-new", name: "New Client", email: "New@Example.test ", phone: "27820000002" },
      ],
    };
    db.raw
      .prepare("INSERT OR REPLACE INTO cn_workspace_state (id, payload, updated_at, revision) VALUES (1, ?, ?, 1)")
      .run(JSON.stringify(payload), new Date().toISOString());
    await upsertClient(db, { id: "c-old", name: "Old Client", email: "old@example.test" });
    assert.equal(await syncLegacyClients(db), 1);
    const rows = db.raw.prepare("SELECT id, email FROM cn_clients ORDER BY email").all();
    assert.deepEqual(rows.map((r) => [r.id, r.email]), [["c-new", "new@example.test"], ["c-old", "old@example.test"]]);
    assert.equal(await syncLegacyClients(db), 0, "second run adds nothing");
    const legacy = JSON.parse(db.raw.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").get().payload);
    assert.equal(legacy.clients.length, 2, "legacy row not duplicated");
  });
});

describe("read-only release parity", () => {
  async function baseline(db) {
    for (const file of ["cms/0001_editorial", "cms/0002_workspace", "cms/0005_client_auth",
      "cms/0007_sync_state", "cms/0010_newsletter_signups", "enquiries/0001_general_enquiries"]) {
      db.raw.exec(await readFile(new URL("../migrations/" + file + ".sql", import.meta.url), "utf8"));
    }
  }

  it("distinguishes bare version 6 from a complete baseline and exposes failed reads", async () => {
    const db = sqliteD1();
    await ensureRelationalSchema(db);
    assert.equal((await readWorkspaceParity(db)).parityOk, false);
    await baseline(db);
    assert.equal((await readWorkspaceParity(db)).parityOk, true);
    const broken = { prepare(sql) {
      if (sql.includes("FROM cn_workspace_state")) throw new Error("fixture unavailable");
      return db.prepare(sql);
    } };
    await assert.rejects(readWorkspaceParity(broken), /fixture unavailable/);
  });

  it("does not let unrelated identities satisfy a workspace import", async () => {
    const db = sqliteD1();
    await baseline(db);
    await ensureRelationalSchema(db);
    db.raw.prepare("INSERT INTO cn_workspace_state (id,payload,updated_at,revision) VALUES (1,?,'then',1)")
      .run(JSON.stringify({ clients: [{ id: "expected", email: "fixture@example.invalid", name: "Fixture" }] }));
    db.raw.exec("INSERT INTO cn_clients (id,name,email,created_at,updated_at) VALUES ('extra','Other','other@example.invalid','then','then')");
    const result = await readWorkspaceParity(db);
    assert.equal(result.counts.clients.match, false);
    assert.equal(result.parityOk, false);
  });

  it("detects interrupted carry-over at current version and reconciles a retry by draft identity", async () => {
    const db = sqliteD1();
    await baseline(db);
    await ensureRelationalSchema(db);
    for (const slug of ["a", "b", "c"]) db.raw.prepare(
      "INSERT INTO cn_editorial_records (kind,slug,revision,draft_json,updated_at,updated_by,last_action) VALUES ('article',?,1,'{}','then','fixture','save')"
    ).run(slug);
    const oldReader = () => db.raw.prepare("SELECT slug,revision,draft_json FROM cn_editorial_records ORDER BY slug").all();
    const prior = oldReader();
    db.raw.exec("INSERT INTO cms_documents (id,kind,slug,draft_json,updated_at) VALUES ('news:extra','news','extra','{}','then')");
    let writes = 0;
    await carryOverLegacyEditorial({ prepare(sql) {
      if (/INSERT OR IGNORE INTO cms_documents/.test(sql) && ++writes === 2) throw new Error("fixture interruption");
      return db.prepare(sql);
    } });
    assert.equal(writes, 2);
    const count = () => db.raw.prepare("SELECT count(*) AS n FROM cms_documents WHERE slug != 'extra'").get().n;
    assert.equal(count(), 1);
    const changes = () => db.raw.prepare("SELECT total_changes() AS n").get().n;
    const before = changes();
    assert.equal((await readWorkspaceParity(db)).parityOk, false);
    assert.equal(changes(), before);
    await carryOverLegacyEditorial(db);
    await carryOverLegacyEditorial(db);
    assert.equal(count(), 3);
    assert.equal((await readWorkspaceParity(db)).parityOk, true);
    assert.deepEqual(oldReader(), prior);
  });
});
