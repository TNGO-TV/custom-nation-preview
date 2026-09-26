import catalogue from "../src/lib/catalogue-data.json";
import type { StaffActor } from "./workspace-store";
import { CnOdooError, createCnSalesQuotation } from "./odoo-cn";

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
  /** Persisted Odoo sale.order id (company 2). Replaces former QBO estimate id. */
  odoo_sale_order_id?: number | null;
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

  if (
    action === "update-status" ||
    action === "deny" ||
    action === "send-to-quickbooks" ||
    action === "send-to-odoo" ||
    action === "accept"
  ) {
    if (!staff) return json(401, { error: "Staff sign-in required." });
    const quote = state.quoteRequests.find((row: QuoteRow) => row.id === String(body.id || ""));
    if (!quote) return json(404, { error: "Quote not found." });
    if (action === "deny") quote.status = "closed";
    else if (action === "send-to-quickbooks") {
      return json(410, { error: "QuickBooks Online has been removed. Use send-to-odoo for Sales quotations." });
    } else if (action === "send-to-odoo") {
      let lines: Array<{ name?: string; code?: string; qty?: number }> = [];
      try {
        const parsed = JSON.parse(quote.line_items_json || "[]");
        if (Array.isArray(parsed)) lines = parsed;
      } catch {
        lines = [];
      }
      if (typeof body.totalCents === "number") quote.total_cents = body.totalCents;
      const force = Boolean(body.force);
      if (quote.odoo_sale_order_id && !force) {
        quote.status = "quoted";
        quote.updated_at = now;
        await saveState(db, state);
        return json(200, {
          ok: true,
          quote,
          alreadySent: true,
          odoo: {
            saleOrderId: quote.odoo_sale_order_id,
            state: "existing",
            companyId: 2,
            productMatched: true,
            partnerId: 0,
          },
        });
      }
      try {
        const odoo = await createCnSalesQuotation({
          name: quote.full_name,
          email: quote.email,
          phone: quote.phone,
          lines,
          message: quote.message,
          clientOrderRef: quote.id,
          markSent: Boolean(body.markSent),
        });
        quote.status = "quoted";
        quote.odoo_sale_order_id = odoo.saleOrderId;
        quote.updated_at = now;
        const outbox = (state.outbox as OutboxRow[]) || [];
        outbox.unshift({
          id: crypto.randomUUID(),
          type: "odoo.sale.quotation",
          quote_id: quote.id,
          status: "done",
          created_at: now,
          note: `sale.order ${odoo.saleOrderId} state=${odoo.state} company=${odoo.companyId} matched=${odoo.productMatched}`,
        });
        state.outbox = outbox;
        await saveState(db, state);
        return json(200, {
          ok: true,
          quote,
          odoo: {
            saleOrderId: odoo.saleOrderId,
            state: odoo.state,
            companyId: odoo.companyId,
            productMatched: odoo.productMatched,
            partnerId: odoo.partnerId,
          },
        });
      } catch (error) {
        if (error instanceof CnOdooError) {
          return json(error.status, { error: error.message, code: error.code });
        }
        console.error("[quote] Odoo Sales quotation failed");
        return json(503, { error: "Could not create the Odoo Sales quotation." });
      }
    } else if (action === "accept") {
      quote.status = "accepted";
      const client = ensureClient(state, quote);
      if (client && !state.journeys.some((journey: JourneyRow) => journey.client_id === client.id && journey.title.includes(quote.id.slice(0, 8)))) {
        state.journeys.unshift({
          id: crypto.randomUUID(),
          client_id: client.id,
          title: `Build ${quote.id.slice(0, 8).toUpperCase()}`,
          status: "Booking Confirmed",
          checks: [],
          created_at: now,
        });
      }
    } else {
      const nextStatus = String(body.status || quote.status);
      if (typeof body.totalCents === "number") quote.total_cents = body.totalCents;
      quote.status = nextStatus;
      // Former autoQueueQuickBooks intent: queue Send to Odoo when marked quoted.
      const automation = (state as { automation?: Record<string, unknown> }).automation || {};
      const autoQueueOdoo =
        automation.autoQueueOdoo === true || automation.autoQueueQuickBooks === true;
      if (nextStatus === "quoted" && autoQueueOdoo && !quote.odoo_sale_order_id) {
        const outbox = (state.outbox as OutboxRow[]) || [];
        const alreadyQueued = outbox.some(
          (job) =>
            job.quote_id === quote.id &&
            job.type === "odoo.sale.quotation" &&
            (job.status === "queued" || job.status === "done"),
        );
        if (!alreadyQueued) {
          outbox.unshift({
            id: crypto.randomUUID(),
            type: "odoo.sale.quotation",
            quote_id: quote.id,
            status: "queued",
            created_at: now,
            note: "Auto-queued Send to Odoo",
          });
          state.outbox = outbox;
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
