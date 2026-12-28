/**
 * Client registration and sign-in for the Worker.
 *
 * Passwordless by email: a 6-digit code is emailed (Hostinger mail) and never returned in a
 * response. Registration details are held with the code and only applied to a client record
 * once the owner of that email address enters the code, so nobody can claim or overwrite
 * someone else's record. Sessions and codes live in their own D1 tables (0005_client_auth).
 */
import { readBoundedText } from "./bounded-text";
import { escapeHtml, mailConfigured, notifyStaff, sendMail, signupNotifyAddresses } from "./mailer";
import { clientIp, hit, hmacHex, RateLimitError } from "./rate-limit";
import {
  CLIENT_SESSION_DAYS,
  createSession,
  endSession,
  publicClient,
  sessionClient,
  sessionCookie,
  type ClientRecord,
} from "./client-session";
import { commitWorkspace, loadWorkspace } from "./workspace-row";
import { upsertClient } from "./operations-store";
import { sendWhatsAppCode, whatsappConfigured } from "./whatsapp";
import { turnstilePasses, turnstileSiteKey } from "./turnstile";

const MAX_AUTH_BODY = 16384;
const CODE_MINUTES = 15;
const MAX_ATTEMPTS = 5;

class AuthError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

function json(status: number, body: unknown, cookies: string[] = []): Response {
  const headers = new Headers({
    "cache-control": "private, no-store",
    "x-content-type-options": "nosniff",
  });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return Response.json(body, { status, headers });
}

function requestPath(request: Request): string {
  try {
    return decodeURIComponent(new URL(request.url).pathname).replace(/\/+$/, "") || "/";
  } catch {
    throw new AuthError("Invalid request path.", 400);
  }
}

export function saPhone(raw: unknown): string {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = `27${digits.slice(1)}`;
  if (digits.startsWith("27") && digits.length === 11) return digits;
  return "";
}

function cleanEmail(raw: unknown): string {
  const email = String(raw || "").trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) throw new AuthError("Enter a real email address.");
  return email;
}

function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!domain) return email;
  const shown = user.length <= 2 ? user[0] : `${user.slice(0, 2)}`;
  return `${shown}${"•".repeat(Math.max(2, Math.min(6, user.length - shown.length)))}@${domain}`;
}

function oneTimeCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(100000 + (bytes[0] % 900000));
}

function hashEquals(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return mismatch === 0;
}

const codeHash = (email: string, code: string) => hmacHex(`client-code:${email}:${code}`);

async function readJson(request: Request): Promise<Record<string, unknown>> {
  let text: string | 408 | 413;
  try {
    text = await readBoundedText(request, MAX_AUTH_BODY);
  } catch {
    throw new AuthError("We couldn’t read that request.");
  }
  if (text === 413) throw new AuthError("Request is too large.", 413);
  if (text === 408) throw new AuthError("Request interrupted. Please try again.", 408);
  if (!text.trim()) return {};
  try {
    const value = JSON.parse(text) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value as Record<string, unknown>;
  } catch {
    throw new AuthError("We couldn’t read that request.");
  }
}

type Pending = { name: string; phone: string; city: string };

