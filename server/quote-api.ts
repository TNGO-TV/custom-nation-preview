import catalogue from "../src/lib/catalogue-data.json";
import type { StaffActor } from "./workspace-store";
import { sendInvoiceToZohoCrm, sendQuoteToZohoCrm, upsertZohoContact } from "./zoho";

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
  zoho_quote_id?: string;
  zoho_invoice_id?: string;
  zoho_contact_id?: string;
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
    outbox: [] as unknown[],
    updates: [] as unknown[],
    paperwork: [] as unknown[],
    audit: [] as unknown[],
    automation: {} as Record<string, unknown>,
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
        const sent = await sendQuoteToZohoCrm(quote);
        quote.zoho_quote_id = sent.quoteId;
        quote.zoho_contact_id = sent.contactId;
        if (quote.status !== "accepted" && quote.status !== "closed") quote.status = "quoted";
      } catch (error) {
        return json(400, {
          error: error instanceof Error ? error.message : "Zoho quote failed.",
        });
      }
    } else if (action === "accept") {
      quote.status = "accepted";
      openJourney(state, quote, now);
      try {
        const sent = await sendInvoiceToZohoCrm(quote);
        quote.zoho_invoice_id = sent.invoiceId;
        quote.zoho_contact_id = sent.contactId;
      } catch (error) {
        return json(400, {
          error: error instanceof Error ? error.message : "Zoho invoice failed.",
          quote,
        });
      }
    } else {
      const nextStatus = String(body.status || quote.status);
      if (typeof body.totalCents === "number") quote.total_cents = body.totalCents;
      quote.status = nextStatus;
      if (nextStatus === "quoted" || nextStatus === "sent-qb") {
        try {
          const sent = await sendQuoteToZohoCrm(quote);
          quote.zoho_quote_id = sent.quoteId;
          quote.zoho_contact_id = sent.contactId;
        } catch (error) {
          return json(400, {
            error: error instanceof Error ? error.message : "Zoho quote failed.",
            quote,
          });
        }
      }
      if (nextStatus === "accepted") {
        openJourney(state, quote, now);
        try {
          const sent = await sendInvoiceToZohoCrm(quote);
          quote.zoho_invoice_id = sent.invoiceId;
          quote.zoho_contact_id = sent.contactId;
        } catch (error) {
          return json(400, {
            error: error instanceof Error ? error.message : "Zoho invoice failed.",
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
  try {
    const contact = await upsertZohoContact({
      name: quote.full_name,
      email: quote.email,
      phone: quote.phone,
    });
    if (contact.id) quote.zoho_contact_id = contact.id;
    await saveState(db, state);
  } catch {
    /* quote is saved even if CRM is down */
  }
  return json(200, { ok: true, id: quote.id });
}
