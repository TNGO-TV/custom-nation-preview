import catalogue from "../src/lib/catalogue-data.json" with { type: "json" };
import { brandSlugForTileCode, canonicalBrandTileLines, quoteLineCode } from "../src/lib/brand-tile-skus";
import { canonicalShelfQuoteLine, shelfSpecFamily } from "../src/lib/usa-live-prices";
import type { StaffActor } from "./workspace-store";
import { CnOdooError, createCnSalesQuotation, ensureCnInvoiceAfterAccept, scrubPublicPayload } from "./odoo-cn";
import { canRequestQuotes, publicClient, sessionClient as signedInClient } from "./client-session";
import { commitWorkspace, loadWorkspace, type WorkspacePayload } from "./workspace-row";
import * as cloudflareWorkers from "cloudflare:workers";
import { notifyStaffMail, sendMail } from "./mailer";
import { clientQuoteReadyEmail, clientQuoteReceivedEmail, quoteReference, staffQuoteAcceptedEmail, staffQuoteEmail } from "../src/lib/quote-mail";
import { sendWhatsAppQuoteReady, whatsappQuoteConfigured } from "./whatsapp";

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

type ClientRow = { id: string; name: string; email: string; phone: string; whatsapp_verified?: boolean };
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

const scrubbed = (status: number, body: unknown) => json(status, scrubPublicPayload(body));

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

type State = Omit<WorkspacePayload, "quoteRequests" | "clients" | "journeys"> & {
  quoteRequests: QuoteRow[];
  clients: ClientRow[];
  journeys: JourneyRow[];
  terms?: string;
  automation?: Record<string, unknown>;
};
const asState = (state: WorkspacePayload) => state as unknown as State;

