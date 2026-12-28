/**
 * Idempotent migration from the legacy `cn_workspace_state` JSON row into normalized relational D1 tables.
 *
 * Guarantees:
 * - Never modifies or deletes `cn_workspace_state` or `cn_workspace_backup_20261014`.
 * - Safe to run repeatedly (deterministic IDs + ON CONFLICT upsert).
 * - Returns full count-parity diagnostics for verification.
 */
import { ensureRelationalSchema } from "./db-bootstrap.ts";
import { normaliseWorkspace } from "./workspace-row.ts";

export const JOURNEY_STEPS = [
  { id: "ordered", label: "Ordered", importOnly: false },
  { id: "shipped", label: "Shipped from USA / Europe / NZ", importOnly: true },
  { id: "landed_ortambo", label: "Landed at OR Tambo", importOnly: true },
  { id: "dealer_saps_registry", label: "Loaded on SAPS Registry (Partner Dealer)", importOnly: false },
  { id: "saps_271_issued", label: "SAPS 271 Issued", importOnly: false },
  { id: "licensing", label: "Licensing in Progress", importOnly: false },
  { id: "ready_for_collection", label: "Ready for Collection", importOnly: false },
  { id: "collected", label: "Collected", importOnly: false },
] as const;

export type JourneyStep = (typeof JOURNEY_STEPS)[number]["id"];
export type OriginRegion = "usa" | "europe" | "nz" | "local";

export function stepsForOrigin(origin: OriginRegion) {
  return origin === "local" ? JOURNEY_STEPS.filter((s) => !s.importOnly) : [...JOURNEY_STEPS];
}

/** Deterministic mapping from the old 10-stage journey labels to the 8-step order journey model. */
export function mapLegacyJourneyStep(legacyStatus: string, checks: readonly string[] = []): JourneyStep {
  const s = String(legacyStatus || "").trim().toLowerCase();
  if (s === "ordered" || s === "shipped" || s === "landed_ortambo" || s === "dealer_saps_registry" || s === "saps_271_issued" || s === "licensing" || s === "ready_for_collection" || s === "collected") {
    return s;
  }
  if (s.includes("collected") || s.includes("complete")) return "collected";
  if (s.includes("ready for collection") || s.includes("collection ready")) return "ready_for_collection";
  if (s.includes("licence") || s.includes("license") || s.includes("dfo") || s.includes("cfr")) return "licensing";
  if (s.includes("271") || s.includes("paperwork")) return "saps_271_issued";
  if (s.includes("ready")) return "ready_for_collection";
  if (s.includes("dealer") || s.includes("registry") || s.includes("stock")) return "dealer_saps_registry";
  if (s.includes("customs") || s.includes("tambo") || s.includes("landed") || s.includes("arrived")) return "landed_ortambo";
  if (s.includes("transit") || s.includes("shipped") || s.includes("export")) return "shipped";
  if (checks.includes("dfo-proof")) return "licensing";
  if (checks.includes("dl-saps-217") || checks.includes("dl-saps-350b")) return "saps_271_issued";
  return "ordered";
}

function mapLegacyOrderStatus(raw: unknown): string {
  const s = String(raw || "new").trim().toLowerCase();
  if (["new", "pricing", "quoted", "accepted", "invoiced", "paid", "in_progress", "completed", "archived"].includes(s)) return s;
  if (s === "open" || s === "pending") return "new";
  if (s === "declined" || s === "closed" || s === "cancelled") return "archived";
  return "new";
}

function mapLicensingCategory(raw: unknown): string {
  const s = String(raw || "").trim().toLowerCase();
  if (["id_document", "competency", "proof_of_address", "safe_photos", "saps_271"].includes(s)) return s;
  if (s.includes("comp")) return "competency";
  if (s.includes("address") || s.includes("proof")) return "proof_of_address";
  if (s.includes("safe")) return "safe_photos";
  if (s.includes("271")) return "saps_271";
  return "id_document";
}

