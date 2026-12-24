import catalogue from "../src/lib/catalogue-data.json" with { type: "json" };
import { brandSlugForTileCode, canonicalBrandTileLines, quoteLineCode } from "../src/lib/brand-tile-skus";
import { canonicalShelfQuoteLine, shelfSpecFamily } from "../src/lib/usa-live-prices";
import type { StaffActor } from "./workspace-store";
import { canRequestQuotes, publicClient, sessionClient as signedInClient } from "./client-session";
import { commitWorkspace, loadWorkspace, type WorkspacePayload } from "./workspace-row";
import * as cloudflareWorkers from "cloudflare:workers";
import { notifyStaffMail, sendMail } from "./mailer";
import { clientQuoteReadyEmail, clientQuoteReceivedEmail, quoteReference, quoteSlackLines, staffQuoteAcceptedEmail, staffQuoteEmail } from "../src/lib/quote-mail";
import { postQuotesSlack } from "./slack";
import { sendWhatsAppQuoteReady, whatsappQuoteConfigured } from "./whatsapp";
import { ORDER_TERMS_VERSION } from "../src/lib/order-terms";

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
  /** Legacy (pre-Nov 2026) invoice id from the old books system. Read only; never written now. */
  books_invoice_id?: number;
  books_invoice_state?: string;
  /** On-site invoice document raised when the client accepted. */
  invoice_document_id?: string;
  /** Rifle builder selection, stored with the request. */
  build_json?: string;
};

type AcceptOutcome = {
  unchanged?: boolean;
  invoiceSkipped?: boolean;
  invoiceSkipReason?: string;
  invoice?: Record<string, unknown> | null;
};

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

