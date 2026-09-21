import {
  checksOf,
  journeyGuide,
  stepComplete,
  stepIndexOf,
} from "../src/lib/workspace";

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

const defaultAutomation = () => ({
  autoOpenJourneyOnPayment: true,
  autoPaperworkOnPayment: true,
  autoPublishQuoteDocument: true,
  autoQueueQuickBooks: false,
  invoiceOnAccepted: true,
  invoiceSkipZero: true,
  invoiceTaxPercent: 0,
  invoiceDueDays: 0,
  invoiceQueueQuickBooks: false,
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
  const qbo = await db
    .prepare("SELECT realm_id, expires_at, updated_at FROM cn_qbo_tokens WHERE id = 1")
    .first<{ realm_id: string; expires_at: string; updated_at: string }>();
  const expiresAt = qbo?.expires_at || "";
  const expiresMs = expiresAt ? Date.parse(expiresAt) : NaN;
  const connected = Boolean(qbo?.realm_id);
  return {
    ...state,
    user,
    terms: state.terms || "",
    automation: state.automation,
    quickbooks: {
      ...(state.quickbooks || {}),
      connected,
      realmId: qbo?.realm_id || String((state.quickbooks || {}).realmId || ""),
      expiresAt,
      expired: connected && (!Number.isFinite(expiresMs) || expiresMs < Date.now()),
      updatedAt: qbo?.updated_at || "",
    },
  };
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
    const checkId = text(body.checkId);
    if (checkId && !journey.checks.includes(checkId)) {
      journey.checks.push(checkId);
      const index = stepIndexOf(journey.status);
      const current = journeyGuide[index];
      if (current && stepComplete(current, checksOf(journey)) && journeyGuide[index + 1]) {
        journey.status = journeyGuide[index + 1].status;
      }
    }
    if (body.note != null) journey.note = text(body.note);
    if (body.travelDate != null) journey.travel_date = text(body.travelDate);
    if (body.dealerName != null) journey.dealer_name = text(body.dealerName);
    if (body.serials != null) journey.serials = text(body.serials);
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
    Object.assign(state.automation as Record<string, unknown>, {
      autoOpenJourneyOnPayment: body.autoOpenJourneyOnPayment !== false,
      autoPaperworkOnPayment: body.autoPaperworkOnPayment !== false,
      autoPublishQuoteDocument: body.autoPublishQuoteDocument !== false,
      autoQueueQuickBooks: !!body.autoQueueQuickBooks,
      invoiceOnAccepted: body.invoiceOnAccepted !== false,
      invoiceSkipZero: body.invoiceSkipZero !== false,
      invoiceTaxPercent: Math.max(0, Number(body.invoiceTaxPercent || 0)),
      invoiceDueDays: Math.max(0, Number(body.invoiceDueDays || 0)),
      invoiceQueueQuickBooks: !!body.invoiceQueueQuickBooks,
      invoiceQueueEmail: body.invoiceQueueEmail !== false,
      notifyUsaOnPaid: body.notifyUsaOnPaid !== false,
      usaEmails: text(body.usaEmails).slice(0, 500),
      usaWhatsapp: text(body.usaWhatsapp).slice(0, 40),
      usCatalogueKey: text(body.usCatalogueKey).slice(0, 120),
    });
  } else if (action === "save-quickbooks") {
    ensureSettings(state);
    Object.assign(state.quickbooks as Record<string, unknown>, {
      environment: "production",
      company: text(body.company),
      realmId: text(body.realmId),
      matchCustomersBy: text(body.matchCustomersBy) || "email",
      createCustomerIfMissing: body.createCustomerIfMissing !== false,
      syncEstimateOnQuoted: body.syncEstimateOnQuoted !== false,
      syncInvoiceOnAccepted: body.syncInvoiceOnAccepted !== false,
      syncPaymentOnReceipt: !!body.syncPaymentOnReceipt,
      incomeAccount: text(body.incomeAccount),
      itemName: text(body.itemName) || "Custom rifle build",
      taxCode: text(body.taxCode),
    });
  } else if (action === "process-outbox") {
    ensureSettings(state);
    for (const job of (state.outbox as OutboxJob[]).filter((j) => j.status === "queued")) {
      const kind = String(job.type || "");
      if (kind.startsWith("quickbooks.")) {
        job.status = "blocked";
        job.error = "QuickBooks is not connected.";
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