/** Store a fresh code for `email` and email it. Never returns the code. */
async function issueCode(db: D1Database, request: Request, email: string, clientId: string, pending: Pending | null) {
  if (!mailConfigured()) {
    throw new AuthError("We can’t send sign-in codes right now. Please contact the team on +27 68 637 3249.", 503);
  }
  // Per connection: generous, because a shop, office or mobile network can share one address.
  await hit(db, `code-ip:${clientIp(request)}`, 30, 3600, "Too many code requests from this connection. Please try again in an hour, or call the team on +27 68 637 3249.");
  await hit(db, `code-email:${email}`, 5, 3600, "Too many codes requested for this email. Please try again in an hour.");
  const recent = await db
    .prepare("SELECT created_at FROM cn_client_codes WHERE email = ?")
    .bind(email)
    .first<{ created_at: string }>();
  if (recent && Date.parse(recent.created_at) > Date.now() - 60_000) {
    throw new AuthError("A code was sent less than a minute ago. Check your inbox (and spam), or wait a minute to request another.", 429);
  }
  const code = oneTimeCode();
  const now = new Date();
  await db
    .prepare(
      `INSERT INTO cn_client_codes (email, client_id, code_hash, attempts, pending_json, created_at, expires_at)
       VALUES (?, ?, ?, 0, ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET client_id = excluded.client_id, code_hash = excluded.code_hash, attempts = 0,
         pending_json = excluded.pending_json, created_at = excluded.created_at, expires_at = excluded.expires_at`,
    )
    .bind(
      email,
      clientId,
      await codeHash(email, code),
      pending ? JSON.stringify(pending) : null,
      now.toISOString(),
      new Date(now.getTime() + CODE_MINUTES * 60 * 1000).toISOString(),
    )
    .run();
  const sent = await sendMail({
    to: email,
    subject: `Your Custom Nation code: ${code}`,
    text: [
      `Your Custom Nation sign-in code is ${code}.`,
      "",
      `It expires in ${CODE_MINUTES} minutes. If you didn’t ask for it, you can ignore this email.`,
      "",
      "Custom Nation · customnation.co.za",
    ].join("\n"),
    html: `<div style="font-family:Arial,sans-serif;color:#242722"><p>Your Custom Nation sign-in code is</p><p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:8px 0 16px">${escapeHtml(code)}</p><p>It expires in ${CODE_MINUTES} minutes. If you didn’t ask for it, you can ignore this email.</p><p style="color:#686b60">Custom Nation · customnation.co.za</p></div>`,
  });
  if (!sent.ok) {
    await db.prepare("DELETE FROM cn_client_codes WHERE email = ? AND created_at = ?").bind(email, now.toISOString()).run();
    throw new AuthError("We couldn’t send your code just now. Please try again in a few minutes.", 503);
  }
  return json(200, { ok: true, sentTo: maskEmail(email) });
}

async function requireHuman(request: Request, body: Record<string, unknown>) {
  if (!(await turnstilePasses(body.turnstile, clientIp(request)))) {
    throw new AuthError("Please complete the security check and try again.", 403);
  }
}

async function register(db: D1Database, request: Request, body: Record<string, unknown>) {
  await requireHuman(request, body);
  const name = String(body.fullName || body.name || "").trim().slice(0, 120);
  const email = cleanEmail(body.email);
  const phone = saPhone(body.phone);
  const city = String(body.city || "").trim().slice(0, 80);
  if (name.split(/\s+/).filter(Boolean).length < 2) throw new AuthError("Enter your full name.");
  if (!phone) throw new AuthError("Enter a South African mobile number.");
  if (city.length < 2) throw new AuthError("Enter your city.");
  if (body.consent !== true) throw new AuthError("Please accept the privacy notice so we can create your account.");
  // Read-only lookup: nothing is written to the client record until the code is entered.
  const state = await loadWorkspace(db);
  const clients = state.clients as ClientRecord[];
  const byEmail = clients.find((row) => String(row.email || "").toLowerCase() === email);
  if (byEmail?.email_verified) {
    // An existing account is never edited through registration (someone else could have typed this email).
    throw new AuthError("This email already has an account. Sign in instead.", 409);
  }
  const phoneOwner = clients.find((row) => row.phone === phone && String(row.email || "").toLowerCase() !== email);
  if (phoneOwner?.email_verified) {
    throw new AuthError("That mobile number belongs to another account. Sign in with that account’s email, or contact the team.");
  }
  return issueCode(db, request, email, byEmail?.id || "", { name, phone, city });
}

async function requestSignInCode(db: D1Database, request: Request, body: Record<string, unknown>) {
  await requireHuman(request, body);
  const email = cleanEmail(body.email);
  const state = await loadWorkspace(db);
  const client = (state.clients as ClientRecord[]).find((row) => String(row.email || "").toLowerCase() === email);
  if (!client) {
    await hit(db, `code-ip:${clientIp(request)}`, 30, 3600, "Too many code requests from this connection. Please try again in an hour, or call the team on +27 68 637 3249.");
    throw new AuthError("We couldn’t find an account with that email. Register below.", 404);
  }
  return issueCode(db, request, email, client.id, null);
}