function mapLicensingStatus(raw: unknown): string {
  const s = String(raw || "").trim().toLowerCase();
  if (["missing", "received", "verified", "purged_on_issue"].includes(s)) return s;
  if (s === "approved" || s === "done" || s === "complete") return "verified";
  return "received";
}

function mapDocKind(raw: unknown): string {
  const s = String(raw || "quote").trim().toLowerCase();
  if (["quote", "invoice", "delivery-note", "saps-271", "other", "purchase-order", "usa-supplier-invoice"].includes(s)) return s;
  if (s === "quotation") return "quote";
  return "other";
}

function mapDocStatus(raw: unknown): string {
  const s = String(raw || "issued").trim().toLowerCase();
  if (["draft", "issued", "paid", "void"].includes(s)) return s;
  if (s === "sent" || s === "open") return "issued";
  return "issued";
}

export type CountPair = { before: number; after: number; match: boolean };
export type MigrationParityReport = {
  parityOk: boolean;
  workspaceRowPresent: boolean;
  counts: {
    clients: CountPair;
    orders: CountPair;
    journeys: CountPair;
    documents: CountPair;
    receipts: CountPair;
    messages: CountPair;
    licensing: CountPair;
    outbox: CountPair;
    enquiries: number;
    newsletterSignups: number;
    editorialRecords: number;
  };
};

async function tableCount(db: D1Database, table: string, strict = false): Promise<number> {
  try {
    const row = await db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).first<{ count: number }>();
    if (strict && row?.count == null) throw new Error("Missing count result");
    return Number(row?.count ?? 0);
  } catch (error) {
    if (strict) throw error;
    return 0;
  }
}

