import catalogue from "../src/lib/catalogue-data.json";
import type { StaffActor } from "./workspace-store";

type QuoteRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  status: string;
  total_cents: number;
  line_items_json: string;
  message: string;
  spec_family: string;
  created_at: string;
  updated_at: string;
};

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

async function loadQuotes(db: D1Database) {
  const row = await db.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").first<{ payload: string }>();
  const empty = {
    clients: [],
    journeys: [],
    quoteRequests: [] as QuoteRow[],
    documents: [],
    receipts: [],
    messages: [],
    outbox: [],
    updates: [],
    paperwork: [],
    audit: [],
  };
  if (!row?.payload) return empty;
  try {
    return { ...empty, ...JSON.parse(row.payload) };
  } catch {
    return empty;
  }
}

async function saveQuotes(db: D1Database, state: Record<string, unknown>) {
  await db
    .prepare(
      `INSERT INTO cn_workspace_state (id, payload, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .bind(JSON.stringify(state), new Date().toISOString())
    .run();
}

export async function handleQuoteApi(db: D1Database, request: Request, staff: StaffActor | null) {
  const url = new URL(request.url);
  if (request.method === "GET") {
    return json(200, {
      terms: "",
      configuratorGroups: (catalogue as { configuratorGroups?: unknown[] }).configuratorGroups ?? [],
      configuratorOptions: (catalogue as { configuratorOptions?: unknown[] }).configuratorOptions ?? [],
    });
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (String(body.website || "").trim()) return json(200, { ok: true, id: "ignored" });

  const state = await loadQuotes(db);
  const now = new Date().toISOString();

  if (body.action === "update-status") {
    if (!staff) return json(401, { error: "Staff sign-in required." });
    const quote = state.quoteRequests.find((row) => row.id === String(body.id || ""));
    if (!quote) return json(404, { error: "Quote not found." });
    quote.status = String(body.status || quote.status);
    if (typeof body.totalCents === "number") quote.total_cents = body.totalCents;
    quote.updated_at = now;
    await saveQuotes(db, state);
    return json(200, { ok: true, quote });
  }

  const id = crypto.randomUUID();
  state.quoteRequests.unshift({
    id,
    full_name: String(body.fullName || "").trim(),
    email: String(body.email || "").trim(),
    phone: String(body.phone || "").trim(),
    status: "new",
    total_cents: 0,
    line_items_json: JSON.stringify(body.lines || []),
    message: String(body.message || ""),
    spec_family: String(body.specFamily || ""),
    created_at: now,
    updated_at: now,
  });
  await saveQuotes(db, state);
  return json(200, { ok: true, id });
}
