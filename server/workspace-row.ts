/**
 * The shared cn_workspace_state row (clients, quotes, journeys, documents, messages, outbox).
 *
 * Every writer goes through commitWorkspace(): it reads the row with its revision, applies a
 * mutator, and saves only if nobody else saved in between (compare-and-swap). On a clash it
 * re-reads and re-applies the mutator, so concurrent requests no longer lose each other's writes.
 *
 * Mutators must be deterministic and must not call other services or send mail: do slow side effects
 * first, then commit a mutator that records their result.
 *
 * Client sessions and sign-in codes live in their own tables (migrations/cms/0005) and are
 * stripped from this row on every save.
 */

export type WorkspacePayload = Record<string, unknown> & {
  clients: Array<Record<string, any>>;
  journeys: Array<Record<string, any>>;
  quoteRequests: Array<Record<string, any>>;
  documents: Array<Record<string, any>>;
  receipts: Array<Record<string, any>>;
  messages: Array<Record<string, any>>;
  outbox: Array<Record<string, any>>;
  updates: Array<Record<string, any>>;
  paperwork: Array<Record<string, any>>;
  audit: Array<Record<string, any>>;
};

const LIST_KEYS = [
  "clients",
  "journeys",
  "quoteRequests",
  "documents",
  "receipts",
  "messages",
  "outbox",
  "updates",
  "paperwork",
  "audit",
] as const;

/** Keys that must never be stored in, or served from, the shared row. */
const PRIVATE_KEYS = ["sessions", "otps"] as const;

const MAX_OUTBOX = 300;
const MAX_AUDIT = 500;
const MAX_PAYLOAD_BYTES = 1_500_000;

export class WorkspaceConflictError extends Error {
  constructor() {
    super("The workspace is busy. Please try again.");
    this.name = "WorkspaceConflictError";
  }
}

export function normaliseWorkspace(value: unknown): WorkspacePayload {
  const source = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const state = { ...source } as WorkspacePayload;
  for (const key of LIST_KEYS) {
    if (!Array.isArray(state[key])) (state as Record<string, unknown>)[key] = [];
  }
  for (const key of PRIVATE_KEYS) delete (state as Record<string, unknown>)[key];
  return state;
}

type Row = { payload: string; revision: number | null };

export async function readWorkspace(db: D1Database): Promise<{ state: WorkspacePayload; revision: number }> {
  const row = await db
    .prepare("SELECT payload, revision FROM cn_workspace_state WHERE id = 1")
    .first<Row>();
  if (!row?.payload) return { state: normaliseWorkspace({}), revision: -1 };
  let parsed: unknown = {};
  try {
    parsed = JSON.parse(row.payload);
  } catch {
    // A corrupt row must not be overwritten silently.
    throw new Error("Workspace data could not be read.");
  }
  return { state: normaliseWorkspace(parsed), revision: Number(row.revision || 0) };
}

/** Read-only view. */
export async function loadWorkspace(db: D1Database): Promise<WorkspacePayload> {
  return (await readWorkspace(db)).state;
}

function trimmed(state: WorkspacePayload): WorkspacePayload {
  const next = normaliseWorkspace(state);
  if (next.outbox.length > MAX_OUTBOX) next.outbox = next.outbox.slice(0, MAX_OUTBOX);
  if (next.audit.length > MAX_AUDIT) next.audit = next.audit.slice(0, MAX_AUDIT);
  return next;
}

async function saveIfUnchanged(db: D1Database, state: WorkspacePayload, revision: number): Promise<boolean> {
  const payload = JSON.stringify(trimmed(state));
  if (payload.length > MAX_PAYLOAD_BYTES) throw new Error("Workspace storage is full. Ask an admin to archive old records.");
  const now = new Date().toISOString();
  if (revision < 0) {
    const result = await db
      .prepare(
        "INSERT INTO cn_workspace_state (id, payload, updated_at, revision) VALUES (1, ?, ?, 1) ON CONFLICT(id) DO NOTHING",
      )
      .bind(payload, now)
      .run();
    return Number(result.meta?.changes || 0) === 1;
  }
  const result = await db
    .prepare("UPDATE cn_workspace_state SET payload = ?, updated_at = ?, revision = revision + 1 WHERE id = 1 AND revision = ?")
    .bind(payload, now, revision)
    .run();
  return Number(result.meta?.changes || 0) === 1;
}

/**
 * Apply `mutate` to the latest workspace and save it atomically.
 * Return `{ skipSave: true }` from inside the mutator via the second argument to leave the row untouched.
 */
export async function commitWorkspace<T>(
  db: D1Database,
  mutate: (state: WorkspacePayload, control: { skipSave: () => void }) => T | Promise<T>,
  attempts = 5,
): Promise<T> {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const { state, revision } = await readWorkspace(db);
    let skip = false;
    const result = await mutate(state, { skipSave: () => { skip = true; } });
    if (skip) return result;
    if (await saveIfUnchanged(db, state, revision)) return result;
    await new Promise((resolve) => setTimeout(resolve, 15 + Math.random() * 40 * (attempt + 1)));
  }
  throw new WorkspaceConflictError();
}
