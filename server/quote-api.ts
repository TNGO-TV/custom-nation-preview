import catalogue from "../src/lib/catalogue-data.json" with { type: "json" };
import { brandSlugForTileCode, canonicalBrandTileLines, quoteLineCode } from "../src/lib/brand-tile-skus";
import { canonicalShelfQuoteLine, shelfSpecFamily } from "../src/lib/usa-live-prices";
import type { StaffActor } from "./workspace-store";
import { CnOdooError, createCnSalesQuotation, ensureCnInvoiceAfterAccept, scrubPublicPayload } from "./odoo-cn";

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
  books_sale_order_id?: number;
  /** Same Custom Nation sale.order as books_sale_order_id. Ops reads this field. */
  odoo_sale_order_id?: number;
  books_partner_id?: number;
  books_opportunity_id?: number;
  books_invoice_id?: number;
  books_invoice_state?: string;
  /** Rifle builder selection. Shopper create stores it and does not call Odoo. */
  build_json?: string;
};

type AcceptInvoiceOutcome =
  | { ok: true; unchanged?: boolean; invoiceSkipped?: boolean; invoiceSkipReason?: string; invoice?: Awaited<ReturnType<typeof ensureCnInvoiceAfterAccept>> }
  | { ok: false; status: number; error: string; code: string };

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

const scrubbed = (status: number, body: unknown) => json(status, scrubPublicPayload(body));

function readCookie(request: Request, name: string): string {
  const raw = request.headers.get("cookie") || "";
  const match = raw
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!match) return "";
  try {
    return decodeURIComponent(match.slice(name.length + 1));
  } catch {
    return match.slice(name.length + 1);
  }
}

type PortalClient = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city?: string;
  phone_verified?: boolean;
};

function publicClient(client: PortalClient) {
  return {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone || "",
    city: client.city || "",
    phone_verified: !!client.phone_verified,
  };
}

function sessionClient(state: Awaited<ReturnType<typeof loadState>>, request: Request): PortalClient | null {
  const token = readCookie(request, "cn_session");
  if (!token) return null;
  const sessions = Array.isArray((state as { sessions?: unknown }).sessions)
    ? ((state as { sessions: Array<{ token?: string; clientId?: string; expires_at?: string }> }).sessions)
    : [];
  const session = sessions.find((row) => row.token === token && Date.parse(String(row.expires_at || "")) > Date.now());
  if (!session?.clientId) return null;
  const clients = state.clients as Array<PortalClient>;
  return clients.find((client) => client.id === session.clientId) || null;
}


function quoteLines(quote: QuoteRow): Array<{ name?: string; code?: string; qty?: number }> {
  try {
    const parsed = JSON.parse(quote.line_items_json) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((line) => {
      if (!line || typeof line !== "object") return [];
      const row = line as { name?: unknown; code?: unknown; qty?: unknown };
      return [
        {
          name: typeof row.name === "string" ? row.name : undefined,
          code: quoteLineCode(row),
          qty: typeof row.qty === "number" ? row.qty : undefined,
        },
      ];
    });
  } catch {
    return [];
  }
}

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



function positiveId(value: unknown): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Either stored id is the link. Never treat a missing Ops field as "not sent". */
function linkedSaleOrderId(quote: QuoteRow): number | null {
  return positiveId(quote.odoo_sale_order_id) ?? positiveId(quote.books_sale_order_id);
}

function rememberSaleOrder(quote: QuoteRow, saleOrderId: number) {
  quote.odoo_sale_order_id = saleOrderId;
  quote.books_sale_order_id = saleOrderId;
}

function quoteAutomation(state: Awaited<ReturnType<typeof loadState>>) {
  const raw = (state as { automation?: Record<string, unknown> }).automation || {};
  return {
    invoiceOnAccepted: raw.invoiceOnAccepted !== false,
    invoiceSkipZero: raw.invoiceSkipZero !== false,
  };
}