type Challenge = { code_hash: string; attempts: number; pending_json: string | null; expires_at: string };

async function activeChallenge<T extends Challenge>(db: D1Database, key: string, row: T | null): Promise<T> {
  if (!row || !(Date.parse(row.expires_at) > Date.now())) {
    if (row) await db.prepare("DELETE FROM cn_client_codes WHERE email = ? AND code_hash = ? AND expires_at = ?")
      .bind(key, row.code_hash, row.expires_at).run();
    throw new AuthError("That code has expired. Request a new one.");
  }
  if (row.attempts >= MAX_ATTEMPTS) throw new AuthError("Too many attempts. Request a new code.");
  return row;
}

// Only the request that claims this exact, still-valid generation may change an account.
// On a subsequent outage the user must request a fresh code.
async function finishChallenge(db: D1Database, key: string, row: Challenge, valid: boolean) {
  const operation = valid ? "DELETE FROM cn_client_codes" : "UPDATE cn_client_codes SET attempts = attempts + 1";
  const result = await db.prepare(
    `${operation} WHERE email = ? AND code_hash = ? AND expires_at = ? AND expires_at > ? AND attempts < ?`,
  ).bind(key, row.code_hash, row.expires_at, new Date().toISOString(), MAX_ATTEMPTS).run();
  if (result.meta.changes !== 1) throw new AuthError("That code is no longer valid. Request a new one.");
  if (!valid) throw new AuthError("That code is not correct.");
}

async function verify(db: D1Database, request: Request, body: Record<string, unknown>) {
  const email = cleanEmail(body.email);
  const entered = String(body.code || "").replace(/\D/g, "").slice(0, 6);
  await hit(db, `verify-ip:${clientIp(request)}`, 60, 3600);
  const stored = await db
    .prepare("SELECT client_id, code_hash, attempts, pending_json, expires_at FROM cn_client_codes WHERE email = ?")
    .bind(email)
    .first<{ client_id: string; code_hash: string; attempts: number; pending_json: string | null; expires_at: string }>();
  const row = await activeChallenge(db, email, stored);
  await finishChallenge(db, email, row, entered.length === 6 && hashEquals(await codeHash(email, entered), row.code_hash));
  let pending: Pending | null = null;
  try {
    pending = row.pending_json ? (JSON.parse(row.pending_json) as Pending) : null;
  } catch {
    pending = null;
  }
  const now = new Date().toISOString();
  const { client, created } = await commitWorkspace(db, (state) => {
    const clients = state.clients as ClientRecord[];
    let record = clients.find((item) => String(item.email || "").toLowerCase() === email);
    if ((row.client_id && record?.id !== row.client_id) || (!row.client_id && record)) {
      throw new AuthError("Account details changed. Request a new code.");
    }
    let isNew = false;
    if (!record) {
      if (!pending) throw new AuthError("Please register first.");
      if (clients.some((item) => item.phone === pending!.phone && item.email_verified)) {
        throw new AuthError("That mobile number belongs to another account. Contact the team to merge them.");
      }
      record = { id: crypto.randomUUID(), name: pending.name, email, phone: pending.phone, city: pending.city, created_at: now };
      clients.push(record);
      isNew = true;
    } else if (pending && !record.email_verified) {
      const phoneOwner = clients.find((item) => item.id !== record!.id && item.phone === pending!.phone && item.email_verified);
      if (phoneOwner) throw new AuthError("That mobile number belongs to another account. Contact the team to merge them.");
      record.name = pending.name;
      record.phone = pending.phone;
      record.city = pending.city;
    }
    record.email = email;
    record.email_verified = true;
    record.verified_at = now;
    return { client: { ...record }, created: isNew };
  });
  await mirrorClientToOperations(db, client);
  const token = await createSession(db, client.id);
  if (created) {
    await notifyStaff(
      `New client registered: ${client.name}`,
      [
        `${client.name} registered and verified their email. They are saved as a client in Operations.`,
        "",
        `Name: ${client.name}`,
        `WhatsApp: ${client.phone ? `+${client.phone}` : "not given"}`,
        `City: ${client.city || "not given"}`,
        `Email: ${client.email}`,
      ],
      signupNotifyAddresses(),
    );
  }
  return json(200, { ok: true, user: publicClient(client) }, [sessionCookie(request, token, CLIENT_SESSION_DAYS * 24 * 60 * 60)]);
}


