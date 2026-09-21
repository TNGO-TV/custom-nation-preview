import catalogue from "../src/lib/catalogue-data.json";
import type { StaffActor } from "./workspace-store";
import { sendInvoiceToQuickBooks, sendQuoteToQuickBooks } from "./quickbooks";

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
  qbo_estimate_id?: string;
  qbo_invoice_id?: string;
  qbo_customer_id?: string;
};

type ClientRow = { id: string; name: string; email: string; phone: string };
type JourneyRow = {
  id: string;
  client_id: string;
  title: string;
  status: string;
  checks: string[];
  created_at: string;
};
type OutboxRow = {
  id: string;
  type: string;
  quote_id: string;
  status: string;
  created_at: string;
  note: string;
};

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

async function loadState(db: D1Database) {
  const row = await db.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").first<{ payload: string }>();
  const empty = {
    clients: [] as ClientRow[],
    journeys: [] as JourneyRow[],
    quoteRequests: [] as QuoteRow[],
    documents: [] as unknown[],
    receipts: [] as unknown[],
    messages: [] as unknown[],
    outbox: [] as OutboxRow[],
    updates: [] as unknown[],
    paperwork: [] as unknown[],
    audit: [] as unknown[],
    automation: {} as Record<string, unknown>,
    quickbooks: {} as Record<string, unknown>,
  };
  if (!row?.payload) return empty;
  try {
    return { ...empty, ...JSON.parse(row.payload) };
  } catch {
    return empty;
  }
}

async function saveState(db: D1Database, state: Record<string, unknown>) {
  await db
    .prepare(
      `INSERT INTO cn_workspace_state (id, payload, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .bind(JSON.stringify(state), new Date().toISOString())
    .run();
}

function ensureClient(state: Awaited<ReturnType<typeof loadState>>, quote: QuoteRow) {
  const email = quote.email.toLowerCase();
  if (!email) return null;
  const existing = state.clients.find((client: ClientRow) => client.email.toLowerCase() === email);
  if (existing) return existing;
  const client = {
    id: crypto.randomUUID(),
    name: quote.full_name || email,
    email: quote.email,
    phone: quote.phone,
  };
  state.clients.push(client);
  return client;
}

function openJourney(state: Awaited<ReturnType<typeof loadState>>, quote: QuoteRow, now: string) {
  const client = ensureClient(state, quote);
  if (!client) return;
  if (state.journeys.some((journey) => journey.client_id === client.id && journey.title.includes(quote.id.slice(0, 8)))) {
    return;
  }
  state.journeys.unshift({
    id: crypto.randomUUID(),
    client_id: client.id,
    title: `Build ${quote.id.slice(0, 8).toUpperCase()}`,
    status: "Booking Confirmed",
    checks: [],
    created_at: now,
  });
}

function recordOutbox(
  state: Awaited<ReturnType<typeof loadState>>,
  quote: QuoteRow,
  type: string,
  note: string,
  now: string,
) {
  state.outbox.unshift({
    id: crypto.randomUUID(),
    type,
    quote_id: quote.id,
    status: "sent",
    created_at: now,
    note,
  });
}

async function sendEstimate(db: D1Database, state: Awaited<ReturnType<typeof loadState>>, quote: QuoteRow, now: string) {
  const sent = await sendQuoteToQuickBooks(db, quote);
  if (sent.estimateId) quote.qbo_estimate_id = sent.estimateId;
  if (sent.customerId) quote.qbo_customer_id = sent.customerId;
  if (quote.status !== "accepted" && quote.status !== "quoted") {
    quote.status = "quoted";
  }
  recordOutbox(
    state,
    quote,
    "quickbooks-estimate",
    sent.reused ? `Estimate ${sent.estimateId} already sent` : `Estimate ${sent.estimateId || "created"}`,
    now,
  );
  return sent;
}

async function sendInvoice(db: D1Database, state: Awaited<ReturnType<typeof loadState>>, quote: QuoteRow, now: string) {
  const skipZero = state.automation?.invoiceSkipZero !== false;
  if (skipZero && !quote.total_cents) {
    return { skipped: true as const };
  }
  const sent = await sendInvoiceToQuickBooks(db, quote);
  if (sent.invoiceId) quote.qbo_invoice_id = sent.invoiceId;
  if (sent.customerId) quote.qbo_customer_id = sent.customerId;
  recordOutbox(
    state,
    quote,
    "quickbooks-invoice",
    sent.reused ? `Invoice ${sent.invoiceId} already sent` : `Invoice ${sent.invoiceId || "created"}`,
    now,
  );
  return sent;
}

export async function handleQuoteApi(db: D1Database, request: Request, staff: StaffActor | null) {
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

  const state = await loadState(db);
  const now = new Date().toISOString();
  const action = String(body.action || "");

  if (action === "update-status" || action === "deny" || action === "send-to-quickbooks" || action === "accept") {
    if (!staff) return json(401, { error: "Staff sign-in required." });
    const quote = state.quoteRequests.find((row: QuoteRow) => row.id === String(body.id || ""));
    if (!quote) return json(404, { error: "Quote not found." });
    if (action === "deny") quote.status = "closed";
    else if (action === "send-to-quickbooks") {
      try {
        await sendEstimate(db, state, quote, now);
      } catch (error) {
        return json(400, {
          error: error instanceof Error ? error.message : "QuickBooks send failed.",
        });
      }
    } else if (action === "accept") {
      quote.status = "accepted";
      openJourney(state, quote, now);
      try {
        await sendInvoice(db, state, quote, now);
      } catch (error) {
        quote.updated_at = now;
        await saveState(db, state);
        return json(400, {
          error: error instanceof Error ? error.message : "QuickBooks invoice failed.",
          quote,
        });
      }
    } else {
      const nextStatus = String(body.status || quote.status);
      if (typeof body.totalCents === "number") quote.total_cents = body.totalCents;
      quote.status = nextStatus === "sent-qb" ? "quoted" : nextStatus;
      if (nextStatus === "quoted" || nextStatus === "sent-qb") {
        try {
          await sendEstimate(db, state, quote, now);
        } catch (error) {
          quote.updated_at = now;
          await saveState(db, state);
          return json(400, {
            error: error instanceof Error ? error.message : "QuickBooks estimate failed.",
            quote,
          });
        }
      }
      if (nextStatus === "accepted") {
        openJourney(state, quote, now);
        try {
          await sendInvoice(db, state, quote, now);
        } catch (error) {
          quote.updated_at = now;
          await saveState(db, state);
          return json(400, {
            error: error instanceof Error ? error.message : "QuickBooks invoice failed.",
            quote,
          });
        }
      }
    }
    quote.updated_at = now;
    await saveState(db, state);
    return json(200, { ok: true, quote });
  }

  const quote: QuoteRow = {
    id: crypto.randomUUID(),
    full_name: String(body.fullName || "").trim() || "Build request",
    email: String(body.email || "").trim(),
    phone: String(body.phone || "").trim(),
    status: "new",
    total_cents: 0,
    line_items_json: JSON.stringify(body.lines || []),
    message: String(body.message || ""),
    spec_family: String(body.specFamily || ""),
    created_at: now,
    updated_at: now,
  };
  state.quoteRequests.unshift(quote);
  ensureClient(state, quote);
  await saveState(db, state);
  return json(200, { ok: true, id: quote.id });
}
