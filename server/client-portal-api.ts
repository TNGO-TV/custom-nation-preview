/**
 * Client portal API (/api/client/*). Every read and write is scoped on the server to the
 * signed-in, email-verified client from the cn_session cookie. Nothing here takes a client id,
 * email or document owner from the browser.
 */
import { sessionClient, publicClient, type ClientRecord } from "./client-session";
import { commitWorkspace, loadWorkspace, type WorkspacePayload } from "./workspace-row";
import { hit, RateLimitError } from "./rate-limit";
import { notifyStaff } from "./mailer";

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

type Row = Record<string, any>;

const QUOTE_FIELDS = ["id", "status", "total_cents", "line_items_json", "build_json", "message", "spec_family", "created_at", "updated_at"] as const;
const DOCUMENT_FIELDS = [
  "id",
  "kind",
  "number",
  "description",
  "amount_cents",
  "tax_cents",
  "status",
  "due_date",
  "serials",
  "quote_id",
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

export async function handleClientPortalApi(db: D1Database, request: Request, path: string): Promise<Response | null> {
  if (path !== "/api/client" && !path.startsWith("/api/client/")) return null;
  try {
    const state = await loadWorkspace(db);
    const client = await sessionClient(db, request, state);
    if (!client) return json(401, { error: "Please sign in to your client space.", code: "CLIENT_SIGNIN_REQUIRED" });

    if (path === "/api/client/portal") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      return json(200, clientView(state, client));
    }

    const documentMatch = path.match(/^\/api\/client\/documents\/([A-Za-z0-9-]{1,80})$/);
    if (documentMatch) {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const view = clientView(state, client);
      const document = view.documents.find((row) => row.id === documentMatch[1]);
      // Same answer for "missing" and "someone else's", so ids can't be probed.
      if (!document) return json(404, { error: "Document not found." });
      return json(200, {
        document,
        clientName: client.name,
        receipts: view.receipts.filter((row) => row.document_id === document.id),
      });
    }

    if (path === "/api/client/messages") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      const body = await readBody(request);
      const message = String(body.body || "").trim().slice(0, 3000);
      if (!message) return json(400, { error: "Write a message first." });
      await hit(db, `client-message:${client.id}`, 30, 3600, "You’ve sent a lot of messages. Please wait a little before sending more.");
      const created = await commitWorkspace(db, (fresh) => {
        const row = {
          id: crypto.randomUUID(),
          client_id: client.id,
          direction: "client",
          author: client.name,
          body: message,
          created_at: new Date().toISOString(),
        };
        (fresh.messages as Row[]).push(row);
        return row;
      });
      await notifyStaff(`Message from ${client.name}`, [
        `${client.name} (${client.email}) wrote in their client space:`,
        "",
        message,
      ]);
      return json(200, { ok: true, message: pick(created, ["id", "direction", "author", "body", "created_at"] as const) });
    }

    return json(404, { error: "Not found." });
  } catch (error) {
    if (error instanceof PortalError) return json(error.status, { error: error.message });
    if (error instanceof RateLimitError) return json(429, { error: error.message });
    console.error("[portal] client portal unavailable");
    return json(503, { error: "Your client space is temporarily unavailable. Please try again." });
  }
}