function quoteAutomation(state: State) {
  const raw = (state as { automation?: Record<string, unknown> }).automation || {};
  return {
    invoiceOnAccepted: raw.invoiceOnAccepted !== false,
    invoiceSkipZero: raw.invoiceSkipZero !== false,
    autoPublishQuoteDocument: raw.autoPublishQuoteDocument !== false,
    invoiceTaxPercent: Math.max(0, Number(raw.invoiceTaxPercent || 0)),
    invoiceDueDays: Math.max(0, Math.round(Number(raw.invoiceDueDays || 0))),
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

function quoteInvoice(state: State, quote: QuoteRow) {
  const documents = state.documents as Array<Record<string, unknown>>;
  return (
    documents.find((doc) => doc.kind === "invoice" && (doc.id === quote.invoice_document_id || doc.quote_id === quote.id)) || null
  );
}

/** On-site invoice in the client's portal. Amount is the accepted quote total; tax from the automation setting. */
function issueInvoiceDocument(state: State, quote: QuoteRow, now: string, auto: ReturnType<typeof quoteAutomation>) {
  const client = ensureClient(state, quote);
  if (!client) return null;
  const documents = state.documents as Array<Record<string, unknown>>;
  const reference = quote.id.slice(0, 8).toUpperCase();
  const summary = quoteLines(quote)
    .map((line) => line.name || line.code || "")
    .filter(Boolean)
    .slice(0, 6)
    .join(", ");
  const due = auto.invoiceDueDays ? new Date(Date.parse(now) + auto.invoiceDueDays * 86400000).toISOString().slice(0, 10) : "";
  const invoice: Record<string, unknown> = {
    id: crypto.randomUUID(),
    client_id: client.id,
    quote_id: quote.id,
    kind: "invoice",
    number: `INV-${reference}`,
    description: summary || "Custom build",
    amount_cents: quote.total_cents,
    tax_cents: Math.round((quote.total_cents * auto.invoiceTaxPercent) / 100),
    status: "issued",
    due_date: due,
    created_at: now,
    issued_at: now,
  };
  documents.unshift(invoice);
  quote.invoice_document_id = String(invoice.id);
  return invoice;
}

/**
 * Explicit accept signal only. Marks the quote accepted, opens the order journey and, when the
 * automation allows, raises one on-site invoice document. Never sends mail from inside the mutator.
 * A quote that is already accepted and invoiced is left as it is.
 */
function acceptQuote(state: State, quote: QuoteRow, now: string): AcceptOutcome {
  const existing = quoteInvoice(state, quote);
  if (quote.status === "accepted" && (existing || positiveId(quote.books_invoice_id))) {
    return { unchanged: true, invoice: existing };
  }
  const auto = quoteAutomation(state);
  quote.status = "accepted";
  quote.updated_at = now;
  openJourneyOnAccept(state, quote, now);
  if (!auto.invoiceOnAccepted) return { invoiceSkipped: true, invoiceSkipReason: "automation-off" };
  if (auto.invoiceSkipZero && !(quote.total_cents > 0)) return { invoiceSkipped: true, invoiceSkipReason: "zero" };
  if (existing || positiveId(quote.books_invoice_id)) return { invoice: existing };
  return { invoice: issueInvoiceDocument(state, quote, now, auto) };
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
  const result = await commitWorkspace(db, (fresh, control) => {
    const state = asState(fresh);
    const quote = state.quoteRequests.find((row) => row.id === quoteId);
    if (!quote) {
      control.skipSave();
      return null;
    }
    const invoiced = Boolean(quoteInvoice(state, quote) || positiveId(quote.books_invoice_id));
    if (typeof totalCents === "number" && !invoiced) quote.total_cents = Math.max(0, Math.round(totalCents));
    const outcome = acceptQuote(state, quote, now);
    if (outcome.unchanged) control.skipSave();
    return { outcome, quote: { ...quote } };
  });
  if (!result) return { response: json(404, { error: "Quote not found." }), quote: null, changed: false };
  const { outcome, quote } = result;
  return {
    response: json(200, {
      ok: true,
      alreadyInvoiced: outcome.unchanged === true,
      quote,
      accepted: quote.status === "accepted",
      invoiceSkipped: outcome.invoiceSkipped ?? false,
      invoiceSkipReason: outcome.invoiceSkipReason,
      invoiceId: (outcome.invoice?.id as string | undefined) ?? quote.invoice_document_id ?? null,
      invoiceNumber: (outcome.invoice?.number as string | undefined) ?? null,
    }),
    quote,
    changed: !outcome.unchanged,
  };
}

/** Staff email + Slack #cn-quotes when a client accepts in their portal. Best effort. */
async function announceAccepted(quote: QuoteRow) {
  await notifyStaffMail(staffQuoteAcceptedEmail(quote));
  await afterResponse(postQuotesSlack(`Quote ${quoteReference(quote.id)} accepted by ${quote.full_name || "the client"}`, quoteSlackLines(quote)));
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
    if (body.termsAccepted !== true) {
      return json(400, {
        error: "Please read and acknowledge the 5-point Order & Import Terms before accepting your quote.",
        code: "TERMS_REQUIRED",
      });
    }
    const termsVersion = String(body.termsVersion || ORDER_TERMS_VERSION).trim() || ORDER_TERMS_VERSION;
    const quoteId = String(body.quoteId || body.id || "").trim();
    if (!quoteId) return json(404, { error: "Quote not found." });

    const state = asState(await loadWorkspace(db));
    const quote = state.quoteRequests.find((row) => row.id === quoteId);

    // Also look up relational cn_orders (Operations → Orders priced quotes or Store orders).
    let relOrder: Record<string, unknown> | null = null;
    try {
      relOrder = await db
        .prepare("SELECT * FROM cn_orders WHERE (id = ? OR reference = ?) AND archived_at IS NULL LIMIT 1")
        .bind(quoteId, quoteId)
        .first<Record<string, unknown>>();
    } catch {
      relOrder = null;
    }

    if (!quote && !relOrder) return json(404, { error: "Quote not found." });

    const ownerEmail = String(quote?.email || relOrder?.client_email || "").toLowerCase();
    if (ownerEmail !== portal.email.toLowerCase()) {
      return json(401, {
        error: "Sign in with your verified account to accept this quote.",
        code: "CLIENT_SIGNIN_REQUIRED",
      });
    }

    const acceptable = [relOrder?.status, quote?.status].some((s) => s === "quoted" || s === "accepted");
    if (!acceptable) {
      return json(400, { error: "There is no quote waiting for your acceptance." });
    }

    // Sync relational cn_orders (create invoice & journey if not yet raised)
    let relInvoiceId: string | null = null;
    let relInvoiceNum: string | null = null;
    let relChanged = false;
    if (relOrder) {
      const orderId = String(relOrder.id);
      const totalCents = Math.max(0, Math.round(Number(relOrder.total_cents ?? quote?.total_cents ?? 0)));
      if (relOrder.status !== "accepted") {
        await db
          .prepare(
            "UPDATE cn_orders SET status = 'accepted', accepted_at = ?, terms_accepted_at = ?, terms_version = ?, updated_at = ? WHERE id = ?",
          )
          .bind(now, now, termsVersion, now, orderId)
          .run();
        relChanged = true;
      } else if (!relOrder.terms_accepted_at) {
        await db
          .prepare("UPDATE cn_orders SET terms_accepted_at = ?, terms_version = ?, updated_at = ? WHERE id = ?")
          .bind(now, termsVersion, now, orderId)
          .run();
      }

      const existingInv = await db
        .prepare("SELECT id, number FROM cn_documents WHERE order_id = ? AND kind = 'invoice' AND archived_at IS NULL LIMIT 1")
        .bind(orderId)
        .first<{ id: string; number: string }>();
      if (existingInv) {
        relInvoiceId = existingInv.id;
        relInvoiceNum = existingInv.number;
      } else if (totalCents > 0) {
        const invId = crypto.randomUUID();
        const invNum = `INV-${String(relOrder.reference || quoteReference(orderId))}`;
        await db
          .prepare(
            `INSERT INTO cn_documents (
               id, order_id, client_id, kind, number, title, description, amount_cents, tax_percent, tax_cents,
               status, client_visible, created_by, created_at, updated_at
             ) VALUES (?, ?, ?, 'invoice', ?, ?, ?, ?, 0, 0, 'issued', 1, ?, ?, ?)`,
          )
          .bind(invId, orderId, relOrder.client_id ?? null, invNum, `Invoice ${invNum}`, String(relOrder.title || ""), totalCents, portal.email, now, now)
          .run();
        relInvoiceId = invId;
        relInvoiceNum = invNum;
      }

      const existingJourney = await db
        .prepare("SELECT id FROM cn_order_journeys WHERE order_id = ? AND archived_at IS NULL LIMIT 1")
        .bind(orderId)
        .first<{ id: string }>();
      if (!existingJourney) {
        await db
          .prepare(
            `INSERT INTO cn_order_journeys (
               id, order_id, client_id, title, origin_region, current_step, created_at, updated_at
             ) VALUES (?, ?, ?, ?, 'usa', 'ordered', ?, ?)`,
          )
          .bind(crypto.randomUUID(), orderId, relOrder.client_id ?? null, String(relOrder.title || "Custom build"), now, now)
          .run();
      }
    }

    if (quote) {
      const totalOverride = relOrder && Number(relOrder.total_cents) > 0 ? Number(relOrder.total_cents) : undefined;
      const result = await acceptAndCommit(db, quote.id, now, totalOverride);
      if (result.quote && (result.changed || relChanged) && result.quote.status === "accepted") {
        await announceAccepted({ ...quote, ...result.quote });
      }
      return result.response;
    }

    // Relational-only order accepted
    if (relOrder && relChanged) {
      const syntheticQuote: QuoteRow = {
        id: String(relOrder.id),
        full_name: String(relOrder.client_name || portal.name || ""),
        email: ownerEmail,
        phone: String(relOrder.client_phone || portal.phone || ""),
        status: "accepted",
        total_cents: Number(relOrder.total_cents || 0),
        line_items_json: "[]",
        message: String(relOrder.notes || ""),
        spec_family: String(relOrder.title || ""),
        created_at: String(relOrder.created_at || now),
        updated_at: now,
      };
      await announceAccepted(syntheticQuote);
    }
    return json(200, {
      ok: true,
      alreadyInvoiced: !relChanged,
      accepted: true,
      invoiceSkipped: !relInvoiceId,
      invoiceId: relInvoiceId,
      invoiceNumber: relInvoiceNum,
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
    const quoteId = String(body.id || "");
    const state = asState(await loadWorkspace(db));
    const quote = state.quoteRequests.find((row) => row.id === quoteId);
    if (!quote) return json(404, { error: "Quote not found." });
    if (action === "send-to-quickbooks") {
      return json(410, { error: "QuickBooks Online has been removed from Custom Nation." });
    }
    if (action === "send-to-odoo") {
      return json(410, { error: "Odoo has been removed from Custom Nation. Price and accept quotes in Operations." });
    }
    if (action === "accept" || (action === "update-status" && String(body.status || "") === "accepted")) {
      // Staff Ops Accept. If the quote is already accepted and invoiced, this is a no-op (no save).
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

  // Brand tiles store lines[].code so staff can see exactly which product was asked for.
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
    full_name: portal.name || "Build request",
    email: portal.email,
    phone: portal.phone || "",
    status: "new",
    total_cents: 0,
    line_items_json: JSON.stringify(shelfLine ? [shelfLine] : (tileLines ?? rifleLines)),
    build_json: buildJson(body.build),
    message: String(body.message || "").slice(0, 3000),
    spec_family: shelfLine
      ? shelfSpecFamily(body.specFamily)
      : tileLines?.[0]
        ? brandSlugForTileCode(tileLines[0].code) || ""
        : String(body.specFamily || "").slice(0, 80),
    created_at: now,
    updated_at: now,
  };
  await commitWorkspace(db, (fresh) => {
    const state = asState(fresh);
    state.quoteRequests.unshift(quote);
    ensureClient(state, quote);
  });
  try {
    const { upsertClient } = await import("./operations-store");
    const relClient = await upsertClient(db, { name: quote.full_name, email: quote.email, phone: quote.phone });
    const src = String(body.source || "").includes("usa") ? "usa" : String(body.source || "").includes("hotspot") ? "hotspot" : brandTile ? "brand" : "quote";
    const lines = quoteLines(quote);
    // A store product's chosen options follow its name on the line; the list shows the name alone.
    const named = lines[0]?.name || "";
    const title = (quote.spec_family.startsWith("store:") ? named.split(" · ")[0] : named) || quote.spec_family || "Custom quote request";
    await db
      .prepare(
        `INSERT OR IGNORE INTO cn_orders (
           id, reference, source, client_id, client_name, client_email, client_phone,
           title, status, total_cents, currency, notes, payload_json, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'new', NULL, 'ZAR', ?, ?, ?, ?)`,
      )
      .bind(quote.id, quoteReference(quote.id), src, relClient.id, quote.full_name, quote.email.toLowerCase(), quote.phone, title.slice(0, 200), quote.message, JSON.stringify(quote), now, now)
      .run();
  } catch {
    /* Non-fatal if relational tables aren't initialized in minimal legacy test fixtures. */
  }
  await notifyStaffMail(staffQuoteEmail(quote));
  await afterResponse(postQuotesSlack(`New quote request ${quoteReference(quote.id)} from ${quote.full_name || "a client"}`, quoteSlackLines(quote)));
  try {
    const mail = clientQuoteReceivedEmail(quote);
    await sendMail({ to: portal.email, subject: mail.subject, text: mail.text, html: mail.html });
  } catch {
    /* Confirmation mail is best effort. */
  }
  return json(200, { ok: true, id: quote.id });
}

