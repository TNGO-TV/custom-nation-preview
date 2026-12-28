/**
 * Client portal API (/api/client/*). Every read and write is scoped on the server to the
 * signed-in, email-verified client from the cn_session cookie. Nothing here takes a client id,
 * email or document owner from the browser.
 *
 * Upgraded (6 Dec 2026):
 * - Merges relational cn_orders, cn_order_journeys, cn_documents, and cn_licensing_files ticks.
 * - Adds POST /api/client/licensing/upload (AES-256-GCM encrypted at rest; tick-only back to client;
 *   only secure@customnation.co.za can ever download files via Operations).
 * - Returns configured EFT banking details on GET /api/client/documents/:id ONLY to the signed-in owner.
 */
import { env } from "cloudflare:workers";
import { sessionClientId, isVerified, publicClient, type ClientRecord } from "./client-session";
import { commitWorkspace, loadWorkspace, type WorkspacePayload } from "./workspace-row";
import { hit, RateLimitError } from "./rate-limit";
import { notifyStaff } from "./mailer";
import { readJourneyUpdates, readOperationsSettings, upsertClient } from "./operations-store";
import { listLicensingTicks, uploadLicensingFile, VaultError } from "./licensing-vault";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms";

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

type Row = Record<string, any>;

const ORDER_FIELDS = ["id", "reference", "source", "title", "status", "total_cents", "terms_accepted_at", "terms_version", "cancelled_at", "created_at", "updated_at"] as const;
const QUOTE_FIELDS = ["id", "status", "total_cents", "line_items_json", "build_json", "message", "spec_family", "created_at", "updated_at"] as const;
const DOCUMENT_FIELDS = [
  "id",
  "kind",
  "number",
  "title",
  "description",
  "amount_cents",
  "tax_cents",
  "status",
  "due_date",
  "serials",
  "quote_id",
  "order_id",
  "created_at",
  "issued_at",
] as const;

function pick<T extends readonly string[]>(row: Row, fields: T): Row {
  const out: Row = {};
  for (const key of fields) if (row[key] !== undefined) out[key] = row[key];
  return out;
}

/** Everything in the workspace that belongs to this client, and nothing else. */
export function clientView(state: WorkspacePayload, client: ClientRecord) {
  const email = client.email.toLowerCase();
  const journeys = (state.journeys as Row[]).filter((row) => row.client_id === client.id);
  const journeyIds = new Set(journeys.map((row) => row.id));
  const documents = (state.documents as Row[])
    .filter((row) => row.client_id === client.id && row.kind !== "purchase-order" && row.kind !== "usa-supplier-invoice")
    .map((row) => pick(row, DOCUMENT_FIELDS));
  const documentIds = new Set(documents.map((row) => row.id));
  return {
    user: publicClient(client),
    journeys,
    updates: (state.updates as Row[]).filter((row) => row.client_id === client.id || journeyIds.has(row.journey_id)),
    documents,
    receipts: (state.receipts as Row[])
      .filter((row) => documentIds.has(row.document_id))
      .map((row) => pick(row, ["id", "document_id", "amount_cents", "created_at"] as const)),
    quoteRequests: (state.quoteRequests as Row[])
      .filter((row) => String(row.email || "").toLowerCase() === email)
      .map((row) => pick(row, QUOTE_FIELDS)),
    messages: (state.messages as Row[])
      .filter((row) => row.client_id === client.id)
      .map((row) => pick(row, ["id", "direction", "author", "body", "created_at"] as const)),
    paperwork: (state.paperwork as Row[])
      .filter((row) => row.client_id === client.id)
      .map((row) => pick(row, ["id", "kind", "title", "status", "created_at", "updated_at"] as const)),
  };
}

