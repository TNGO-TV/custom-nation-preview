/**
 * Relational Operations data layer (Inbox, Orders, Journeys, Clients, Documents, Settings, Audit).
 *
 * - Runs on normalized D1 tables (0013_operations_relational.sql).
 * - Never runs schema work or the legacy workspace copy on a request: the schema is applied once per deploy
 *   (`scripts/apply-d1-schema.mjs`) and the copy is the deliberate `scripts/migrate-workspace-to-d1.mjs` step.
 * - Performs best-effort rollback-safe mirror writes back to `cn_workspace_state` so an automatic
 *   Worker rollback never loses newly created clients, quotes, invoices, or journeys.
 */
import type { JourneyUpdate } from "../src/lib/order-journey.ts";
import { JOURNEY_STEPS, stepsForOrigin, type JourneyStep, type OriginRegion } from "./workspace-migration.ts";
import { commitWorkspace } from "./workspace-row.ts";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms.ts";
import { listLicensingTicks } from "./licensing-vault.ts";
import { money } from "../src/lib/workspace.ts";

export type StaffActor = { name: string; email: string };

export type EftBankSettings = {
  bankName: string;
  accountName: string;
  accountNumber: string;
  branchCode: string;
  accountType?: string;
  referenceHint?: string;
};

export type OperationsSettings = {
  eft: EftBankSettings;
  staffRoles: Record<string, "Owner" | "Sales" | "Editor">;
  automation: {
    autoPublishQuoteDocument: boolean;
    invoiceOnAccepted: boolean;
    invoiceSkipZero: boolean;
    invoiceTaxPercent: number;
    invoiceDueDays: number;
    autoOpenJourneyOnPayment: boolean;
  };
  configuratorTerms: string;
};

export const DEFAULT_OPERATIONS_SETTINGS: OperationsSettings = {
  eft: {
    bankName: "",
    accountName: "Custom Nation (Pty) Ltd",
    accountNumber: "",
    branchCode: "",
    accountType: "Cheque / Current",
    referenceHint: "Use your invoice number (INV-...) as the payment reference.",
  },
  staffRoles: {},
  automation: {
    autoPublishQuoteDocument: true,
    invoiceOnAccepted: true,
    invoiceSkipZero: true,
    invoiceTaxPercent: 0,
    invoiceDueDays: 7,
    autoOpenJourneyOnPayment: true,
  },
  configuratorTerms: "",
};

/** Best-effort rollback-safe mirror into `cn_workspace_state` (never breaks relational write if absent). */
async function mirrorToLegacyWorkspace(db: D1Database, mutator: (state: Record<string, unknown>) => void): Promise<void> {
  try {
    await commitWorkspace(db, (state) => {
      mutator(state as unknown as Record<string, unknown>);
      return true;
    });
  } catch {
    // Ignore when cn_workspace_state doesn't exist or is full; relational D1 is primary.
  }
}