/* ---------- WhatsApp number check (after email sign-in) ---------- */

const waKey = (clientId: string) => `wa:${clientId}`;
const waHash = (clientId: string, phone: string, code: string) => hmacHex(`client-wa:${clientId}:${phone}:${code}`);

/** Sign-up writes the legacy workspace row; mirror the client into Operations (cn_clients) too. Never blocks sign-in. */
async function mirrorClientToOperations(db: D1Database, client: { id?: string; name?: string; email?: string; phone?: string }) {
  if (!client.email) return;
  try {
    await upsertClient(db, { id: client.id, name: client.name, email: client.email, phone: client.phone });
  } catch (error) {
    console.error(JSON.stringify({ job: "client-mirror", error: String((error as Error)?.message ?? error) }));
  }
}

async function signedInOrThrow(db: D1Database, request: Request) {
  const client = await sessionClient(db, request);
  if (!client) throw new AuthError("Please sign in first.", 401);
  return client;
}

async function sendWhatsAppVerification(db: D1Database, request: Request, body: Record<string, unknown>) {
  if (!whatsappConfigured()) throw new AuthError("WhatsApp confirmation isn’t switched on yet.", 503);
  const client = await signedInOrThrow(db, request);
  const phone = saPhone(body.phone ?? client.phone);
  if (!phone) throw new AuthError("Enter your South African WhatsApp number, e.g. 082 000 0000.");
  const state = await loadWorkspace(db);
  const taken = (state.clients as ClientRecord[]).find((item) => item.id !== client.id && item.phone === phone && item.whatsapp_verified);
  if (taken) throw new AuthError("That WhatsApp number is already confirmed on another account. Contact the team to merge them.", 409);
  await hit(db, `wa-ip:${clientIp(request)}`, 30, 3600, "Too many requests from this connection. Please try again in an hour.");
  await hit(db, `wa-client:${client.id}`, 5, 3600, "Too many codes requested. Please try again in an hour.");
  await hit(db, `wa-phone:${phone}`, 5, 3600, "Too many codes sent to this number. Please try again in an hour.");
  const recent = await db.prepare("SELECT created_at FROM cn_client_codes WHERE email = ?").bind(waKey(client.id)).first<{ created_at: string }>();
  if (recent && Date.parse(recent.created_at) > Date.now() - 60_000) {
    throw new AuthError("A code was sent less than a minute ago. Check WhatsApp, or wait a minute to request another.", 429);
  }
  const code = oneTimeCode();
  const now = new Date();
  await db
    .prepare(
      `INSERT INTO cn_client_codes (email, client_id, code_hash, attempts, pending_json, created_at, expires_at)
       VALUES (?, ?, ?, 0, ?, ?, ?)
       ON CONFLICT(email) DO UPDATE SET client_id = excluded.client_id, code_hash = excluded.code_hash, attempts = 0,
         pending_json = excluded.pending_json, created_at = excluded.created_at, expires_at = excluded.expires_at`,
    )
    .bind(waKey(client.id), client.id, await waHash(client.id, phone, code), JSON.stringify({ phone }), now.toISOString(), new Date(now.getTime() + CODE_MINUTES * 60 * 1000).toISOString())
    .run();
  const sent = await sendWhatsAppCode(phone, code);
  if (!sent.ok) {
    await db.prepare("DELETE FROM cn_client_codes WHERE email = ? AND created_at = ?").bind(waKey(client.id), now.toISOString()).run();
    console.error(`[auth] WhatsApp code not sent (${sent.error})`);
    throw new AuthError("We couldn’t send a WhatsApp message to that number. Check it’s the number you use on WhatsApp.", 502);
  }
  return json(200, { ok: true, sentTo: `+${phone.slice(0, 4)} ••• ${phone.slice(-3)}` });
}