export async function migrateWorkspaceToRelational(db: D1Database): Promise<MigrationParityReport> {
  await ensureRelationalSchema(db);
  const now = new Date().toISOString();

  let row: { payload: string } | null = null;
  try {
    row = await db.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").first<{ payload: string }>();
  } catch {
    row = null;
  }

  const state = normaliseWorkspace(row ? JSON.parse(row.payload) : {});

  // 1. Clients
  const clientIdByEmail = new Map<string, string>();
  for (let i = 0; i < state.clients.length; i += 1) {
    const c = state.clients[i] as Record<string, unknown>;
    const email = String(c.email || "").trim().toLowerCase() || `legacy-client-${i + 1}@placeholder.invalid`;
    const id = String(c.id || `legacy-client-${i + 1}`);
    clientIdByEmail.set(email, id);
    await db
      .prepare(
        `INSERT INTO cn_clients (id, name, email, phone, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name,
           phone = COALESCE(NULLIF(excluded.phone, ''), cn_clients.phone),
           updated_at = excluded.updated_at`,
      )
      .bind(id, String(c.name || ""), email, String(c.phone || ""), String(c.notes || ""), String(c.created_at || now), String(c.updated_at || now))
      .run();
  }

  // 2. Quote requests → cn_orders
  for (let i = 0; i < state.quoteRequests.length; i += 1) {
    const q = state.quoteRequests[i] as Record<string, unknown>;
    const id = String(q.id || `legacy-qr-${i + 1}`);
    const ref = String(q.reference || `CN-LEG-${String(i + 1).padStart(4, "0")}`);
    const email = String(q.email || q.client_email || "").trim().toLowerCase();
    const clientId = String(q.client_id || (email ? clientIdByEmail.get(email) : "") || "") || null;
    const totalCents = typeof q.total_cents === "number" && Number.isFinite(q.total_cents) ? Math.round(q.total_cents) : null;
    const createdAt = String(q.created_at || now);
    await db
      .prepare(
        `INSERT INTO cn_orders (
           id, reference, source, client_id, client_name, client_email, client_phone,
           title, status, total_cents, currency, notes, payload_json,
           quoted_at, accepted_at, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ZAR', ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           status = excluded.status,
           total_cents = COALESCE(excluded.total_cents, cn_orders.total_cents),
           updated_at = excluded.updated_at`,
      )
      .bind(
        id,
        ref,
        "quote",
        clientId,
        String(q.name || q.client_name || ""),
        email,
        String(q.phone || q.client_phone || ""),
        String(q.title || q.summary || "Custom rifle quote"),
        mapLegacyOrderStatus(q.status),
        totalCents,
        String(q.notes || q.note || ""),
        JSON.stringify(q),
        q.quoted_at ? String(q.quoted_at) : null,
        q.accepted_at ? String(q.accepted_at) : null,
        createdAt,
        String(q.updated_at || createdAt),
      )
      .run();
  }

  // 3. Journeys → cn_order_journeys
  for (let i = 0; i < state.journeys.length; i += 1) {
    const j = state.journeys[i] as Record<string, unknown>;
    const id = String(j.id || `legacy-jr-${i + 1}`);
    const checks = Array.isArray(j.checks) ? j.checks.map(String) : [];
    const step = mapLegacyJourneyStep(String(j.status || ""), checks);
    const createdAt = String(j.created_at || now);
    await db
      .prepare(
        `INSERT INTO cn_order_journeys (
           id, order_id, client_id, title, origin_region, current_step, checks_json,
           dealer_name, serials, travel_date, note, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           current_step = excluded.current_step,
           checks_json = excluded.checks_json,
           dealer_name = excluded.dealer_name,
           serials = excluded.serials,
           note = excluded.note,
           updated_at = excluded.updated_at`,
      )
      .bind(
        id,
        j.order_id ? String(j.order_id) : null,
        j.client_id ? String(j.client_id) : null,
        String(j.title || ""),
        "usa",
        step,
        JSON.stringify(checks),
        String(j.dealer_name || ""),
        String(j.serials || ""),
        String(j.travel_date || ""),
        String(j.note || ""),
        createdAt,
        String(j.updated_at || createdAt),
      )
      .run();
  }

  // 4. Documents → cn_documents
  for (let i = 0; i < state.documents.length; i += 1) {
    const d = state.documents[i] as Record<string, unknown>;
    const id = String(d.id || `legacy-doc-${i + 1}`);
    const kind = mapDocKind(d.kind);
    const createdAt = String(d.created_at || now);
    const visible = kind === "purchase-order" || kind === "usa-supplier-invoice" ? 0 : 1;
    await db
      .prepare(
        `INSERT INTO cn_documents (
           id, order_id, client_id, kind, number, title, description, serials,
           amount_cents, tax_percent, tax_cents, due_date, status, payload_json,
           client_visible, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           status = excluded.status,
           amount_cents = excluded.amount_cents,
           updated_at = excluded.updated_at`,
      )
      .bind(
        id,
        d.order_id ? String(d.order_id) : null,
        d.client_id ? String(d.client_id) : null,
        kind,
        String(d.number || ""),
        String(d.title || d.number || "Document"),
        String(d.description || ""),
        String(d.serials || ""),
        Math.round(Number(d.amount_cents || 0)),
        Number(d.tax_percent || 0),
        Math.round(Number(d.tax_cents || 0)),
        d.due_date ? String(d.due_date) : null,
        mapDocStatus(d.status),
        JSON.stringify(d),
        visible,
        createdAt,
        String(d.updated_at || createdAt),
      )
      .run();
  }

  // 5. Receipts → cn_receipts
  for (let i = 0; i < state.receipts.length; i += 1) {
    const r = state.receipts[i] as Record<string, unknown>;
    const id = String(r.id || `legacy-rc-${i + 1}`);
    const docId = String(r.document_id || "");
    if (!docId) continue;
    await db
      .prepare(
        `INSERT INTO cn_receipts (id, document_id, order_id, amount_cents, reference, recorded_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO NOTHING`,
      )
      .bind(id, docId, r.order_id ? String(r.order_id) : null, Math.round(Number(r.amount_cents || 0)), String(r.reference || ""), String(r.recorded_by || ""), String(r.created_at || now))
      .run();
  }

  // 6. Messages → cn_messages
  for (let i = 0; i < state.messages.length; i += 1) {
    const m = state.messages[i] as Record<string, unknown>;
    const id = String(m.id || `legacy-msg-${i + 1}`);
    const direction = String(m.direction || "").toLowerCase() === "outbound" || m.from === "staff" ? "outbound" : "inbound";
    await db
      .prepare(
        `INSERT INTO cn_messages (id, client_id, order_id, direction, channel, sender_email, body, created_at)
         VALUES (?, ?, ?, ?, 'portal', ?, ?, ?)
         ON CONFLICT(id) DO NOTHING`,
      )
      .bind(id, m.client_id ? String(m.client_id) : null, m.order_id ? String(m.order_id) : null, direction, String(m.sender_email || m.author || ""), String(m.body || m.text || ""), String(m.created_at || now))
      .run();
  }

  // 7. Paperwork ticks → cn_licensing_files
  for (let i = 0; i < state.paperwork.length; i += 1) {
    const p = state.paperwork[i] as Record<string, unknown>;
    const id = String(p.id || `legacy-pw-${i + 1}`);
    const clientId = String(p.client_id || "");
    if (!clientId) continue;
    await db
      .prepare(
        `INSERT INTO cn_licensing_files (id, client_id, order_id, category, status, original_name, content_type, size_bytes, key_id, iv_b64, ciphertext_b64, uploaded_at)
         VALUES (?, ?, ?, ?, ?, ?, '', 0, '', '', NULL, ?)
         ON CONFLICT(id) DO UPDATE SET status = excluded.status`,
      )
      .bind(id, clientId, p.order_id ? String(p.order_id) : null, mapLicensingCategory(p.kind || p.category), mapLicensingStatus(p.status), String(p.name || p.original_name || ""), String(p.updated_at || p.created_at || now))
      .run();
  }

  // 8. Outbox jobs → cn_outbox_jobs
  for (let i = 0; i < state.outbox.length; i += 1) {
    const o = state.outbox[i] as Record<string, unknown>;
    const id = String(o.id || `legacy-ob-${i + 1}`);
    const st = ["queued", "sent", "failed", "blocked"].includes(String(o.status || "")) ? String(o.status) : "queued";
    await db
      .prepare(
        `INSERT INTO cn_outbox_jobs (id, type, order_id, status, payload_json, note, error, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET status = excluded.status, note = excluded.note, error = excluded.error, updated_at = excluded.updated_at`,
      )
      .bind(id, String(o.type || "usa-po"), o.order_id ? String(o.order_id) : null, st, JSON.stringify(o), String(o.note || ""), String(o.error || ""), String(o.created_at || o.updated_at || now), String(o.updated_at || now))
      .run();
  }

  // 9. Settings (automation + terms)
  if (state.automation && typeof state.automation === "object") {
    await db
      .prepare(
        `INSERT INTO cn_settings (key, value_json, updated_at, updated_by)
         VALUES ('automation', ?, ?, 'migration')
         ON CONFLICT(key) DO NOTHING`,
      )
      .bind(JSON.stringify(state.automation), now)
      .run();
  }
  if (typeof state.terms === "string" && state.terms.trim()) {
    await db
      .prepare(
        `INSERT INTO cn_settings (key, value_json, updated_at, updated_by)
         VALUES ('configurator_terms', ?, ?, 'migration')
         ON CONFLICT(key) DO NOTHING`,
      )
      .bind(JSON.stringify({ text: state.terms }), now)
      .run();
  }

  // 10. Parity counts
  return parityReport(db, state, Boolean(row));
}