export async function logAudit(
  db: D1Database,
  actor: StaffActor,
  entityType: string,
  entityId: string,
  action: string,
  summary: string,
  diff: Record<string, unknown> = {},
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO cn_audit_log (id, actor_email, actor_name, entity_type, entity_id, action, summary, diff_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(crypto.randomUUID(), actor.email, actor.name, entityType, entityId, action, summary, JSON.stringify(diff), new Date().toISOString())
    .run();
}

export function formatSaWhatsAppDigits(raw: string): string {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = `27${digits.slice(1)}`;
  return digits;
}

export function buildWhatsAppLink(phone: string, text: string): string {
  const digits = formatSaWhatsAppDigits(phone);
  if (!digits) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export async function getSetting<T>(db: D1Database, key: string, fallback: T): Promise<T> {
  const row = await db.prepare("SELECT value_json FROM cn_settings WHERE key = ?").bind(key).first<{ value_json: string }>();
  if (!row) return fallback;
  try {
    return { ...fallback, ...(JSON.parse(row.value_json) as Record<string, unknown>) } as T;
  } catch {
    return fallback;
  }
}

export async function readOperationsSettings(db: D1Database): Promise<OperationsSettings> {
  const eft = await getSetting<EftBankSettings>(db, "eft", DEFAULT_OPERATIONS_SETTINGS.eft);
  const staffRoles = await getSetting<Record<string, "Owner" | "Sales" | "Editor">>(db, "staff_roles", {});
  const automation = await getSetting(db, "automation", DEFAULT_OPERATIONS_SETTINGS.automation);
  const termsObj = await getSetting<{ text: string }>(db, "configurator_terms", { text: "" });
  return { eft, staffRoles, automation, configuratorTerms: termsObj.text || "" };
}

export async function saveOperationsSettings(
  db: D1Database,
  actor: StaffActor,
  patch: Partial<OperationsSettings>,
): Promise<OperationsSettings> {
  const now = new Date().toISOString();
  const upsert = async (key: string, value: unknown) => {
    await db
      .prepare(
        `INSERT INTO cn_settings (key, value_json, updated_at, updated_by)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      )
      .bind(key, JSON.stringify(value), now, actor.email)
      .run();
  };
  if (patch.eft) await upsert("eft", patch.eft);
  if (patch.staffRoles) await upsert("staff_roles", patch.staffRoles);
  if (patch.automation) await upsert("automation", patch.automation);
  if (typeof patch.configuratorTerms === "string") await upsert("configurator_terms", { text: patch.configuratorTerms });
  await logAudit(db, actor, "settings", "operations", "update-settings", "Updated Operations settings", { keys: Object.keys(patch) });
  return readOperationsSettings(db);
}

export async function upsertClient(
  db: D1Database,
  input: { id?: string; name?: string; email: string; phone?: string; notes?: string },
): Promise<{ id: string; name: string; email: string; phone: string }> {
  const email = String(input.email || "").trim().toLowerCase();
  const now = new Date().toISOString();
  const existing = await db.prepare("SELECT id, name, email, phone FROM cn_clients WHERE email = ?").bind(email).first<{
    id: string;
    name: string;
    email: string;
    phone: string;
  }>();
  if (existing) {
    const nextName = input.name?.trim() || existing.name;
    const nextPhone = input.phone?.trim() || existing.phone;
    await db
      .prepare("UPDATE cn_clients SET name = ?, phone = ?, updated_at = ? WHERE id = ?")
      .bind(nextName, nextPhone, now, existing.id)
      .run();
    return { id: existing.id, name: nextName, email, phone: nextPhone };
  }
  // Keep the client's own id (from sign-up) when it is free, so Operations and the client space agree.
  const wanted = input.id?.trim();
  const idTaken = wanted ? await db.prepare("SELECT 1 AS x FROM cn_clients WHERE id = ?").bind(wanted).first() : null;
  const id = wanted && !idTaken ? wanted : crypto.randomUUID();
  const name = input.name?.trim() || email;
  const phone = input.phone?.trim() || "";
  await db
    .prepare("INSERT INTO cn_clients (id, name, email, phone, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, name, email, phone, input.notes?.trim() || "", now, now)
    .run();
  await mirrorToLegacyWorkspace(db, (state) => {
    const clients = state.clients as Array<Record<string, unknown>>;
    if (!clients.some((c) => String(c.email || "").trim().toLowerCase() === email)) {
      clients.push({ id, name, email, phone });
    }
  });
  return { id, name, email, phone };
}

/** YYYY-MM-DD, or null when no payment term is set. */
export function invoiceDueDate(days: unknown, from = Date.now()): string | null {
  const whole = Math.max(0, Math.round(Number(days) || 0));
  return whole > 0 ? new Date(from + whole * 86_400_000).toISOString().slice(0, 10) : null;
}

/** What has come in on an invoice, refunds (negative receipts) taken off. */
export async function paidOnDocument(db: D1Database, documentId: string): Promise<number> {
  const row = await db.prepare("SELECT COALESCE(SUM(amount_cents), 0) AS paid FROM cn_receipts WHERE document_id = ?").bind(documentId).first<{ paid: number }>();
  return Number(row?.paid || 0);
}

/** The order's live invoice: not void, not archived. */
export async function currentInvoice(db: D1Database, orderId: string): Promise<Record<string, unknown> | null> {
  return db
    .prepare("SELECT * FROM cn_documents WHERE order_id = ? AND kind = 'invoice' AND amount_cents > 0 AND status IN ('issued', 'paid') AND archived_at IS NULL ORDER BY created_at DESC LIMIT 1")
    .bind(orderId)
    .first<Record<string, unknown>>();
}

/**
 * Cancel an order once: voids unpaid invoices and gives counted stock back. Returns false when it was
 * already cancelled, so a second click can't return the stock twice.
 */
export async function cancelOrder(db: D1Database, order: Record<string, unknown>, reason: string): Promise<boolean> {
  const now = new Date().toISOString();
  const id = String(order.id);
  const claimed = await db
    .prepare("UPDATE cn_orders SET cancelled_at = ?, cancel_reason = ?, status = 'archived', updated_at = ? WHERE id = ? AND cancelled_at IS NULL")
    .bind(now, reason, now, id)
    .run();
  if (!Number(claimed.meta?.changes)) return false;
  let taken: Array<{ productId: string; quantity: number }> = [];
  try {
    const payload = JSON.parse(String(order.payload_json || "{}")) as { stockTaken?: typeof taken };
    if (Array.isArray(payload.stockTaken)) taken = payload.stockTaken;
  } catch {
    taken = [];
  }
  await db.batch([
    db.prepare("UPDATE cn_documents SET status = 'void', updated_at = ? WHERE order_id = ? AND kind IN ('invoice', 'quote') AND status <> 'void'").bind(now, id),
    db.prepare("UPDATE cn_order_journeys SET archived_at = ?, updated_at = ? WHERE order_id = ? AND archived_at IS NULL").bind(now, now, id),
    ...taken.map((line) =>
      db.prepare("UPDATE store_products SET stock_qty = stock_qty + ? WHERE id = ? AND stock_qty IS NOT NULL").bind(line.quantity, line.productId),
    ),
  ]);
  return true;
}

function nextReference(prefix: "CN" | "ST"): string {
  const year = new Date().getUTCFullYear();
  const rand = Math.floor(1000 + Math.random() * 9000);
  const suffix = crypto.randomUUID().slice(0, 4).toUpperCase();
  return `${prefix}-${year}-${rand}${suffix}`;
}

export async function createOrderRecord(
  db: D1Database,
  input: {
    source: "quote" | "store" | "configurator" | "hotspot" | "usa" | "brand";
    idempotencyKey?: string;
    clientName: string;
    clientEmail: string;
    clientPhone?: string;
    title: string;
    notes?: string;
    totalCents?: number | null;
    originRegion?: OriginRegion;
    termsAccepted?: boolean;
    termsVersion?: string;
    /** Store orders the team must check first: no invoice until staff issue one. */
    awaitApproval?: boolean;
    payload?: Record<string, unknown>;
    items?: Array<{ productId?: string | null; kind?: "component" | "build" | "custom" | "usa"; title: string; sku?: string; spec?: Record<string, unknown>; quantity?: number; unitPriceCents?: number | null }>;
  },
) {
  if (input.idempotencyKey) {
    const existing = await db.prepare("SELECT * FROM cn_orders WHERE idempotency_key = ?").bind(input.idempotencyKey).first<Record<string, unknown>>();
    if (existing) {
      const invoice = await db.prepare("SELECT * FROM cn_documents WHERE order_id = ? AND kind = 'invoice' ORDER BY created_at DESC LIMIT 1").bind(String(existing.id)).first<Record<string, unknown>>();
      return { order: existing, invoice, deduplicated: true };
    }
  }

  const client = await upsertClient(db, {
    name: input.clientName,
    email: input.clientEmail,
    phone: input.clientPhone || "",
  });

  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const reference = nextReference(input.source === "store" ? "ST" : "CN");
  const totalCents = typeof input.totalCents === "number" && Number.isFinite(input.totalCents) ? Math.round(input.totalCents) : null;
  const initialStatus = input.source === "store" && totalCents !== null && input.termsAccepted && !input.awaitApproval ? "invoiced" : "new";

  await db
    .prepare(
      `INSERT INTO cn_orders (
         id, reference, idempotency_key, source, client_id, client_name, client_email, client_phone,
         title, status, total_cents, currency, notes, payload_json,
         terms_accepted_at, terms_version, accepted_at, invoiced_at, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ZAR', ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      reference,
      input.idempotencyKey ?? null,
      input.source,
      client.id,
      client.name,
      client.email,
      client.phone,
      input.title.slice(0, 200),
      initialStatus,
      totalCents,
      String(input.notes || "").slice(0, 4000),
      JSON.stringify({ ...(input.payload || {}), ...(input.originRegion ? { originRegion: input.originRegion } : {}) }),
      input.termsAccepted ? now : null,
      input.termsAccepted ? input.termsVersion || ORDER_TERMS_VERSION : null,
      input.source === "store" && input.termsAccepted && !input.awaitApproval ? now : null,
      initialStatus === "invoiced" ? now : null,
      now,
      now,
    )
    .run();

  const items = input.items ?? [];
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    await db
      .prepare(
        `INSERT INTO cn_order_items (id, order_id, product_id, kind, title, sku, spec_json, quantity, unit_price_cents, sort)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        id,
        item.productId ?? null,
        item.kind || "component",
        // A product with options carries them in its title, so every list of an order shows them.
        item.title.slice(0, 500),
        String(item.sku || "").slice(0, 80),
        JSON.stringify(item.spec || {}),
        Math.max(1, Math.round(item.quantity || 1)),
        typeof item.unitPriceCents === "number" ? Math.round(item.unitPriceCents) : null,
        i,
      )
      .run();
  }

  let invoice: Record<string, unknown> | null = null;
  if (initialStatus === "invoiced" && totalCents !== null && totalCents > 0) {
    // Store invoices are ALWAYS tax-inclusive single-ZAR (tax_cents = 0, zero VAT build-up).
    const invId = crypto.randomUUID();
    const invNumber = `INV-${reference}`;
    const dueDate = invoiceDueDate((await readOperationsSettings(db)).automation.invoiceDueDays);
    await db
      .prepare(
        `INSERT INTO cn_documents (
           id, order_id, client_id, kind, number, title, description, amount_cents, tax_percent, tax_cents,
           due_date, status, payload_json, client_visible, created_by, created_at, updated_at
         ) VALUES (?, ?, ?, 'invoice', ?, ?, ?, ?, 0, 0, ?, 'issued', ?, 1, 'store-checkout', ?, ?)`,
      )
      .bind(
        invId,
        id,
        client.id,
        invNumber,
        `EFT Invoice ${invNumber}`,
        input.title,
        totalCents,
        dueDate,
        JSON.stringify({ items, source: "store", termsVersion: input.termsVersion || ORDER_TERMS_VERSION }),
        now,
        now,
      )
      .run();
    invoice = await db.prepare("SELECT * FROM cn_documents WHERE id = ?").bind(invId).first<Record<string, unknown>>();
    await mirrorToLegacyWorkspace(db, (state) => {
      (state.documents as Array<Record<string, unknown>>).push({
        id: invId,
        order_id: id,
        client_id: client.id,
        kind: "invoice",
        number: invNumber,
        description: input.title,
        amount_cents: totalCents,
        tax_cents: 0,
        status: "issued",
        created_at: now,
      });
    });
  }

  const order = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(id).first<Record<string, unknown>>();
  return { order, invoice, deduplicated: false };
}

export async function readUnifiedInbox(db: D1Database, filter: { type?: string; status?: string; query?: string } = {}) {
  const items: Array<Record<string, unknown>> = [];

  // Map email -> clientId so enquiries & orders link straight to the Client profile.
  const clientIdByEmail = new Map<string, string>();
  try {
    const clientRows = await db.prepare("SELECT id, email FROM cn_clients WHERE archived_at IS NULL").all<{ id: string; email: string }>();
    for (const c of clientRows.results ?? []) {
      const em = String(c.email || "").trim().toLowerCase();
      if (em) clientIdByEmail.set(em, String(c.id));
    }
  } catch {
    // Ignore in minimal test DBs
  }

  // 1. General enquiries (surfaces the 3 previously hidden cn_general_enquiries rows!)
  try {
    const enqs = await db
      .prepare("SELECT * FROM cn_general_enquiries ORDER BY created_at DESC LIMIT 200")
      .all<Record<string, unknown>>();
    for (const e of enqs.results ?? []) {
      const archived = Boolean(e.archived_at);
      const status = archived ? "archived" : String(e.status || "new");
      const email = String(e.email || "").trim();
      items.push({
        id: String(e.id),
        clientId: clientIdByEmail.get(email.toLowerCase()) || null,
        kind: "enquiry",
        title: String(e.subject || "Website enquiry"),
        fromName: String(e.name || ""),
        fromEmail: email,
        fromPhone: String(e.phone || ""),
        preview: String(e.message || ""),
        status,
        needsAction: !archived && status === "new",
        assignedTo: String(e.assigned_to || ""),
        replyNote: String(e.staff_reply_note || ""),
        createdAt: typeof e.created_at === "number" ? new Date(e.created_at * 1000).toISOString() : String(e.created_at || ""),
      });
    }
  } catch {
    // Table absent in minimal tests
  }

  // 2. Quotes & Store orders
  const orders = await db
    .prepare("SELECT * FROM cn_orders ORDER BY created_at DESC LIMIT 200")
    .all<Record<string, unknown>>();
  for (const o of orders.results ?? []) {
    const archived = Boolean(o.archived_at) || o.status === "archived";
    const status = archived ? "archived" : String(o.status || "new");
    const kind = o.source === "store" ? "store_order" : "quote";
    const email = String(o.client_email || "").trim();
    items.push({
      id: String(o.id),
      orderId: String(o.id),
      clientId: (o.client_id ? String(o.client_id) : null) || clientIdByEmail.get(email.toLowerCase()) || null,
      reference: String(o.reference || ""),
      kind,
      title: String(o.title || o.reference || "Quote request"),
      fromName: String(o.client_name || ""),
      fromEmail: email,
      fromPhone: String(o.client_phone || ""),
      preview: o.total_cents != null ? `${money(Number(o.total_cents))} · ${status}` : `${String(o.notes || "Awaiting pricing")}`,
      status,
      needsAction: !archived && ["new", "pricing", "accepted", "invoiced"].includes(status),
      assignedTo: String(o.assigned_to || ""),
      totalCents: o.total_cents ?? null,
      createdAt: String(o.created_at || ""),
    });
  }

  // 3. Inbound client messages
  const msgs = await db
    .prepare(
      `SELECT m.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone
       FROM cn_messages m
       LEFT JOIN cn_clients c ON c.id = m.client_id
       WHERE m.direction = 'inbound'
       ORDER BY m.created_at DESC LIMIT 200`,
    )
    .all<Record<string, unknown>>();
  for (const m of msgs.results ?? []) {
    const archived = Boolean(m.archived_at);
    const unread = !archived && !m.read_at;
    items.push({
      id: String(m.id),
      clientId: m.client_id ? String(m.client_id) : null,
      orderId: m.order_id ? String(m.order_id) : null,
      kind: "message",
      title: `Message from ${String(m.client_name || m.sender_email || "Client")}`,
      fromName: String(m.client_name || ""),
      fromEmail: String(m.client_email || m.sender_email || ""),
      fromPhone: String(m.client_phone || ""),
      preview: String(m.body || ""),
      status: archived ? "archived" : unread ? "new" : "handled",
      needsAction: unread,
      assignedTo: "",
      createdAt: String(m.created_at || ""),
    });
  }

  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));

  const counts = {
    total: items.filter((i) => i.status !== "archived").length,
    needsAction: items.filter((i) => Boolean(i.needsAction)).length,
    enquiries: items.filter((i) => i.kind === "enquiry" && i.status !== "archived").length,
    quotes: items.filter((i) => i.kind === "quote" && i.status !== "archived").length,
    storeOrders: items.filter((i) => i.kind === "store_order" && i.status !== "archived").length,
    messages: items.filter((i) => i.kind === "message" && i.status !== "archived").length,
  };

  let filtered = items;
  if (filter.type && filter.type !== "all") {
    filtered = filtered.filter((i) => i.kind === filter.type);
  }
  if (filter.status === "needs_action") {
    filtered = filtered.filter((i) => Boolean(i.needsAction));
  } else if (filter.status === "archived") {
    filtered = filtered.filter((i) => i.status === "archived");
  } else if (filter.status !== "all") {
    filtered = filtered.filter((i) => i.status !== "archived");
  }
  if (filter.query?.trim()) {
    const q = filter.query.trim().toLowerCase();
    filtered = filtered.filter((i) =>
      `${i.title} ${i.fromName} ${i.fromEmail} ${i.preview} ${i.reference || ""}`.toLowerCase().includes(q),
    );
  }

  return { items: filtered, counts };
}

export async function readOrdersList(db: D1Database, filter: { status?: string; query?: string } = {}) {
  const rows = await db
    .prepare(
      `SELECT o.*, j.id AS journey_id, j.current_step AS journey_step, j.origin_region, j.dealer_name, j.serials
       FROM cn_orders o
       LEFT JOIN cn_order_journeys j ON j.order_id = o.id AND j.archived_at IS NULL
       ORDER BY o.created_at DESC LIMIT 300`,
    )
    .all<Record<string, unknown>>();
  let list = rows.results ?? [];
  if (filter.status === "archived") {
    list = list.filter((o) => Boolean(o.archived_at) || o.status === "archived");
  } else if (filter.status && filter.status !== "all") {
    list = list.filter((o) => o.status === filter.status && !o.archived_at);
  } else {
    list = list.filter((o) => !o.archived_at && o.status !== "archived");
  }
  if (filter.query?.trim()) {
    const q = filter.query.trim().toLowerCase();
    list = list.filter((o) =>
      `${o.reference} ${o.title} ${o.client_name} ${o.client_email} ${o.serials || ""}`.toLowerCase().includes(q),
    );
  }
  return list;
}

export async function readOrderDetail(db: D1Database, orderId: string) {
  const order = await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(orderId).first<Record<string, unknown>>();
  if (!order) return null;
  const items = (await db.prepare("SELECT * FROM cn_order_items WHERE order_id = ? ORDER BY sort ASC").bind(orderId).all()).results ?? [];
  const journey = await db.prepare("SELECT * FROM cn_order_journeys WHERE order_id = ? AND archived_at IS NULL").bind(orderId).first<Record<string, unknown>>();
  const documents = (await db.prepare("SELECT * FROM cn_documents WHERE order_id = ? ORDER BY created_at DESC").bind(orderId).all()).results ?? [];
  const receipts = (await db.prepare("SELECT * FROM cn_receipts WHERE order_id = ? ORDER BY created_at DESC").bind(orderId).all()).results ?? [];
  const origin = (journey?.origin_region as OriginRegion) || "usa";
  return { order, items, journey, documents, receipts, availableSteps: stepsForOrigin(origin), allSteps: JOURNEY_STEPS };
}

export async function readClientsList(db: D1Database, query = "") {
  const clients = (
    await db
      .prepare(
        `SELECT c.*,
                (SELECT COUNT(*) FROM cn_orders o WHERE o.client_id = c.id AND o.archived_at IS NULL) AS order_count,
                (SELECT COUNT(*) FROM cn_order_journeys j WHERE j.client_id = c.id AND j.archived_at IS NULL) AS journey_count,
                (SELECT COUNT(*) FROM cn_licensing_files l WHERE l.client_id = c.id AND l.status IN ('received','verified')) AS licensing_received_count
         FROM cn_clients c
         WHERE c.archived_at IS NULL
         ORDER BY c.updated_at DESC LIMIT 300`,
      )
      .all<Record<string, unknown>>()
  ).results ?? [];

  if (!query.trim()) return clients;
  const q = query.trim().toLowerCase();
  return clients.filter((c) => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q));
}

export async function readClientDetail(db: D1Database, clientId: string) {
  const client = await db.prepare("SELECT * FROM cn_clients WHERE id = ?").bind(clientId).first<Record<string, unknown>>();
  if (!client) return null;
  const orders = (await db.prepare("SELECT * FROM cn_orders WHERE client_id = ? ORDER BY created_at DESC").bind(clientId).all()).results ?? [];
  const journeys = (
    await db
      .prepare(
        `SELECT j.*, o.reference AS order_reference
         FROM cn_order_journeys j
         LEFT JOIN cn_orders o ON o.id = j.order_id
         WHERE j.client_id = ? AND j.archived_at IS NULL
         ORDER BY j.updated_at DESC`,
      )
      .bind(clientId)
      .all()
  ).results ?? [];
  const documents = (await db.prepare("SELECT * FROM cn_documents WHERE client_id = ? ORDER BY created_at DESC").bind(clientId).all()).results ?? [];
  const messages = (await db.prepare("SELECT * FROM cn_messages WHERE client_id = ? ORDER BY created_at ASC").bind(clientId).all()).results ?? [];
  const licensing = await listLicensingTicks(db, clientId);
  return { client, orders, journeys, documents, messages, licensing };
}

export async function readJourneysList(db: D1Database, filter: { step?: string; query?: string } = {}) {
  const rows = (
    await db
      .prepare(
        `SELECT j.*,
                c.name AS client_name, c.email AS client_email, c.phone AS client_phone,
                o.reference AS order_reference, o.status AS order_status, o.total_cents AS order_total_cents
         FROM cn_order_journeys j
         LEFT JOIN cn_clients c ON c.id = j.client_id
         LEFT JOIN cn_orders o ON o.id = j.order_id
         ORDER BY j.updated_at DESC LIMIT 300`,
      )
      .all<Record<string, unknown>>()
  ).results ?? [];

  const nonArchived = rows.filter((j) => !j.archived_at);
  const counts: Record<string, number> = {
    all: nonArchived.length,
    active: nonArchived.filter((j) => j.current_step !== "collected").length,
    archived: rows.filter((j) => Boolean(j.archived_at)).length,
  };
  for (const step of JOURNEY_STEPS) {
    counts[step.id] = nonArchived.filter((j) => j.current_step === step.id).length;
  }

  let list = rows;
  if (filter.step === "archived") {
    list = rows.filter((j) => Boolean(j.archived_at));
  } else if (filter.step === "active") {
    list = nonArchived.filter((j) => j.current_step !== "collected");
  } else if (filter.step && filter.step !== "all") {
    list = nonArchived.filter((j) => j.current_step === filter.step);
  } else {
    list = nonArchived;
  }

  if (filter.query?.trim()) {
    const q = filter.query.trim().toLowerCase();
    list = list.filter((j) =>
      `${j.title} ${j.client_name || ""} ${j.client_email || ""} ${j.order_reference || ""} ${j.dealer_name || ""} ${j.serials || ""}`
        .toLowerCase()
        .includes(q),
    );
  }

  return { journeys: list, counts };
}

export async function readJourneyDetail(db: D1Database, journeyId: string) {
  const journey = await db
    .prepare(
      `SELECT j.*,
              c.name AS client_name, c.email AS client_email, c.phone AS client_phone,
              o.reference AS order_reference, o.status AS order_status, o.total_cents AS order_total_cents
       FROM cn_order_journeys j
       LEFT JOIN cn_clients c ON c.id = j.client_id
       LEFT JOIN cn_orders o ON o.id = j.order_id
       WHERE j.id = ?`,
    )
    .bind(journeyId)
    .first<Record<string, unknown>>();
  if (!journey) return null;
  const order = journey.order_id
    ? await db.prepare("SELECT * FROM cn_orders WHERE id = ?").bind(journey.order_id).first<Record<string, unknown>>()
    : null;
  const documents = journey.order_id
    ? (await db.prepare("SELECT * FROM cn_documents WHERE order_id = ? ORDER BY created_at DESC").bind(journey.order_id).all()).results ?? []
    : journey.client_id
      ? (await db.prepare("SELECT * FROM cn_documents WHERE client_id = ? ORDER BY created_at DESC LIMIT 20").bind(journey.client_id).all()).results ?? []
      : [];
  const origin = (journey.origin_region as OriginRegion) || "usa";
  return { journey, order, documents, availableSteps: stepsForOrigin(origin), allSteps: JOURNEY_STEPS };
}

/** Saved stage changes for one journey, newest first. Older entries carry the stage only in their summary. */
export async function readJourneyUpdates(db: D1Database, journeyId: string): Promise<JourneyUpdate[]> {
  const rows = (
    await db
      .prepare(
        `SELECT id, summary, diff_json, created_at FROM cn_audit_log
         WHERE entity_type = 'journey' AND entity_id = ? AND action = 'update'
         ORDER BY created_at DESC LIMIT 100`,
      )
      .bind(journeyId)
      .all<{ id: string; summary: string; diff_json: string; created_at: string }>()
  ).results ?? [];
  return rows.flatMap((row) => {
    let diff: Record<string, unknown> = {};
    try {
      diff = (JSON.parse(row.diff_json || "{}") as Record<string, unknown>) || {};
    } catch {
      diff = {};
    }
    const step = String(diff.step || JOURNEY_STEPS.find((s) => row.summary === `Updated journey to ${s.label}`)?.id || "");
    if (!step) return [];
    return [
      {
        id: row.id,
        step,
        note: String(diff.note || ""),
        created_at: row.created_at,
        email: String(diff.email || "") as JourneyUpdate["email"],
        emailTo: String(diff.emailTo || ""),
      },
    ];
  });
}

export async function readDocumentsList(db: D1Database, filter: { kind?: string; status?: string; query?: string } = {}) {
  const rows = (
    await db
      .prepare(
        `SELECT d.*,
                c.name AS client_name, c.email AS client_email,
                o.reference AS order_reference
         FROM cn_documents d
         LEFT JOIN cn_clients c ON c.id = d.client_id
         LEFT JOIN cn_orders o ON o.id = d.order_id
         WHERE d.archived_at IS NULL
         ORDER BY d.created_at DESC LIMIT 300`,
      )
      .all<Record<string, unknown>>()
  ).results ?? [];

  let list = rows;
  if (filter.kind && filter.kind !== "all") {
    list = list.filter((d) => d.kind === filter.kind);
  }
  if (filter.status && filter.status !== "all") {
    list = list.filter((d) => d.status === filter.status);
  }
  if (filter.query?.trim()) {
    const q = filter.query.trim().toLowerCase();
    list = list.filter((d) =>
      `${d.number} ${d.title} ${d.client_name || ""} ${d.client_email || ""} ${d.order_reference || ""} ${d.serials || ""}`
        .toLowerCase()
        .includes(q),
    );
  }
  return list;
}

export async function readAuditLog(db: D1Database, limit = 100) {
  return (await db.prepare("SELECT * FROM cn_audit_log ORDER BY created_at DESC LIMIT ?").bind(limit).all()).results ?? [];
}

export async function readOutboxJobs(db: D1Database, limit = 50) {
  return (await db.prepare("SELECT * FROM cn_outbox_jobs ORDER BY created_at DESC LIMIT ?").bind(limit).all()).results ?? [];
}

/**
 * Self-healing backstop (Cron Trigger): any client in the legacy `cn_workspace_state` row that is missing
 * from `cn_clients` (matched by email) is added with its own id. Client sign-up writes the legacy row first,
 * so without this a client who registered after the one-off migration never showed in Operations.
 * Never changes or removes existing rows. Returns how many were added.
 */
export async function syncLegacyClients(db: D1Database): Promise<number> {
  let payload: string | null = null;
  try {
    const row = await db.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").first<{ payload: string }>();
    payload = row?.payload ?? null;
  } catch {
    return 0;
  }
  if (!payload) return 0;
  let clients: Array<Record<string, unknown>> = [];
  try {
    const parsed = JSON.parse(payload) as { clients?: unknown };
    clients = Array.isArray(parsed.clients) ? (parsed.clients as Array<Record<string, unknown>>) : [];
  } catch {
    return 0;
  }
  const known = new Set(
    ((await db.prepare("SELECT email FROM cn_clients").all<{ email: string }>()).results ?? []).map((r) =>
      String(r.email || "").trim().toLowerCase(),
    ),
  );
  let added = 0;
  for (const c of clients) {
    const email = String(c.email || "").trim().toLowerCase();
    if (!email || known.has(email)) continue;
    await upsertClient(db, { id: String(c.id || ""), name: String(c.name || ""), email, phone: String(c.phone || "") });
    known.add(email);
    added += 1;
  }
  return added;
}
