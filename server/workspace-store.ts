import {
  checksOf,
  journeyGuide,
  stepComplete,
  stepIndexOf,
} from "../src/lib/workspace";
import { CnOdooError, createCnSalesQuotation } from "./odoo-cn";
import { env } from "cloudflare:workers";
import { whatsappQuoteConfigured } from "./whatsapp";
import { CN_USA_PO_TO, deliverUsaPoEmail } from "./hostinger-mail.mjs";
import { commitWorkspace, loadWorkspace, type WorkspacePayload } from "./workspace-row";
import { mailConfigured, sendMail } from "./mailer";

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


function asWorkspaceState(payload: WorkspacePayload): WorkspaceState {
  return ensureSettings({ ...emptyState(), ...(payload as unknown as WorkspaceState) });
}

async function loadState(db: D1Database): Promise<WorkspaceState> {
  return asWorkspaceState(await loadWorkspace(db));
}

export async function readStaffWorkspace(db: D1Database, user: StaffActor) {
  const state = ensureSettings(await loadState(db));
  // QBO removed from product surface — never report connected.
  const { sessions: _sessions, otps: _otps, ...safe } = state as WorkspaceState & { sessions?: unknown; otps?: unknown };
  return {
    ...safe,
    user,
    terms: state.terms || "",
    automation: state.automation,
    mailConfigured: mailConfigured(),
    whatsappQuoteConfigured: whatsappQuoteConfigured(),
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
  user: StaffActor,
  input: unknown,
) {
  const body = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const action = text(body.action);
  if (action === "process-outbox") return processOutbox(db);
  if (action === "save-quickbooks") throw new Error("QuickBooks Online has been removed from Custom Nation.");
  if (action === "accept-quote") {
    // Client portal Accept is handled in custom-nation-access → handleQuoteApi (signed-in client).
    // Staff Ops Accept uses /api/quote action accept / update-status→accepted.
    throw new Error("Accept quote requires a signed-in client session.");
  }
  const result = await commitWorkspace(db, (payload) => {
    const state = asWorkspaceState(payload);
    const now = new Date().toISOString();
    const outcome = applyStaffAction(state, action, body, now, user);
    Object.assign(payload, state);
    return outcome;
  });
  if (result?.notifyClient) {
    try {
      await sendMail(result.notifyClient);
    } catch {
      /* Client notification is best effort. */
    }
  }
  return { ok: true };
}

type StaffActionOutcome = { notifyClient?: { to: string; subject: string; text: string } } | void;

function applyStaffAction(
  state: WorkspaceState,
  action: string,
  body: Record<string, unknown>,
  now: string,
  user: StaffActor,
): StaffActionOutcome {
  if (action === "create-client") {
    const name = text(body.name);
    const email = text(body.email);
    if (!name || !email) throw new Error("Name and email are required.");
    if (state.clients.some((client) => client.email.toLowerCase() === email.toLowerCase()))
      throw new Error("A client with that email already exists.");
    state.clients.push({
      id: crypto.randomUUID(),
      name,
      email: email.toLowerCase(),
      phone: text(body.phone),
      created_at: now,
    } as WorkspaceState["clients"][number]);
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
    // "USA order completed" is ticked by process-outbox once the email has actually been sent.
    rememberUpdate(
      state,
      {
        journey_id: journey.id,
        client_id: client.id,
        status: journey.status,
        note: "Purchase order queued for email to accounts@customnation.co.za.",
      },
      now,
    );
    const build = quoteBuildJson(state, journey, client, text(body.quoteId));
    enqueueOutbox(
      state,
      "email.usa-po",
      {
        to: CN_USA_PO_TO,
        journeyId: journey.id,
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
    const clientId = text(body.clientId);
    if (!state.clients.some((client) => client.id === clientId)) throw new Error("Choose a saved client first.");
    if (!text(body.number)) throw new Error("Enter a document number.");
    state.documents.unshift({
      id: crypto.randomUUID(),
      client_id: clientId,
      kind: text(body.kind) || "note",
      status: text(body.status) || "issued",
      issued_at: now,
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
  } else if (action === "message") {
    // Staff reply in a client's conversation. The client sees it in their portal and gets an email.
    const clientId = text(body.clientId);
    const client = state.clients.find((item) => item.id === clientId);
    if (!client) throw new Error("Client not found.");
    const message = text(body.body).slice(0, 3000);
    if (!message) throw new Error("Write a message first.");
    state.messages.push({
      id: crypto.randomUUID(),
      client_id: client.id,
      direction: "staff",
      author: user.name || "Custom Nation",
      body: message,
      created_at: now,
    });
    return {
      notifyClient: {
        to: client.email,
        subject: "New message from Custom Nation",
        text: [
          `Hi ${client.name.split(" ")[0] || "there"},`,
          "",
          "The Custom Nation team sent you a message:",
          "",
          message,
          "",
          "Reply in your client space: https://customnation.co.za/account",
        ].join("\n"),
      },
    };
  } else if (action === "mark-paperwork") {
    // Staff record that a required document (ID, competency, DFO proof) was received by email or in person.
    const clientId = text(body.clientId);
    if (!state.clients.some((item) => item.id === clientId)) throw new Error("Client not found.");
    const kind = text(body.kind);
    const titles: Record<string, string> = {
      id: "Copy of ID",
      competency: "Competency certificate",
      "dfo-proof": "Proof of DFO submission",
    };
    if (!titles[kind]) throw new Error("Unknown document type.");
    const paperwork = state.paperwork as Array<Record<string, unknown>>;
    const existing = paperwork.find((item) => item.client_id === clientId && item.kind === kind);
    if (existing) {
      existing.status = "received";
      existing.updated_at = now;
    } else {
      paperwork.unshift({
        id: crypto.randomUUID(),
        client_id: clientId,
        kind,
        title: titles[kind],
        status: "received",
        note: text(body.note).slice(0, 300),
        recorded_by: user.email,
        created_at: now,
      });
    }
  } else {
    throw new Error("This workspace action is not available yet.");
  }
}

type JobResult = { id: string; status: "done" | "blocked"; note?: string; error?: string; quote?: Record<string, unknown> };

/** Run queued jobs. Slow work (Odoo, mail) happens first; results are committed afterwards. */
async function processOutbox(db: D1Database) {
  const snapshot = await loadState(db);
  const queued = (snapshot.outbox as OutboxJob[]).filter((job) => job.status === "queued");
  const results: JobResult[] = [];
  for (const job of queued) {
    const id = String(job.id || "");
    const kind = String(job.type || "");
    if (kind === "odoo.sale.quotation" || kind.startsWith("odoo.")) {
      const quoteId = String(job.quote_id || "");
      const quote = (snapshot.quoteRequests as Array<Record<string, unknown>>).find((row) => String(row.id) === quoteId);
      const linkedOrder = Number(quote?.odoo_sale_order_id || quote?.books_sale_order_id || 0);
      if (!quote) {
        results.push({ id, status: "blocked", error: "Quote not found for Odoo Send." });
      } else if (Number.isInteger(linkedOrder) && linkedOrder > 0) {
        results.push({ id, status: "done", note: `Already sent — sale.order ${linkedOrder}`, quote: { id: quoteId, odoo_sale_order_id: linkedOrder, books_sale_order_id: linkedOrder } });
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
          results.push({
            id,
            status: "done",
            note: `sale.order ${odoo.saleOrderId} state=${odoo.state} company=${odoo.companyId}`,
            quote: { id: quoteId, odoo_sale_order_id: odoo.saleOrderId, books_sale_order_id: odoo.saleOrderId, books_partner_id: odoo.partnerId },
          });
        } catch (error) {
          results.push({
            id,
            status: "blocked",
            error: error instanceof CnOdooError || error instanceof Error ? error.message : "Odoo Send failed.",
          });
        }
      }
    } else if (kind.startsWith("quickbooks.") || kind === "quickbooks-estimate") {
      results.push({ id, status: "blocked", error: "QuickBooks Online has been removed. Use Send to Odoo." });
    } else if (kind === "email.usa-po") {
      const payload =
        job.payload && typeof job.payload === "object" ? (job.payload as Record<string, unknown>) : (job as Record<string, unknown>);
      const mail = envMail();
      const sent = await deliverUsaPoEmail({
        apiKey: mail.HOSTINGER_AGENTIC_EMAIL_API_KEY,
        mailboxResourceId: mail.HOSTINGER_MAILBOX_RESOURCE_ID,
        payload,
      });
      results.push(sent.ok ? { id, status: "done", note: sent.note } : { id, status: "blocked", error: sent.error });
    } else if (kind.startsWith("email.")) {
      results.push({ id, status: "blocked", error: "This email type is not connected yet." });
    } else if (kind.startsWith("whatsapp.") || kind.startsWith("sms.")) {
      results.push({ id, status: "blocked", error: "WhatsApp / SMS is not connected yet." });
    }
  }
  if (!results.length) return { ok: true, processed: 0 };
  await commitWorkspace(db, (payload) => {
    const state = asWorkspaceState(payload);
    const now = new Date().toISOString();
    for (const result of results) {
      const job = (state.outbox as OutboxJob[]).find((row) => String(row.id || "") === result.id);
      if (!job || job.status !== "queued") continue;
      job.status = result.status;
      job.note = result.note;
      job.error = result.error;
      job.updated_at = now;
      if (result.quote) {
        const quote = (state.quoteRequests as Array<Record<string, unknown>>).find((row) => String(row.id) === result.quote!.id);
        if (quote) {
          Object.assign(quote, { ...result.quote, id: quote.id });
          if (quote.status === "new") quote.status = "quoted";
          quote.updated_at = now;
        }
      }
      if (result.status === "done" && job.type === "email.usa-po") {
        const payload = (job.payload && typeof job.payload === "object" ? job.payload : {}) as Record<string, unknown>;
        const journey =
          state.journeys.find((item) => item.id === String(payload.journeyId || "")) ||
          state.journeys.find((item) => item.title === String(payload.journey || ""));
        if (journey) {
          pushJourneyCheck(journey, "usa-order");
          rememberUpdate(
            state,
            { journey_id: journey.id, client_id: journey.client_id, status: journey.status, note: "Purchase order emailed to the USA team." },
            now,
          );
        }
      }
    }
    Object.assign(payload, state);
  });
  return { ok: true, processed: results.length };
}