async function parityReport(db: D1Database, state: ReturnType<typeof normaliseWorkspace>, workspaceRowPresent: boolean, strict = false): Promise<MigrationParityReport> {
  const pair = async (before: number, table: string): Promise<CountPair> => {
    const after = await tableCount(db, table, strict);
    return { before, after, match: after >= before };
  };

  const counts = {
    clients: await pair(state.clients.length, "cn_clients"),
    orders: await pair(state.quoteRequests.length, "cn_orders"),
    journeys: await pair(state.journeys.length, "cn_order_journeys"),
    documents: await pair(state.documents.length, "cn_documents"),
    receipts: await pair(state.receipts.length, "cn_receipts"),
    messages: await pair(state.messages.length, "cn_messages"),
    licensing: await pair(state.paperwork.length, "cn_licensing_files"),
    outbox: await pair(state.outbox.length, "cn_outbox_jobs"),
    enquiries: await tableCount(db, "cn_general_enquiries", strict),
    newsletterSignups: await tableCount(db, "cn_newsletter_signups", strict),
    editorialRecords: await tableCount(db, "cn_editorial_records", strict),
  };

  const parityOk =
    counts.clients.match &&
    counts.orders.match &&
    counts.journeys.match &&
    counts.documents.match &&
    counts.receipts.match &&
    counts.messages.match &&
    counts.licensing.match &&
    counts.outbox.match;

  return { parityOk, workspaceRowPresent, counts };
}