async function readBody(request: Request): Promise<Row> {
  const text = await request.text();
  if (text.length > 16384) throw new PortalError(413, "That message is too long.");
  try {
    const value = JSON.parse(text || "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    throw new PortalError(400, "We couldn’t read that request.");
  }
}

class PortalError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function relationalClientExtras(db: D1Database, client: ClientRecord) {
  try {
    // Older imports may use a different id. Require exactly one email match and
    // reject conflicting id bindings. Only the existing sync path provisions profiles.
    const email = client.email.trim().toLowerCase();
    const matches = (await db.prepare("SELECT id, email FROM cn_clients WHERE id = ? OR email = ? LIMIT 2")
      .bind(client.id, email).all<{ id: string; email: string }>()).results;
    if (!email || matches.length !== 1 || matches[0].email !== email) {
      throw new Error("Profile binding unavailable");
    }
    const relClient = matches[0];
    const orders = ((
      await db
        .prepare("SELECT * FROM cn_orders WHERE (client_id = ? OR lower(client_email) = ?) AND archived_at IS NULL ORDER BY created_at DESC")
        .bind(relClient.id, client.email.toLowerCase())
        .all<Row>()
    ).results ?? []).map((row) => pick(row, ORDER_FIELDS));
    const relJourneys = (
      await db
        .prepare("SELECT id, order_id, title, origin_region, current_step, checks_json, dealer_name, serials, travel_date, note, updated_at, created_at FROM cn_order_journeys WHERE client_id = ? AND archived_at IS NULL ORDER BY updated_at DESC")
        .bind(relClient.id)
        .all<Row>()
    ).results ?? [];
    // Clients see the stage, the note and when it changed. Who saved it and where it was emailed stay with staff.
    for (const journey of relJourneys) {
      journey.updates = (await readJourneyUpdates(db, String(journey.id))).map((row) => pick(row, ["id", "step", "note", "created_at"] as const));
    }
    const relMessages = (
      await db
        .prepare("SELECT id, direction, body, created_at FROM cn_messages WHERE client_id = ? AND channel != 'note' ORDER BY created_at")
        .bind(relClient.id)
        .all<Row>()
    ).results ?? [];
    const relDocs = (
      await db
        .prepare("SELECT * FROM cn_documents WHERE client_id = ? AND client_visible = 1 AND archived_at IS NULL AND kind NOT IN ('purchase-order', 'usa-supplier-invoice') ORDER BY created_at DESC")
        .bind(relClient.id)
        .all<Row>()
    ).results ?? [];
    const licensing = await listLicensingTicks(db, relClient.id);
    const settings = await readOperationsSettings(db);
    return { relClientId: relClient.id, orders, relJourneys, relDocs, relMessages, licensing, eft: settings.eft, unavailable: false };
  } catch (error) {
    console.error(`[portal] orders and journeys could not be read (${error instanceof Error ? error.message : "error"})`);
    return { relClientId: client.id, orders: [], relJourneys: [], relDocs: [], relMessages: [], licensing: [], eft: null, unavailable: true };
  }
}

export async function handleClientPortalApi(db: D1Database, request: Request, path: string): Promise<Response | null> {
  if (path !== "/api/client" && !path.startsWith("/api/client/")) return null;
  try {
    const unauthorized = () => json(401, { error: "Please sign in to your client space.", code: "CLIENT_SIGNIN_REQUIRED" });
    const clientId = await sessionClientId(db, request);
    if (!clientId) return unauthorized();
    const state = await loadWorkspace(db);
    const client = (state.clients as ClientRecord[]).find(row => row.id === clientId);
    if (!client || !isVerified(client)) return unauthorized();

    if (path === "/api/client/portal") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const base = clientView(state, client);
      const extra = await relationalClientExtras(db, client);
      // The old workspace copy of a store invoice is never updated, so the D1 row (paid, void) wins.
      const relIds = new Set(extra.relDocs.map((d) => d.id));
      const mergedDocs = [
        ...base.documents.filter((d) => !relIds.has(d.id)),
        ...extra.relDocs.map((d) => pick(d, DOCUMENT_FIELDS)),
      ];
      // Replies sent from the Operations inbox are stored only in cn_messages.
      const messageIds = new Set(base.messages.map((m) => m.id));
      const messages = [
        ...base.messages,
        ...extra.relMessages
          .filter((m) => !messageIds.has(m.id))
          .map((m) => ({
            id: m.id,
            direction: m.direction === "outbound" ? "staff" : "client",
            author: m.direction === "outbound" ? "Custom Nation" : client.name,
            body: m.body,
            created_at: m.created_at,
          })),
      ].sort((a, b) => String(a.created_at || "").localeCompare(String(b.created_at || "")));
      return json(200, {
        ...base,
        messages,
        trackingUnavailable: extra.unavailable,
        documents: mergedDocs,
        orders: extra.orders,
        orderJourneys: extra.relJourneys,
        licensing: extra.licensing,
        termsVersion: ORDER_TERMS_VERSION,
      });
    }

    const documentMatch = path.match(/^\/api\/client\/documents\/([A-Za-z0-9-]{1,80})$/);
    if (documentMatch) {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const view = clientView(state, client);
      const extra = await relationalClientExtras(db, client);
      const document =
        extra.relDocs.find((row) => row.id === documentMatch[1]) ||
        view.documents.find((row) => row.id === documentMatch[1]);
      // Same answer for "missing" and "someone else's", so ids can't be probed.
      if (!document) return json(404, { error: "Document not found." });
      const relReceipts =
        (
          await db
            .prepare("SELECT id, document_id, amount_cents, created_at FROM cn_receipts WHERE document_id = ?")
            .bind(document.id)
            .all<Row>()
            .catch(() => ({ results: [] as Row[] }))
        ).results ?? [];
      const legacyReceipts = view.receipts.filter((row) => row.document_id === document.id);
      const receiptIds = new Set(legacyReceipts.map((r) => r.id));
      const receipts = [...legacyReceipts, ...relReceipts.filter((r) => !receiptIds.has(r.id))];
      return json(200, {
        document: pick(document, DOCUMENT_FIELDS),
        clientName: client.name,
        receipts,
        // Owner-approved EFT banking details shown ONLY to the signed-in invoice owner when configured in Settings.
        eft: document.kind === "invoice" && document.status !== "void" && extra.eft?.accountNumber ? extra.eft : null,
      });
    }

    if (path === "/api/client/licensing/upload") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      await hit(db, `client-licensing:${client.id}`, 15, 3600, "Too many uploads right now. Please wait a little before trying again.");
      const form = await request.formData();
      const file = form.get("file");
      const category = String(form.get("category") || "");
      const orderId = String(form.get("orderId") || "").trim() || null;
      if (!(file instanceof File)) return json(400, { error: "Choose a file to upload." });
      const bytes = new Uint8Array(await file.arrayBuffer());
      const relClient = await upsertClient(db, { name: client.name, email: client.email, phone: client.phone });
      const tick = await uploadLicensingFile(
        db,
        (env ?? {}) as { LICENSING_VAULT_KEY?: string; AUTH_SECRET?: string },
        {
          clientId: relClient.id,
          orderId,
          category,
          originalName: file.name,
          contentType: file.type,
          bytes,
        },
      );
      await notifyStaff(`Licensing document received from ${client.name}`, [
        `${client.name} (${client.email}) uploaded ${category.replace(/_/g, " ")}.`,
        "Only secure@customnation.co.za can open the file in Operations → Clients.",
      ]).catch(() => null);
      return json(201, { ok: true, tick });
    }

    if (path === "/api/client/messages") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const body = await readBody(request);
      const message = String(body.body || "").trim().slice(0, 3000);
      if (!message) return json(400, { error: "Write a message first." });
      await hit(db, `client-message:${client.id}`, 30, 3600, "You’ve sent a lot of messages. Please wait a little before sending more.");
      const now = new Date().toISOString();
      const msgId = crypto.randomUUID();
      const created = await commitWorkspace(db, (fresh) => {
        const row = {
          id: msgId,
          client_id: client.id,
          direction: "client",
          author: client.name,
          body: message,
          created_at: now,
        };
        (fresh.messages as Row[]).push(row);
        return row;
      });
      // Mirror inbound message into relational cn_messages so Operations Inbox sees it immediately.
      try {
        const relClient = await upsertClient(db, { name: client.name, email: client.email, phone: client.phone });
        await db
          .prepare(
            "INSERT OR IGNORE INTO cn_messages (id, client_id, direction, channel, sender_email, body, created_at) VALUES (?, ?, 'inbound', 'portal', ?, ?, ?)",
          )
          .bind(msgId, relClient.id, client.email, message, now)
          .run();
      } catch {
        // Non-fatal in legacy-only test fixtures
      }
      await notifyStaff(`Message from ${client.name}`, [
        `${client.name} (${client.email}) wrote in their client space:`,
        "",
        message,
      ]);
      return json(200, { ok: true, message: pick(created, ["id", "direction", "author", "body", "created_at"] as const) });
    }

    return json(404, { error: "Not found." });
  } catch (error) {
    if (error instanceof PortalError || error instanceof VaultError) return json(error.status, { error: error.message });
    if (error instanceof RateLimitError) return json(429, { error: error.message });
    console.error("[portal] client portal unavailable");
    return json(503, { error: "Your client space is temporarily unavailable. Please try again." });
  }
}
