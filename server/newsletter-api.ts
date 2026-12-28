/**
 * Public newsletter signup for Custom Nation. Saves the address in D1 (cn_newsletter_signups),
 * tells staff about new sign-ups by email, and forwards validated sign-ups fail-open to
 * Trigger CRM newsletter intake when configured.
 */
import { notifyStaff } from "./mailer";
import { clientIp, hit, RateLimitError } from "./rate-limit";
import { forwardNewsletterToTriggerCrm, resolveTriggerCrmIntakeConfig } from "./trigger-crm-intake";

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

type DeliveryOptions = { fetcher?: typeof fetch; timeoutMs?: number };
type Environment = Record<string, unknown>;

// Only new local requests acquire a handoff. Never backfill historic signups.
async function recordSignup(db: D1Database, email: string, name: string, source: string, env?: Environment) {
  await ensureNewsletterTable(db);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const config = resolveTriggerCrmIntakeConfig(env);
  const destination = config ? config.tankOrigin + "/" + config.formId : null;
  const results = await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cn_newsletter_handoff (
      id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL REFERENCES cn_newsletter_signups(email) ON DELETE CASCADE,
      notice TEXT NOT NULL, purpose TEXT NOT NULL, destination TEXT, state TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL, status INTEGER)`),
    db.prepare(`INSERT INTO cn_newsletter_signups (email, name, source, created_at, updated_at)
      SELECT ?, ?, ?, ?, ? WHERE NOT EXISTS (
        SELECT 1 FROM cn_newsletter_signups WHERE lower(trim(email)) = ?
      ) ON CONFLICT(email) DO NOTHING`).bind(email, name, source.slice(0, 40), now, now, email),
    db.prepare(`INSERT INTO cn_newsletter_handoff (id, email, notice, purpose, destination, state, updated_at)
      SELECT ?, ?, 'site-v1', 'newsletter', ?, ?, ? WHERE changes() = 1`)
      .bind(id, email, destination, config ? "pending" : "unconfigured", now),
  ]);
  return results[1].meta.changes === 1 ? id : null;
}

export async function saveNewsletterSignup(db: D1Database, email: string, name: string, source = "site") {
  return !!(await recordSignup(db, email.trim().toLowerCase(), name, source, {}));
}

// Claim one frozen request only. Unknown outcomes stay held for reconciliation.
// A receipt records transport acceptance only, never eligibility or confirmation.
async function deliver(db: D1Database, email: string, env?: Environment, options?: DeliveryOptions) {
  const config = resolveTriggerCrmIntakeConfig(env);
  if (!config) return;
  const request = await db.prepare(`UPDATE cn_newsletter_handoff
    SET state='inflight', attempts=attempts+1, updated_at=?
    WHERE email=? AND destination=? AND state IN ('pending','retryable') AND attempts < 2
      AND EXISTS (SELECT 1 FROM cn_newsletter_signups s WHERE s.email=cn_newsletter_handoff.email
        AND s.unsubscribed_at IS NULL AND s.created_at=s.updated_at)
      AND (SELECT count(*) FROM cn_newsletter_signups WHERE lower(trim(email))=?)=1
    RETURNING id`).bind(new Date().toISOString(), email, config.tankOrigin + "/" + config.formId, email)
    .first<{ id: string }>();
  if (!request) return;
  const row = await db.prepare("SELECT name FROM cn_newsletter_signups WHERE email=? AND unsubscribed_at IS NULL AND created_at=updated_at")
    .bind(email).first<{ name: string }>();
  if (!row) return;
  const outcome = await forwardNewsletterToTriggerCrm(
    { email, name: row.name, ref: "custom-nation" },
    { ...options, env, requestId: request.id },
  );
  const state = outcome.forwarded === true ? "accepted"
    : outcome.status === 503 ? "retryable" : outcome.reason;
  await db.prepare(`UPDATE cn_newsletter_handoff SET state=CASE WHEN ?='retryable' AND attempts>=2
    THEN 'exhausted' ELSE ? END, status=?, updated_at=? WHERE id=? AND state='inflight'`)
    .bind(state, state, outcome.status ?? null, new Date().toISOString(), request.id).run();
}

export async function handleNewsletterApi(
  request: Request,
  db?: D1Database,
  env?: Record<string, unknown>,
  options?: { fetcher?: typeof fetch; timeoutMs?: number },
): Promise<Response | null> {
  const path =
    decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") || "/";
  if (path !== "/api/newsletter") return null;
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 4096) return json(413, { error: "Enter a valid email address." });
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

  let isNew = false;
  try {
    isNew = !!(await recordSignup(db, email, name, "site", env));
  } catch {
    console.error("[newsletter] save failed");
    return json(503, { error: "Newsletter signup is temporarily unavailable. Please try again later." });
  }
  if (isNew) {
    await notifyStaff("Newsletter request received", [
      "A new local newsletter request was recorded. Delivery and confirmation are separate.",
    ]).catch(() => null);
  }
  await deliver(db, email, env, options).catch(() => console.warn("[newsletter] handoff held"));
  return json(200, { ok: true, existing: !isNew });
}

// Internal only. The caller must independently verify a confirmation bound to
// this origin, purpose, address and exact withdrawal. Never accept a form body.
export async function applyVerifiedRenewal(db: D1Database, proof: { origin: string; purpose: string; email: string; withdrawal: string; confirmed: string; receipt: string }) {
  const { origin, purpose, email, withdrawal, confirmed, receipt } = proof;
  if (origin !== "custom-nation" || purpose !== "newsletter" || !email ||
      email !== email.trim().toLowerCase() || !/^[a-zA-Z0-9_-]{12,128}$/.test(receipt) ||
      !Number.isFinite(Date.parse(withdrawal)) || !Number.isFinite(Date.parse(confirmed)) ||
      new Date(withdrawal).toISOString() !== withdrawal || new Date(confirmed).toISOString() !== confirmed ||
      confirmed <= withdrawal || Date.parse(confirmed) > Date.now()) return false;

  const nonce = crypto.randomUUID();
  const results = await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS cn_newsletter_signups_renewals (
      receipt TEXT PRIMARY KEY, nonce TEXT UNIQUE NOT NULL, signup_row INTEGER NOT NULL,
      withdrawal TEXT NOT NULL, confirmed TEXT NOT NULL, origin TEXT NOT NULL, purpose TEXT NOT NULL,
      UNIQUE(signup_row, withdrawal))`),
    db.prepare(`INSERT INTO cn_newsletter_signups_renewals
      SELECT ?, ?, rowid, unsubscribed_at, ?, ?, ? FROM cn_newsletter_signups
      WHERE email = ? AND unsubscribed_at = ?
        AND (SELECT count(*) FROM cn_newsletter_signups WHERE lower(trim(email)) = ?) = 1
      ON CONFLICT DO NOTHING`).bind(receipt, nonce, confirmed, origin, purpose, email, withdrawal, email),
    db.prepare(`UPDATE cn_newsletter_signups SET unsubscribed_at = NULL, updated_at = ?
      WHERE email = ? AND unsubscribed_at = ? AND rowid IN
        (SELECT signup_row FROM cn_newsletter_signups_renewals WHERE nonce = ?)`).bind(confirmed, email, withdrawal, nonce),
  ]);
  return results[2].meta.changes === 1;
}