// These tables are supplied separately from relational bootstrap. A version
// stamp alone says nothing about their presence or the carry-over outcome.
const prerequisites = [
  "cn_workspace_state", "cn_client_codes", "cn_client_sessions", "cn_auth_limits",
  "cn_editorial_records", "cn_general_enquiry_limits", "cn_general_enquiry_events",
  "cn_sync_state", "cn_newsletter_signups",
];

/** Read-only Operations diagnostic. Never invoke bootstrap or retry an import here. */
export async function readWorkspaceParity(db: D1Database): Promise<MigrationParityReport> {
  const tables = await db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all<{ name: string }>();
  const names = new Set(tables.results.map(row => row.name));
  const complete = prerequisites.every(name => names.has(name));
  const row = names.has("cn_workspace_state")
    ? await db.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").first<{ payload: string }>()
    : null;
  const raw = row ? JSON.parse(row.payload) : {};
  const state = normaliseWorkspace(raw);
  const report = await parityReport(db, state, Boolean(row), complete);
  if (!complete || !row || !raw || typeof raw !== "object" || Array.isArray(raw)) {
    report.parityOk = false;
    return report;
  }

  // Fixed identifiers and deterministic fallback keys mirror the importer.
  // Bind only keys, never payloads. Extra rows cannot replace missing keys.
  const sources = [
    ["clients", "clients", "cn_clients", "client"],
    ["orders", "quoteRequests", "cn_orders", "qr"],
    ["journeys", "journeys", "cn_order_journeys", "jr"],
    ["documents", "documents", "cn_documents", "doc"],
    ["receipts", "receipts", "cn_receipts", "rc"],
    ["messages", "messages", "cn_messages", "msg"],
    ["licensing", "paperwork", "cn_licensing_files", "pw"],
    ["outbox", "outbox", "cn_outbox_jobs", "ob"],
  ] as const;
  for (const [key, source, table, prefix] of sources) {
    const pair = report.counts[key];
    if (source in raw && !Array.isArray(raw[source])) pair.match = false;
    const ids = state[source].map((item, i) => String(item.id || `legacy-${prefix}-${i + 1}`));
    if (new Set(ids).size !== ids.length) pair.match = false;
    if (pair.match && ids.length) {
      const found = await db.prepare(
        `SELECT COUNT(*) AS n FROM ${table} WHERE id IN (SELECT value FROM json_each(?))`,
      ).bind(JSON.stringify(ids)).first<{ n: number }>();
      pair.match = found?.n === ids.length;
    }
    if (!pair.match) report.parityOk = false;
  }
  const carry = await db.prepare(`SELECT COUNT(*) AS remaining FROM cn_editorial_records AS old
    WHERE old.kind IN ('article', 'hotspot-banner') AND NOT EXISTS (
      SELECT 1 FROM cms_documents AS doc
      WHERE doc.id = (CASE old.kind WHEN 'article' THEN 'news' ELSE old.kind END) || ':' || old.slug
        AND doc.slug = old.slug AND doc.kind = CASE old.kind WHEN 'article' THEN 'news' ELSE old.kind END
    )`).first<{ remaining: number }>();
  if (carry?.remaining !== 0) report.parityOk = false;
  return report;
}
