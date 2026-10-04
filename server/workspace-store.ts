import {
  checksOf,
  journeyGuide,
  stepComplete,
  stepIndexOf,
} from "../src/lib/workspace";
import { CnOdooError, createCnSalesQuotation } from "./odoo-cn";
import { env } from "cloudflare:workers";
import { CN_USA_PO_TO, deliverUsaPoEmail } from "./hostinger-mail.mjs";

export type StaffActor = { name: string; email: string };

type WorkspaceState = {
  clients: Array<{ id: string; name: string; email: string; phone: string }>;
  journeys: Array<{
    id: string;
    client_id: string;
    title: string;
    status: string;
    checks: string[];
    note?: string;
    travel_date?: string;
    dealer_name?: string;
    serials?: string;
    created_at: string;
  }>;
  quoteRequests: unknown[];
  documents: Array<Record<string, unknown>>;
  receipts: unknown[];
  messages: unknown[];
  outbox: unknown[];
  updates: unknown[];
  paperwork: unknown[];
  audit: unknown[];
  terms?: string;
  automation?: Record<string, unknown>;
  quickbooks?: Record<string, unknown>;
};

type OutboxJob = {
  id?: string;
  type?: string;
  status?: string;
  error?: string;
  note?: string;
  updated_at?: string;
  [key: string]: unknown;
};


type MailEnv = {
  HOSTINGER_AGENTIC_EMAIL_API_KEY?: string;
  HOSTINGER_MAILBOX_RESOURCE_ID?: string;
};

function envMail(): MailEnv {
  return env as Cloudflare.Env & MailEnv;
}

const defaultAutomation = () => ({
  autoOpenJourneyOnPayment: true,
  autoPaperworkOnPayment: true,
  autoPublishQuoteDocument: true,
  autoQueueQuickBooks: false,
  autoQueueOdoo: false,
  invoiceOnAccepted: true,
  invoiceSkipZero: true,
  invoiceTaxPercent: 0,
  invoiceDueDays: 0,
  invoiceQueueQuickBooks: false,
  invoiceQueueOdoo: false,
  invoiceQueueEmail: true,
  notifyUsaOnPaid: true,
  usaEmails: "",
  usaWhatsapp: "",
  usCatalogueKey: "",
});

const defaultQuickBooksSettings = () => ({
  environment: "production",
  company: "",
  realmId: "",
  currency: "ZAR",
  matchCustomersBy: "email",
  createCustomerIfMissing: true,
  syncEstimateOnQuoted: true,
  syncInvoiceOnAccepted: true,
  syncPaymentOnReceipt: false,
  incomeAccount: "",
  itemName: "Custom rifle build",
  taxCode: "",
});

function ensureSettings(state: WorkspaceState) {
  state.terms = typeof state.terms === "string" ? state.terms : "";
  state.automation = { ...defaultAutomation(), ...(state.automation || {}) };
  state.quickbooks = { ...defaultQuickBooksSettings(), ...(state.quickbooks || {}) };
  state.outbox = Array.isArray(state.outbox) ? state.outbox : [];
  return state;
}

const emptyState = (): WorkspaceState => ({
  clients: [],
  journeys: [],
  quoteRequests: [],
  documents: [],
  receipts: [],
  messages: [],
  outbox: [],
  updates: [],
  paperwork: [],
  audit: [],
  terms: "",
  automation: defaultAutomation(),
  quickbooks: defaultQuickBooksSettings(),
});

function text(value: unknown) {
  return String(value ?? "").trim();
}


function pushJourneyCheck(journey: WorkspaceState["journeys"][number], checkId: string) {
  if (!checkId || journey.checks.includes(checkId)) return;
  journey.checks.push(checkId);
  const index = stepIndexOf(journey.status);
  const current = journeyGuide[index];
  if (current && stepComplete(current, checksOf(journey)) && journeyGuide[index + 1]) {
    journey.status = journeyGuide[index + 1].status;
  }
}

function rememberUpdate(
  state: WorkspaceState,
  update: { journey_id: string; client_id: string; status: string; note: string },
  now: string,
) {
  if (!Array.isArray(state.updates)) state.updates = [];
  state.updates.unshift({
    id: crypto.randomUUID(),
    journey_id: update.journey_id,
    client_id: update.client_id,
    status: update.status,
    note: update.note,
    author: "Custom Nation staff",
    created_at: now,
  });
}

