/** Local newsletter requests only. No delivery, retry or renewal authority. */
import { clientIp, hit, RateLimitError } from "./rate-limit";

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });

function readEmail(body: Record<string, unknown>) {
  return (typeof body.email === "string" ? body.email : "")
    .trim()
    .toLowerCase();
}

function readName(body: Record<string, unknown>) {
  return String(body.name || "").trim().slice(0, 80);
}

/** Same table as migrations/cms/0010_newsletter_signups.sql, created on first use if the migration has not run. */
export async function ensureNewsletterTable(db: D1Database) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS cn_newsletter_signups (email TEXT PRIMARY KEY, name TEXT NOT NULL DEFAULT '', source TEXT NOT NULL DEFAULT 'site', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, unsubscribed_at TEXT)",
    )
    .run();
}

/** A public request can create an identity, never overwrite one or withdraw a suppression.
 * The comparison also protects older mixed-case or space-padded rows. Keep the
 * predicate and insert in one SQLite statement so concurrent requests cannot race.
 */
export async function saveNewsletterSignup(db: D1Database, email: string, name: string, source = "site"): Promise<boolean> {
  await ensureNewsletterTable(db);
  const normalized = email.trim().toLowerCase();
  const now = new Date().toISOString();
  const result = await db.prepare(
    `INSERT INTO cn_newsletter_signups (email, name, source, created_at, updated_at)
     SELECT ?, ?, ?, ?, ?
     WHERE NOT EXISTS (
       SELECT 1 FROM cn_newsletter_signups
       WHERE lower(trim(email, char(9,10,11,12,13,32,160))) = ?
     )
     ON CONFLICT(email) DO NOTHING`,
  ).bind(normalized, name, source.slice(0, 40), now, now, normalized).run();
  return result.meta.changes === 1;
}

const MAX_NEWSLETTER_BYTES = 4096;
const NEWSLETTER_READ_MS = 10_000;

/** A Content-Length hint can reject early but never bypass the stream budget. */
async function readNewsletterInput(request: Request): Promise<string | Response> {
  const reader = request.body?.getReader();
  if (!reader) return "";
  const tooLarge = () => json(413, { error: "Enter a valid email address." });
  const cancel = () => { void reader.cancel().catch(() => {}); };
  let interrupted = false;
  const interrupt = () => {
    interrupted = true;
    cancel();
  };
  const deadline = setTimeout(interrupt, NEWSLETTER_READ_MS);
  try {
    if (Number(request.headers.get("content-length")) > MAX_NEWSLETTER_BYTES) {
      cancel();
      return tooLarge();
    }
    request.signal?.addEventListener("abort", interrupt, { once: true });
    if (request.signal?.aborted) interrupt();
    const bytes = new Uint8Array(MAX_NEWSLETTER_BYTES);
    let size = 0;
    while (!interrupted) {
      const { done, value } = await reader.read();
      if (interrupted) break;
      if (done) return new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size));
      if (value.byteLength > bytes.length - size) {
        cancel();
        return tooLarge();
      }
      bytes.set(value, size);
      size += value.byteLength;
    }
    return json(408, { error: "Request interrupted. Please try again." });
  } finally {
    clearTimeout(deadline);
    request.signal?.removeEventListener("abort", interrupt);
    reader.releaseLock();
  }
}

export async function handleNewsletterApi(
  request: Request,
  db?: D1Database,
  _env?: Record<string, unknown>,
  _options?: { fetcher?: typeof fetch; timeoutMs?: number },
): Promise<Response | null> {
  const path =
    decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") || "/";
  if (path !== "/api/newsletter") return null;
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  let body: Record<string, unknown>;
  try {
    const text = await readNewsletterInput(request);
    if (typeof text !== "string") return text;
    body = JSON.parse(text) as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return json(400, { error: "Enter a valid email address." });
  }
  if (String(body.website || "").trim()) return json(200, { ok: true });

  const email = readEmail(body);
  const name = readName(body);
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json(400, { error: "Enter a valid email address." });
  }

  if (!db) {
    return json(503, { error: "Newsletter signup is temporarily unavailable. Please try again later." });
  }
  try {
    await hit(db, `newsletter-ip:${clientIp(request)}`, 8, 3600);
  } catch (error) {
    if (error instanceof RateLimitError) return json(429, { error: "Too many sign-ups from this connection. Please try again later." });
    throw error;
  }

  try {
    await saveNewsletterSignup(db, email, name);
  } catch {
    console.error("[newsletter] save failed");
    return json(503, { error: "Newsletter signup is temporarily unavailable. Please try again later." });
  }
  // Acknowledgement is identical for new, repeated and suppressed identities.
  return json(200, { ok: true });
}