async function verifyWhatsApp(db: D1Database, request: Request, body: Record<string, unknown>) {
  const client = await signedInOrThrow(db, request);
  const entered = String(body.code || "").replace(/\D/g, "").slice(0, 6);
  await hit(db, `verify-ip:${clientIp(request)}`, 60, 3600);
  const stored = await db
    .prepare("SELECT code_hash, attempts, pending_json, expires_at FROM cn_client_codes WHERE email = ?")
    .bind(waKey(client.id))
    .first<{ code_hash: string; attempts: number; pending_json: string | null; expires_at: string }>();
  const row = await activeChallenge(db, waKey(client.id), stored);
  let phone = "";
  try {
    phone = String((JSON.parse(row.pending_json || "{}") as { phone?: string }).phone || "");
  } catch {
    phone = "";
  }
  await finishChallenge(db, waKey(client.id), row, Boolean(phone) && entered.length === 6 && hashEquals(await waHash(client.id, phone, entered), row.code_hash));
  const updated = await commitWorkspace(db, (state) => {
    const clients = state.clients as ClientRecord[];
    if (clients.some((item) => item.id !== client.id && item.phone === phone && item.whatsapp_verified)) {
      throw new AuthError("That WhatsApp number is already confirmed on another account. Contact the team to merge them.", 409);
    }
    const record = clients.find((item) => item.id === client.id);
    if (!record) throw new AuthError("Please sign in first.", 401);
    record.phone = phone;
    record.whatsapp_verified = true;
    record.whatsapp_verified_at = new Date().toISOString();
    return { ...record };
  });
  await mirrorClientToOperations(db, updated);
  await notifyStaff(`WhatsApp confirmed: ${updated.name}`, [
    `${updated.name} (${updated.email}) confirmed WhatsApp number +${phone} and can now request quotes.`,
  ]);
  return json(200, { ok: true, user: publicClient(updated) });
}

async function routeClientAuth(db: D1Database, request: Request): Promise<Response> {
  const path = requestPath(request);
  if (path === "/api/auth/me") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    const client = await sessionClient(db, request);
    return json(200, { user: client ? publicClient(client) : null });
  }
  if (path === "/api/auth/config") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    return json(200, { turnstileSiteKey: turnstileSiteKey() });
  }
  if (request.method === "POST" && request.headers.get("origin") !== new URL(request.url).origin) {
    throw new AuthError("Please try again from this site.", 403);
  }
  if (path === "/api/auth/sign-out") {
    if (request.method !== "POST") return json(405, { error: "Method not allowed." });
    await endSession(db, request);
    return json(200, { ok: true }, [sessionCookie(request, "", 0)]);
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  const body = await readJson(request);
  if (path === "/api/auth/register") return register(db, request, body);
  if (path === "/api/auth/code" || path === "/api/auth/otp") return requestSignInCode(db, request, body);
  if (path === "/api/auth/verify") return verify(db, request, body);
  if (path === "/api/auth/whatsapp/send") return sendWhatsAppVerification(db, request, body);
  if (path === "/api/auth/whatsapp/verify") return verifyWhatsApp(db, request, body);
  return json(404, { error: "Not found." });
}

export async function handleClientAuthApi(db: D1Database, request: Request): Promise<Response> {
  try {
    return await routeClientAuth(db, request);
  } catch (error) {
    if (error instanceof AuthError) return json(error.status, { error: error.message });
    if (error instanceof RateLimitError) return json(429, { error: error.message });
    console.error("[auth] client auth unavailable");
    return json(503, { error: "Please try again." });
  }
}
