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
};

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
    return { ...emptyState(), ...JSON.parse(row.payload) };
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
  const state = await loadState(db);
  const qbo = await db
    .prepare("SELECT realm_id, expires_at, updated_at FROM cn_qbo_tokens WHERE id = 1")
    .first<{ realm_id: string; expires_at: string; updated_at: string }>();
  const expiresAt = qbo?.expires_at || "";
  const expiresMs = expiresAt ? Date.parse(expiresAt) : NaN;
  return {
    ...state,
    user,
    quickbooks: {
      connected: Boolean(qbo?.realm_id),
      expiresAt,
      expired: !Number.isFinite(expiresMs) || expiresMs < Date.now(),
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
  } else {
    throw new Error("This workspace action is not available yet.");
  }

  await saveState(db, state);
  return { ok: true };
}