function openJourneyOnAccept(
  state: Awaited<ReturnType<typeof loadState>>,
  quote: QuoteRow,
  now: string,
) {
  const client = ensureClient(state, quote);
  if (
    client &&
    !state.journeys.some(
      (journey: JourneyRow) => journey.client_id === client.id && journey.title.includes(quote.id.slice(0, 8)),
    )
  ) {
    state.journeys.unshift({
      id: crypto.randomUUID(),
      client_id: client.id,
      title: `Build ${quote.id.slice(0, 8).toUpperCase()}`,
      status: "Booking Confirmed",
      checks: [],
      created_at: now,
    });
  }
}

/**
 * Explicit accept signal only. Invoices Books (company 2) when SO+partner exist
 * and automation allows; never invents a sale order; never emails / markSent.
 */
async function acceptQuoteWithBooksInvoice(
  state: Awaited<ReturnType<typeof loadState>>,
  quote: QuoteRow,
  now: string,
): Promise<AcceptInvoiceOutcome> {
  const auto = quoteAutomation(state);
  const needsInvoice = auto.invoiceOnAccepted && !(auto.invoiceSkipZero && !(quote.total_cents > 0));

  // Invoice mail is not sent from this path. process-outbox delivers email.usa-po only
  // and blocks every other email.* ("Email delivery is not connected yet.").
  // Do not enqueue a client invoice email here.

  const existingInvoiceId = positiveId(quote.books_invoice_id);
  if (existingInvoiceId) {
    // No-op. Do not call Books, do not create another order or invoice, do not overwrite the id,
    // and do not change quote status. Caller must not save.
    return {
      ok: true,
      unchanged: true,
      invoice: {
        saleOrderId: linkedSaleOrderId(quote) ?? 0,
        invoiceId: existingInvoiceId,
        invoiceIds: [existingInvoiceId],
        saleState: "",
        invoiceStates: [String(quote.books_invoice_state || "")],
        created: false,
        companyId: 2,
      },
    };
  }

  if (needsInvoice) {
    const saleOrderId = linkedSaleOrderId(quote) ?? 0;
    const partnerId = Number(quote.books_partner_id);
    if (
      !Number.isInteger(saleOrderId) ||
      saleOrderId <= 0 ||
      !Number.isInteger(partnerId) ||
      partnerId <= 0
    ) {
      return {
        ok: false,
        status: 400,
        error: "Send to Odoo first",
        code: "SEND_TO_ODOO_REQUIRED",
      };
    }

    // Explicit accept signal in-process (accepted:true equivalent) before Books invoice.
    // Persist only after invoice succeeds (caller saveState on ok).
    const previousStatus = quote.status;
    quote.status = "accepted";
    quote.updated_at = now;
    try {
      const invoice = await ensureCnInvoiceAfterAccept({ saleOrderId, partnerId });
      const states = invoice.invoiceStates || [];
      const stillDraft = !invoice.invoiceId || !states.length || states.some((state) => !state || state === "draft");
      if (stillDraft) {
        // Post failed or Books left the move draft. Do not keep accepted.
        quote.status = previousStatus;
        quote.updated_at = now;
        return {
          ok: false,
          status: 502,
          error: "Invoice stayed draft. The quote was not accepted.",
          code: "INVOICE_STILL_DRAFT",
        };
      }
      if (!positiveId(quote.books_invoice_id)) {
        quote.books_invoice_id = invoice.invoiceId;
        quote.books_invoice_state = states[0] || "";
      }
      openJourneyOnAccept(state, quote, now);
      return { ok: true, invoice };
    } catch (error) {
      quote.status = previousStatus;
      if (error instanceof CnOdooError) {
        return { ok: false, status: error.status, error: error.message, code: error.code };
      }
      console.error("[quote] accept invoice failed");
      return {
        ok: false,
        status: 503,
        error: "Could not create the invoice after accept.",
        code: "INVOICE_AFTER_ACCEPT_FAILED",
      };
    }
  }

  quote.status = "accepted";
  quote.updated_at = now;
  openJourneyOnAccept(state, quote, now);
  return {
    ok: true,
    invoiceSkipped: true,
    invoiceSkipReason: !auto.invoiceOnAccepted ? "automation-off" : "zero",
  };
}


const RIFLE_LINE_KEYS = ["stepKey", "name", "id", "qty", "code", "default_code", "sku"] as const;