function ensureClient(state: State, quote: QuoteRow) {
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

function clientFirstName(name: string) {
  return String(name || "").trim().split(/\s+/)[0] || "there";
}

/** Fire-and-forget on Workers; await in tests so assertions see the Graph call. */
function afterResponse(task: Promise<unknown>) {
  const waitUntil = (cloudflareWorkers as { waitUntil?: (promise: Promise<unknown>) => void }).waitUntil;
  if (typeof waitUntil === "function") {
    waitUntil(task.catch(() => null));
    return;
  }
  return task.catch(() => null);
}

async function maybeSendQuoteReadyWhatsApp(db: D1Database, quote: QuoteRow) {
  let to = "";
  try {
    if (!whatsappQuoteConfigured()) return;
    const prior = await db
      .prepare("SELECT wa_quote_ready_sent_at FROM cn_wa_quote_ready_sent WHERE quote_id = ?")
      .bind(quote.id)
      .first<{ wa_quote_ready_sent_at: string | null }>();
    if (prior?.wa_quote_ready_sent_at) return;
    const email = String(quote.email || "").toLowerCase();
    const clients = (await loadWorkspace(db)).clients as ClientRow[];
    const client = clients.find((row) => String(row.email || "").toLowerCase() === email);
    if (!client?.whatsapp_verified) return;
    // Verification writes the confirmed number on the client; never fall back to quote.phone.
    to = String(client.phone || "").replace(/\D/g, "");
    if (!to) return;
    const result = await sendWhatsAppQuoteReady(to, clientFirstName(quote.full_name), quoteReference(quote.id));
    if (!result.ok) {
      console.error(`[quote] WhatsApp quote-ready not sent (${result.error}) …${to.slice(-4)}`);
      return;
    }
    await db
      .prepare(
        "INSERT INTO cn_wa_quote_ready_sent (quote_id, wa_quote_ready_sent_at) VALUES (?, ?) ON CONFLICT(quote_id) DO UPDATE SET wa_quote_ready_sent_at = excluded.wa_quote_ready_sent_at",
      )
      .bind(quote.id, new Date().toISOString())
      .run();
  } catch (error) {
    const errCode = error instanceof Error ? error.name || "Error" : "Error";
    console.error(`[quote] WhatsApp quote-ready failed (${errCode}) …${to.slice(-4) || "----"}`);
  }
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

function quoteAutomation(state: State) {
  const raw = (state as { automation?: Record<string, unknown> }).automation || {};
  return {
    invoiceOnAccepted: raw.invoiceOnAccepted !== false,
    invoiceSkipZero: raw.invoiceSkipZero !== false,
    autoPublishQuoteDocument: raw.autoPublishQuoteDocument !== false,
    autoQueueOdoo: raw.autoQueueOdoo === true || raw.autoQueueQuickBooks === true,
  };
}

/** Automation: when a quote is marked quoted, the client gets a quotation document in their portal. */
function publishQuotationDocument(state: State, quote: QuoteRow, now: string) {
  const client = ensureClient(state, quote);
  if (!client) return;
  const documents = state.documents as Array<Record<string, unknown>>;
  const existing = documents.find((doc) => doc.kind === "quotation" && doc.quote_id === quote.id);
  const reference = quote.id.slice(0, 8).toUpperCase();
  const summary = quoteLines(quote)
    .map((line) => line.name || line.code || "")
    .filter(Boolean)
    .slice(0, 6)
    .join(", ");
  if (existing) {
    existing.amount_cents = quote.total_cents;
    existing.updated_at = now;
    return;
  }
  documents.unshift({
    id: crypto.randomUUID(),
    client_id: client.id,
    quote_id: quote.id,
    kind: "quotation",
    number: `Q-${reference}`,
    description: summary || "Custom build quotation",
    amount_cents: quote.total_cents,
    tax_cents: 0,
    status: "issued",
    created_at: now,
    issued_at: now,
  });
}

function openJourneyOnAccept(
  state: State,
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
  state: State,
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
        quote.books_invoice_id = invoice.invoiceId ?? undefined;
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

/** Copy the quote fields a side effect changed onto the latest stored quote, then re-run the journey step. */
function applyQuoteResult(fresh: State, snapshot: QuoteRow, now: string, accepted: boolean) {
  const quote = fresh.quoteRequests.find((row) => row.id === snapshot.id);
  if (!quote) return null;
  for (const key of [
    "status",
    "total_cents",
    "updated_at",
    "books_sale_order_id",
    "odoo_sale_order_id",
    "books_partner_id",
    "books_opportunity_id",
    "books_invoice_id",
    "books_invoice_state",
  ] as const) {
    if (snapshot[key] !== undefined) (quote as Record<string, unknown>)[key] = snapshot[key];
  }
  if (accepted) openJourneyOnAccept(fresh, quote, now);
  return quote;
}

const MAX_QUOTE_BODY = 65536;

async function readQuoteBody(request: Request): Promise<Record<string, unknown>> {
  const text = await request.text().catch(() => "");
  if (text.length > MAX_QUOTE_BODY) throw new QuoteInputError("That request is too large.");
  if (!text.trim()) return {};
  try {
    const value = JSON.parse(text) as unknown;
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    throw new QuoteInputError("We couldn\u2019t read that request.");
  }
}

class QuoteInputError extends Error {}

async function acceptAndCommit(db: D1Database, quoteId: string, now: string, totalCents?: number) {
  const state = asState(await loadWorkspace(db));
  const quote = state.quoteRequests.find((row) => row.id === quoteId);
  if (!quote) return { response: json(404, { error: "Quote not found." }) };
  if (typeof totalCents === "number" && !positiveId(quote.books_invoice_id)) quote.total_cents = Math.max(0, Math.round(totalCents));
  const outcome = await acceptQuoteWithBooksInvoice(state, quote, now);
  if (!outcome.ok) return { response: scrubbed(outcome.status, { error: outcome.error, code: outcome.code }) };
  let stored = quote;
  if (!outcome.unchanged) {
    stored = (await commitWorkspace(db, (fresh) => applyQuoteResult(asState(fresh), quote, now, quote.status === "accepted"))) || quote;
  }
  return {
    response: scrubbed(200, {
      ok: true,
      alreadyInvoiced: outcome.unchanged === true,
      quote: stored,
      accepted: outcome.unchanged ? stored.status === "accepted" : true,
      invoiceSkipped: outcome.invoiceSkipped ?? false,
      invoiceSkipReason: outcome.invoiceSkipReason,
      invoiceId: outcome.invoice?.invoiceId ?? stored.books_invoice_id ?? null,
    }),
    quote: stored,
  };
}

export async function handleQuoteApi(db: D1Database, request: Request, staff: StaffActor | null) {
  try {
    return await routeQuoteApi(db, request, staff);
  } catch (error) {
    if (error instanceof QuoteInputError) return json(400, { error: error.message });
    throw error;
  }
}

async function routeQuoteApi(db: D1Database, request: Request, staff: StaffActor | null) {
  if (request.method === "GET") {
    const state = asState(await loadWorkspace(db));
    const user = await signedInClient(db, request, state as unknown as WorkspacePayload);
    const terms = typeof state.terms === "string" ? state.terms : "";
    return json(200, {
      terms,
      user: user ? publicClient(user) : null,
      configuratorGroups: (catalogue as { configuratorGroups?: unknown[] }).configuratorGroups ?? [],
      configuratorOptions: (catalogue as { configuratorOptions?: unknown[] }).configuratorOptions ?? [],
    });
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  const body = await readQuoteBody(request);
  if (String(body.website || "").trim()) return json(200, { ok: true, id: "ignored" });

  const now = new Date().toISOString();
  const action = String(body.action || "");

  // Portal accept-quote: signed-in, email-verified client only (fail closed for guests).
  if (action === "accept-quote") {
    const portal = await signedInClient(db, request);
    if (!portal) {
      return json(401, {
        error: "Register and sign in before accepting a quote.",
        code: "CLIENT_SIGNIN_REQUIRED",
      });
    }
    const state = asState(await loadWorkspace(db));
    const quote = state.quoteRequests.find((row) => row.id === String(body.quoteId || body.id || ""));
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
    const result = await acceptAndCommit(db, quote.id, now);
    if (result.quote && result.quote.status === "accepted") {
      await notifyStaffMail(staffQuoteAcceptedEmail({ ...quote, ...result.quote }));
    }
    return result.response;
  }

  if (
    action === "update-status" ||
    action === "deny" ||
    action === "send-to-quickbooks" ||
    action === "send-to-odoo" ||
    action === "accept"
  ) {
    if (!staff) return json(401, { error: "Staff sign-in required." });
    const quoteId = String(body.id || "");
    const state = asState(await loadWorkspace(db));
    const quote = state.quoteRequests.find((row) => row.id === quoteId);
    if (!quote) return json(404, { error: "Quote not found." });
    if (action === "send-to-quickbooks") {
      return json(410, { error: "QuickBooks Online has been removed from Custom Nation." });
    }
    if (action === "send-to-odoo") {
      // Staff Send→Odoo only. Does not invoice and does not skip Ops review.
      if (body.markSent === true) {
        return json(400, {
          error: "Quotes stay on-site until the client is registered and signed in.",
          code: "MARK_SENT_LOCKED",
        });
      }
      const amount = typeof body.totalCents === "number" && body.totalCents >= 0 ? Math.round(body.totalCents) : undefined;
      const existingId = linkedSaleOrderId(quote);
      if (existingId) {
        await commitWorkspace(db, (fresh) => {
          const row = asState(fresh).quoteRequests.find((item) => item.id === quoteId);
          if (!row) return;
          rememberSaleOrder(row, existingId);
          if (amount !== undefined) row.total_cents = amount;
          row.updated_at = now;
        });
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
          buildJson: quote.build_json,
        });
        await commitWorkspace(db, (fresh) => {
          const row = asState(fresh).quoteRequests.find((item) => item.id === quoteId);
          if (!row) return;
          rememberSaleOrder(row, result.saleOrderId);
          row.books_partner_id = result.partnerId;
          if (result.opportunityId) row.books_opportunity_id = result.opportunityId;
          if (amount !== undefined) row.total_cents = amount;
          row.updated_at = now;
        });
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
    }
    if (action === "accept" || (action === "update-status" && String(body.status || "") === "accepted")) {
      // Staff Ops Accept. If an invoice id is already stored, this is a no-op (no Odoo call, no save).
      const result = await acceptAndCommit(
        db,
        quoteId,
        now,
        typeof body.totalCents === "number" ? body.totalCents : undefined,
      );
      return result.response;
    }
    const allowed = new Set(["new", "reviewing", "quoted", "closed"]);
    const nextStatus = action === "deny" ? "closed" : String(body.status || quote.status);
    if (!allowed.has(nextStatus)) return json(400, { error: "Unknown quote status." });
    const previousStatus = quote.status;
    const updated = await commitWorkspace(db, (fresh) => {
      const row = asState(fresh).quoteRequests.find((item) => item.id === quoteId);
      if (!row) return null;
      row.status = nextStatus;
      if (typeof body.totalCents === "number" && body.totalCents >= 0) row.total_cents = Math.round(body.totalCents);
      row.updated_at = now;
      const state = asState(fresh);
      if (nextStatus === "quoted" && quoteAutomation(state).autoPublishQuoteDocument) publishQuotationDocument(state, row, now);
      return { ...row };
    });
    if (!updated) return json(404, { error: "Quote not found." });
    if (nextStatus === "quoted" && previousStatus !== "quoted" && updated.email) {
      // Automation: tell the client their quotation is waiting in their client space.
      try {
        const mail = clientQuoteReadyEmail(updated);
        await sendMail({ to: updated.email, subject: mail.subject, text: mail.text, html: mail.html });
      } catch {
        /* Best effort. */
      }
      // WhatsApp only via afterResponse — nothing WA-related on the request path.
      await afterResponse(maybeSendQuoteReadyWhatsApp(db, updated));
    }
    return json(200, { ok: true, quote: updated });
  }

  if (body.markSent === true) {
    return json(400, {
      error: "Quotes stay on-site until the client is registered and signed in.",
      code: "MARK_SENT_LOCKED",
    });
  }

  const portal = await signedInClient(db, request);
  if (!portal) {
    return json(401, {
      error: "Register and sign in before requesting a quote.",
      code: "CLIENT_SIGNIN_REQUIRED",
    });
  }
  if (!canRequestQuotes(portal)) {
    return json(403, {
      error: "Confirm your WhatsApp number in your client space before requesting a quote.",
      code: "WHATSAPP_REQUIRED",
    });
  }
  if (body.acceptTerms !== true) {
    return json(400, {
      error: "Accept the terms to request a quote.",
      code: "TERMS_REQUIRED",
    });
  }

  // Brand tiles store lines[].code for a later staff Send→Odoo.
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
  // Portal identity is the CRM contact. Optional city from the builder is kept in the staff message only.
  const cityNote = String(body.city || "").trim().slice(0, 120);
  const shopperMessage = String(body.message || "").trim();
  const message = [cityNote ? `City: ${cityNote}` : "", shopperMessage].filter(Boolean).join("\n").slice(0, 3000);
  const quote: QuoteRow = {
    id: crypto.randomUUID(),
    full_name: portal.name || "Build request",
    email: portal.email,
    phone: portal.phone || "",
    status: "new",
    total_cents: 0,
    line_items_json: JSON.stringify(shelfLine ? [shelfLine] : (tileLines ?? rifleLines)),
    build_json: buildJson(body.build),
    message,
    spec_family: shelfLine
      ? shelfSpecFamily(body.specFamily)
      : tileLines?.[0]
        ? brandSlugForTileCode(tileLines[0].code) || ""
        : String(body.specFamily || "").slice(0, 80),
    created_at: now,
    updated_at: now,
  };
  const autoOdoo = await commitWorkspace(db, (fresh) => {
    const state = asState(fresh);
    state.quoteRequests.unshift(quote);
    ensureClient(state, quote);
    return quoteAutomation(state).autoQueueOdoo;
  });
  let odooNote = "";
  if (autoOdoo) {
    // Automation: create the Odoo quotation (and CRM opportunity) straight away. Staff still review and price it.
    try {
      const result = await createCnSalesQuotation({
        name: quote.full_name,
        email: quote.email,
        phone: quote.phone,
        lines: quoteLines(quote),
        message: quote.message,
        clientOrderRef: quote.id,
        buildJson: quote.build_json,
      });
      await commitWorkspace(db, (fresh) => {
        const row = asState(fresh).quoteRequests.find((item) => item.id === quote.id);
        if (!row) return;
        rememberSaleOrder(row, result.saleOrderId);
        row.books_partner_id = result.partnerId;
        if (result.opportunityId) row.books_opportunity_id = result.opportunityId;
        row.updated_at = new Date().toISOString();
      });
      odooNote = `Odoo quotation #${result.saleOrderId} created automatically.`;
    } catch {
      odooNote = "Automatic Send to Odoo failed; use Send to Odoo in Operations.";
    }
  }
  await notifyStaffMail(staffQuoteEmail(quote, [odooNote]));
  try {
    const mail = clientQuoteReceivedEmail(quote);
    await sendMail({ to: portal.email, subject: mail.subject, text: mail.text, html: mail.html });
  } catch {
    /* Confirmation mail is best effort. */
  }
  return json(200, { ok: true, id: quote.id });
}