function enqueueOutbox(
  state: WorkspaceState,
  type: string,
  payload: Record<string, unknown>,
  now: string,
) {
  ensureSettings(state);
  (state.outbox as OutboxJob[]).unshift({
    id: crypto.randomUUID(),
    type,
    status: "queued",
    payload,
    error: "",
    created_at: now,
    updated_at: now,
  });
}


async function loadState(db: D1Database): Promise<WorkspaceState> {
  const row = await db
    .prepare("SELECT payload FROM cn_workspace_state WHERE id = 1")
    .first<{ payload: string }>();
  if (!row?.payload) return emptyState();
  try {
    return ensureSettings({ ...emptyState(), ...JSON.parse(row.payload) });
  } catch {
    return emptyState();
  }
}

async function saveState(db: D1Database, state: WorkspaceState) {
  const now = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO cn_workspace_state (id, payload, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .bind(JSON.stringify(state), now)
    .run();
}

export async function readStaffWorkspace(db: D1Database, user: StaffActor) {
  const state = ensureSettings(await loadState(db));
  // QBO removed from product surface — never report connected.
  return {
    ...state,
    user,
    terms: state.terms || "",
    automation: state.automation,
    quickbooks: {
      ...(state.quickbooks || {}),
      connected: false,
      realmId: "",
      expiresAt: "",
      expired: false,
      updatedAt: "",
      removed: true,
    },
  };
}


function quoteBuildJson(
  state: WorkspaceState,
  journey: WorkspaceState["journeys"][number],
  client: { email: string },
  quoteId: string,
): string | undefined {
  const quotes = state.quoteRequests as Array<Record<string, unknown>>;
  const stored = (row: Record<string, unknown> | undefined) => {
    const value = row?.build_json;
    return typeof value === "string" && value.trim() ? value : undefined;
  };
  if (quoteId) return stored(quotes.find((row) => String(row.id || "") === quoteId));
  const email = client.email.toLowerCase();
  const titled = quotes.find((row) => {
    const id = String(row.id || "");
    if (!id) return false;
    return (
      journey.title === `Build ${id.slice(0, 8).toUpperCase()}` &&
      String(row.email || "").toLowerCase() === email
    );
  });
  return stored(titled);
}

export async function mutateWorkspace(
  db: D1Database,
  _user: StaffActor,
  input: unknown,
) {
  const body = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const action = text(body.action);
  const state = await loadState(db);
  const now = new Date().toISOString();

  if (action === "create-client") {
    const name = text(body.name);
    const email = text(body.email);
    if (!name || !email) throw new Error("Name and email are required.");
    state.clients.push({
      id: crypto.randomUUID(),
      name,
      email,
      phone: text(body.phone),
    });
  } else if (action === "create-journey") {
    const clientId = text(body.clientId);
    const title = text(body.title);
    if (!clientId || !title) throw new Error("Client and title are required.");
    if (!state.clients.some((client) => client.id === clientId))
      throw new Error("Choose a saved client first.");
    state.journeys.unshift({
      id: crypto.randomUUID(),
      client_id: clientId,
      title,
      status: journeyGuide[0].status,
      checks: [],
      created_at: now,
    });
  } else if (action === "update-journey") {
    const journey = state.journeys.find((item) => item.id === text(body.id));
    if (!journey) throw new Error("Journey not found.");
    pushJourneyCheck(journey, text(body.checkId));
    if (body.note != null) journey.note = text(body.note);
    if (body.travelDate != null) journey.travel_date = text(body.travelDate);
    if (body.dealerName != null) journey.dealer_name = text(body.dealerName);
    if (body.serials != null) journey.serials = text(body.serials);
  } else if (action === "send-purchase-order") {
    // Enqueue Hostinger USA PO mail only. Other email.* stay blocked in process-outbox.
    const journey = state.journeys.find((item) => item.id === text(body.journeyId));
    if (!journey) throw new Error("Journey not found.");
    const client = state.clients.find((item) => item.id === journey.client_id);
    if (!client) throw new Error("Client not found.");
    const purchaseOrder = {
      id: crypto.randomUUID(),
      client_id: client.id,
      kind: "purchase-order",
      number: `PO-${journey.id.slice(0, 8).toUpperCase()}`,
      description: journey.title,
      amount_cents: 0,
      tax_cents: 0,
      status: "issued",
      due_date: "",
      bank_snapshot: "",
      created_at: now,
      issued_at: now,
    };
    state.documents.unshift(purchaseOrder);
    pushJourneyCheck(journey, "usa-order");
    rememberUpdate(
      state,
      {
        journey_id: journey.id,
        client_id: client.id,
        status: journey.status,
        note: "Purchase order queued for Hostinger mail to accounts@customnation.co.za.",
      },
      now,
    );
    const build = quoteBuildJson(state, journey, client, text(body.quoteId));
    enqueueOutbox(
      state,
      "email.usa-po",
      {
        to: CN_USA_PO_TO,
        purchaseOrder: purchaseOrder.number,
        journey: journey.title,
        client: client.name,
        email: client.email,
        phone: client.phone,
        ...(build ? { build } : {}),
      },
      now,
    );
  } else if (action === "record-usa-invoice") {
    const journey = state.journeys.find((item) => item.id === text(body.journeyId));
    if (!journey) throw new Error("Journey not found.");
    const serials = text(body.serials);
    if (!serials) throw new Error("Enter the serial numbers from the USA invoice.");
    journey.serials = serials;
    state.documents.unshift({
      id: crypto.randomUUID(),
      client_id: journey.client_id,
      kind: "usa-supplier-invoice",
      number: text(body.number) || `US-${Date.now()}`,
      description: `USA invoice · serials ${serials}`,
      amount_cents: Number(body.amountCents || 0),
      tax_cents: 0,
      status: "issued",
      due_date: "",
      bank_snapshot: "",
      serials,
      created_at: now,
      issued_at: now,
    });
    rememberUpdate(
      state,
      {
        journey_id: journey.id,
        client_id: journey.client_id,
        status: journey.status,
        note: `USA invoice captured. Serial numbers: ${serials}`,
      },
      now,
    );
  } else if (action === "create-document") {
    state.documents.unshift({
      id: crypto.randomUUID(),
      client_id: text(body.clientId),
      kind: text(body.kind) || "note",
      number: text(body.number),
      description: text(body.description),
      amount_cents: Number(body.amountCents || 0),
      tax_cents: Number(body.taxCents || 0),
      due_date: text(body.dueDate),
      created_at: now,
    });
  } else if (action === "save-terms") {
    ensureSettings(state);
    state.terms = String(body.terms ?? "");
  } else if (action === "save-automation") {
    ensureSettings(state);
    // Storage keys keep autoQueueQuickBooks / invoiceQueueQuickBooks for
    // compatibility; UI and workers treat them as Odoo Send / Odoo invoice flags.
    const autoQueueOdoo = !!(body.autoQueueOdoo ?? body.autoQueueQuickBooks);
    const invoiceQueueOdoo = !!(body.invoiceQueueOdoo ?? body.invoiceQueueQuickBooks);
    Object.assign(state.automation as Record<string, unknown>, {
      autoOpenJourneyOnPayment: body.autoOpenJourneyOnPayment !== false,
      autoPaperworkOnPayment: body.autoPaperworkOnPayment !== false,
      autoPublishQuoteDocument: body.autoPublishQuoteDocument !== false,
      autoQueueQuickBooks: autoQueueOdoo,
      autoQueueOdoo,
      invoiceOnAccepted: body.invoiceOnAccepted !== false,
      invoiceSkipZero: body.invoiceSkipZero !== false,
      invoiceTaxPercent: Math.max(0, Number(body.invoiceTaxPercent || 0)),
      invoiceDueDays: Math.max(0, Number(body.invoiceDueDays || 0)),
      invoiceQueueQuickBooks: invoiceQueueOdoo,
      invoiceQueueOdoo,
      invoiceQueueEmail: body.invoiceQueueEmail !== false,
      notifyUsaOnPaid: body.notifyUsaOnPaid !== false,
      usaEmails: text(body.usaEmails).slice(0, 500),
      usaWhatsapp: text(body.usaWhatsapp).slice(0, 40),
      usCatalogueKey: text(body.usCatalogueKey).slice(0, 120),
    });
  } else if (action === "save-quickbooks") {
    throw new Error("QuickBooks Online has been removed from Custom Nation.");
  } else if (action === "accept-quote") {
    // Client portal Accept is handled in custom-nation-access → handleQuoteApi
    // (action accept-quote) with phone_verified session + Books invoice after accept.
    // Staff Ops Accept uses /api/quote action accept / update-status→accepted.
    throw new Error("Accept quote requires a signed-in client session.");
  } else if (action === "process-outbox") {
    ensureSettings(state);
    for (const job of (state.outbox as OutboxJob[]).filter((j) => j.status === "queued")) {
      const kind = String(job.type || "");
      if (kind === "odoo.sale.quotation" || kind.startsWith("odoo.")) {
        const quoteId = String(job.quote_id || "");
        const quote = (state.quoteRequests as Array<Record<string, unknown>>).find(
          (row) => String(row.id) === quoteId,
        );
        const linkedOrder = Number(quote?.odoo_sale_order_id || quote?.books_sale_order_id || 0);
        if (!quote) {
          job.status = "blocked";
          job.error = "Quote not found for Odoo Send.";
        } else if (Number.isInteger(linkedOrder) && linkedOrder > 0) {
          quote.odoo_sale_order_id = linkedOrder;
          quote.books_sale_order_id = linkedOrder;
          job.status = "done";
          job.note = `Already sent — sale.order ${linkedOrder}`;
          job.error = undefined;
        } else {
          try {
            let lines: Array<{ name?: string; code?: string; qty?: number }> = [];
            try {
              const parsed = JSON.parse(String(quote.line_items_json || "[]"));
              if (Array.isArray(parsed)) lines = parsed;
            } catch {
              lines = [];
            }
            const odoo = await createCnSalesQuotation({
              name: String(quote.full_name || ""),
              email: String(quote.email || ""),
              phone: String(quote.phone || ""),
              lines,
              message: String(quote.message || ""),
              clientOrderRef: String(quote.id || ""),
              markSent: false,
            });
            quote.status = "quoted";
            quote.odoo_sale_order_id = odoo.saleOrderId;
            quote.books_sale_order_id = odoo.saleOrderId;
            quote.updated_at = now;
            job.status = "done";
            job.note = `sale.order ${odoo.saleOrderId} state=${odoo.state} company=${odoo.companyId}`;
            job.error = undefined;
          } catch (error) {
            job.status = "blocked";
            job.error =
              error instanceof CnOdooError
                ? error.message
                : error instanceof Error
                  ? error.message
                  : "Odoo Send failed.";
          }
        }
      } else if (kind.startsWith("quickbooks.") || kind === "quickbooks-estimate") {
        job.status = "blocked";
        job.error = "QuickBooks Online has been removed. Use Send to Odoo.";
      } else if (kind === "email.usa-po") {
        const payload =
          job.payload && typeof job.payload === "object"
            ? (job.payload as Record<string, unknown>)
            : (job as Record<string, unknown>);
        const mail = envMail();
        const sent = await deliverUsaPoEmail({
          apiKey: mail.HOSTINGER_AGENTIC_EMAIL_API_KEY,
          mailboxResourceId: mail.HOSTINGER_MAILBOX_RESOURCE_ID,
          payload,
        });
        if (sent.ok) {
          job.status = "done";
          job.note = sent.note;
          job.error = undefined;
        } else {
          job.status = "blocked";
          job.error = sent.error;
        }
      } else if (kind.startsWith("email.")) {
        job.status = "blocked";
        job.error = "Email delivery is not connected yet.";
      } else if (kind.startsWith("whatsapp.") || kind.startsWith("sms.")) {
        job.status = "blocked";
        job.error = "WhatsApp / SMS is not connected yet.";
      }
      job.updated_at = now;
    }
  } else {
    throw new Error("This workspace action is not available yet.");
  }

  await saveState(db, state);
  return { ok: true };
}