/** Keep codes already on the line. Never invent a SKU. */
function linesKeepingCodes(lines: unknown): unknown[] {
  if (!Array.isArray(lines)) return [];
  return lines.map((line) => {
    if (!line || typeof line !== "object" || Array.isArray(line)) return line;
    const row = line as Record<string, unknown>;
    const kept: Record<string, unknown> = {};
    for (const key of RIFLE_LINE_KEYS) {
      const value = row[key];
      if (value !== undefined && value !== null && value !== "") kept[key] = value;
    }
    return Object.keys(kept).length ? kept : row;
  });
}

function buildJson(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  return JSON.stringify(value);
}

export async function handleQuoteApi(db: D1Database, request: Request, staff: StaffActor | null) {
  if (request.method === "GET") {
    const state = await loadState(db);
    const user = sessionClient(state, request);
    const terms = typeof (state as { terms?: unknown }).terms === "string" ? (state as { terms: string }).terms : "";
    return json(200, {
      terms,
      user: user && user.phone_verified ? publicClient(user) : null,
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

  // Portal accept-quote: signed-in client only (fail closed for guests).
  if (action === "accept-quote") {
    const portal = sessionClient(state, request);
    if (!portal || !portal.phone_verified) {
      return json(401, {
        error: "Register and sign in before accepting a quote.",
        code: "CLIENT_SIGNIN_REQUIRED",
      });
    }
    const quote = state.quoteRequests.find(
      (row: QuoteRow) => row.id === String(body.quoteId || body.id || ""),
    );
    if (!quote) return json(404, { error: "Quote not found." });
    if (quote.email.toLowerCase() !== portal.email.toLowerCase()) {
      return json(401, {
        error: "Sign in with your verified account to accept this quote.",
        code: "CLIENT_SIGNIN_REQUIRED",
      });
    }
    if (quote.status !== "quoted" && quote.status !== "accepted") {
      return json(400, { error: "There is no quote waiting for your acceptance." });
    }
    const outcome = await acceptQuoteWithBooksInvoice(state, quote, now);
    if (!outcome.ok) {
      return scrubbed(outcome.status, { error: outcome.error, code: outcome.code });
    }
    if (!outcome.unchanged) await saveState(db, state);
    return scrubbed(200, {
      ok: true,
      alreadyInvoiced: outcome.unchanged === true,
      quote,
      accepted: outcome.unchanged ? quote.status === "accepted" : true,
      invoiceSkipped: outcome.invoiceSkipped ?? false,
      invoiceSkipReason: outcome.invoiceSkipReason,
      invoiceId: outcome.invoice?.invoiceId ?? quote.books_invoice_id ?? null,
    });
  }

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
      return json(410, { error: "QuickBooks Online has been removed from Custom Nation." });
    } else if (action === "send-to-odoo") {
      // Staff Send→Books only. Does not invoice and does not skip Ops review.
      if (body.markSent === true) {
        return json(400, {
          error: "Quotes stay on-site until the client is registered and signed in.",
          code: "MARK_SENT_LOCKED",
        });
      }
      const existingId = linkedSaleOrderId(quote);
      if (existingId) {
        rememberSaleOrder(quote, existingId);
        quote.updated_at = now;
        await saveState(db, state);
        return scrubbed(200, {
          ok: true,
          alreadySent: true,
          saleOrderId: existingId,
          partnerId: positiveId(quote.books_partner_id),
          odoo: { saleOrderId: existingId },
          companyId: 2,
        });
      }
      try {
        const result = await createCnSalesQuotation({
          name: quote.full_name,
          email: quote.email,
          phone: quote.phone,
          lines: quoteLines(quote),
          message: quote.message,
          clientOrderRef: quote.id,
        });
        rememberSaleOrder(quote, result.saleOrderId);
        quote.books_partner_id = result.partnerId;
        if (result.opportunityId) quote.books_opportunity_id = result.opportunityId;
        quote.updated_at = now;
        await saveState(db, state);
        return scrubbed(200, {
          ok: true,
          alreadySent: false,
          saleOrderId: result.saleOrderId,
          partnerId: result.partnerId,
          opportunityId: result.opportunityId ?? null,
          opportunityCreated: result.opportunityCreated ?? false,
          activityId: result.activityId ?? null,
          opportunityLinked: result.opportunityLinked ?? false,
          companyId: result.companyId,
          state: result.state,
          odoo: { saleOrderId: result.saleOrderId },
        });
      } catch (error) {
        if (error instanceof CnOdooError) {
          return scrubbed(error.status, { error: error.message, code: error.code });
        }
        console.error("[quote] send-to-odoo failed");
        return json(503, { error: "Could not create the Sales quotation. Please try again." });
      }
    } else if (action === "accept" || (action === "update-status" && String(body.status || "") === "accepted")) {
      // Staff Ops Accept. If an invoice id is already stored, this is a no-op (no Books call, no save).
      // A first accept answers accepted: true. A stored books_invoice_id does not call Books.
      if (!positiveId(quote.books_invoice_id) && typeof body.totalCents === "number") quote.total_cents = body.totalCents;
      const outcome = await acceptQuoteWithBooksInvoice(state, quote, now);
      if (!outcome.ok) {
        return scrubbed(outcome.status, { error: outcome.error, code: outcome.code });
      }
      if (!outcome.unchanged) await saveState(db, state);
      return scrubbed(200, {
        ok: true,
        alreadyInvoiced: outcome.unchanged === true,
        quote,
        accepted: outcome.unchanged ? quote.status === "accepted" : true,
        invoiceSkipped: outcome.invoiceSkipped ?? false,
        invoiceSkipReason: outcome.invoiceSkipReason,
        invoiceId: outcome.invoice?.invoiceId ?? quote.books_invoice_id ?? null,
      });
    } else {
      quote.status = String(body.status || quote.status);
      if (typeof body.totalCents === "number") quote.total_cents = body.totalCents;
    }
    quote.updated_at = now;
    await saveState(db, state);
    return json(200, { ok: true, quote });
  }

  if (body.markSent === true) {
    return json(400, {
      error: "Quotes stay on-site until the client is registered and signed in.",
      code: "MARK_SENT_LOCKED",
    });
  }

  const portal = sessionClient(state, request);
  if (!portal || !portal.phone_verified) {
    return json(401, {
      error: "Register and sign in before requesting a quote.",
      code: "CLIENT_SIGNIN_REQUIRED",
    });
  }

  // Brand tiles store lines[].code for a later staff Send→Books.
  // Creating the on-site quote does not call createCnSalesQuotation.
  const brandTile = String(body.source || "") === "brand-tile";
  const tileLines = brandTile ? canonicalBrandTileLines(body.lines) : null;
  if (brandTile && !tileLines?.length) {
    return json(400, {
      error: "This product tile has no company-2 SKU.",
      code: "BRAND_TILE_SKU_REQUIRED",
    });
  }

  // Shelf cards quote one company-2 product. No checkout and no client price.
  const shelfQuote = String(body.source || "") === "shelf";
  const shelfLine = shelfQuote ? canonicalShelfQuoteLine(body.lines) : null;
  if (shelfQuote && !shelfLine) {
    return json(400, {
      error: "This product is not available to quote.",
      code: "SHELF_SKU_REQUIRED",
    });
  }

  const rifleLines = linesKeepingCodes(body.lines);
  const quote: QuoteRow = {
    id: crypto.randomUUID(),
    full_name: (portal.name || String(body.fullName || "").trim()) || "Build request",
    email: (portal.email || String(body.email || "").trim()),
    phone: (portal.phone || String(body.phone || "").trim()),
    status: "new",
    total_cents: 0,
    line_items_json: JSON.stringify(shelfLine ? [shelfLine] : (tileLines ?? rifleLines)),
    build_json: buildJson(body.build),
    message: String(body.message || ""),
    spec_family: shelfLine
      ? shelfSpecFamily(body.specFamily)
      : tileLines?.[0]
        ? brandSlugForTileCode(tileLines[0].code) || ""
        : String(body.specFamily || ""),
    created_at: now,
    updated_at: now,
  };
  state.quoteRequests.unshift(quote);
  ensureClient(state, quote);
  await saveState(db, state);
  return json(200, { ok: true, id: quote.id });
}
