/**
 * Public newsletter signup for Custom Nation. Saves the address in D1 (cn_newsletter_signups),
 * tells staff about new sign-ups by email, and forwards validated sign-ups fail-open to
 * Trigger CRM newsletter intake when configured.
 */
import { notifyStaff } from "./mailer";
import { clientIp, hit, RateLimitError } from "./rate-limit";
import { forwardNewsletterToTriggerCrm } from "./trigger-crm-intake";

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });

function readEmail(body: Record<string, unknown>) {
  return String(body.email || "")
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

/** Save or refresh one sign-up. Returns true when the address is new (or was unsubscribed). */
export async function saveNewsletterSignup(db: D1Database, email: string, name: string, source = "site"): Promise<boolean> {
  await ensureNewsletterTable(db);
  const now = new Date().toISOString();
  const prior = await db
    .prepare("SELECT email, unsubscribed_at FROM cn_newsletter_signups WHERE email = ?")
    .bind(email)
    .first<{ email: string; unsubscribed_at: string | null }>();
  if (prior) {
    await db
      .prepare(
        "UPDATE cn_newsletter_signups SET name = CASE WHEN ? <> '' THEN ? ELSE name END, unsubscribed_at = NULL, updated_at = ? WHERE email = ?",
      )
      .bind(name, name, now, email)
      .run();
    return Boolean(prior.unsubscribed_at);
  }
  await db
    .prepare("INSERT INTO cn_newsletter_signups (email, name, source, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
    .bind(email, name, source.slice(0, 40), now, now)
    .run();
  return true;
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
    isNew = await saveNewsletterSignup(db, email, name);
  } catch {
    console.error("[newsletter] save failed");
    return json(503, { error: "Newsletter signup is temporarily unavailable. Please try again later." });
  }
  if (isNew) {
    // Best effort: failed alerts or CRM forwarding never fail the sign-up.
    await Promise.allSettled([
      notifyStaff(`Newsletter sign-up: ${email}`, [
        `${name || email} joined the Custom Nation newsletter from the website.`,
        "",
        `Email: ${email}`,
        name ? `Name: ${name}` : "",
      ]).catch(() => null),
      forwardNewsletterToTriggerCrm(
        { email, name, ref: "custom-nation" },
        { env, fetcher: options?.fetcher, timeoutMs: options?.timeoutMs },
      ),
    ]);
  }
  return json(200, { ok: true, existing: !isNew });
}
