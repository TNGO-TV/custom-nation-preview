/**
 * Client (customer) sessions. The browser holds a random token in the HttpOnly cn_session
 * cookie; D1 stores only its SHA-256 (cn_client_sessions). Client records stay in the
 * workspace row.
 */
import { loadWorkspace, type WorkspacePayload } from "./workspace-row";
import { whatsappConfigured } from "./whatsapp";

export const CLIENT_SESSION_COOKIE = "cn_session";
export const CLIENT_SESSION_DAYS = 30;

export type ClientRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city?: string;
  email_verified?: boolean;
  /** Legacy flag from the retired mobile preview flow. No longer counts as verified. */
  phone_verified?: boolean;
  /** Set when the client entered a code sent to `phone` on WhatsApp. */
  whatsapp_verified?: boolean;
  whatsapp_verified_at?: string;
  odoo_partner_id?: number;
  created_at?: string;
  verified_at?: string;
};

export function readCookie(request: Request, name: string): string {
  const raw = request.headers.get("cookie") || "";
  const match = raw
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!match) return "";
  try {
    return decodeURIComponent(match.slice(name.length + 1));
  } catch {
    return match.slice(name.length + 1);
  }
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function randomToken(bytes = 32): string {
  const buffer = new Uint8Array(bytes);
  crypto.getRandomValues(buffer);
  let binary = "";
  for (const byte of buffer) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function sessionCookie(request: Request, token: string, maxAgeSeconds: number): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `${CLIENT_SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

export function isVerified(client: ClientRecord | null | undefined): boolean {
  return Boolean(client?.email_verified);
}

/**
 * Shape sent to the browser. `verified` = email confirmed (signed in). `phone_verified` is what the
 * quote forms check: email confirmed AND, once WhatsApp codes are switched on, the WhatsApp number too.
 */
export function publicClient(client: ClientRecord) {
  const verified = isVerified(client);
  const whatsappRequired = whatsappConfigured();
  const whatsappVerified = Boolean(client.whatsapp_verified);
  return {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone || "",
    city: client.city || "",
    verified,
    whatsappRequired,
    whatsappVerified,
    phone_verified: verified && (whatsappVerified || !whatsappRequired),
  };
}

/** Ready to request quotes: email confirmed, plus WhatsApp when it is switched on. */
export function canRequestQuotes(client: ClientRecord | null | undefined): boolean {
  return isVerified(client) && (Boolean(client?.whatsapp_verified) || !whatsappConfigured());
}

export async function sessionClientId(db: D1Database, request: Request): Promise<string | null> {
  const token = readCookie(request, CLIENT_SESSION_COOKIE);
  if (!token || token.length > 200) return null;
  const row = await db
    .prepare("SELECT client_id FROM cn_client_sessions WHERE token_hash = ? AND expires_at > ?")
    .bind(await sha256Hex(token), new Date().toISOString())
    .first<{ client_id: string }>();
  return row?.client_id || null;
}

/** The signed-in, email-verified client, or null. */
export async function sessionClient(
  db: D1Database,
  request: Request,
  state?: WorkspacePayload,
): Promise<ClientRecord | null> {
  const clientId = await sessionClientId(db, request);
  if (!clientId) return null;
  const workspace = state || (await loadWorkspace(db));
  const client = (workspace.clients as ClientRecord[]).find((row) => row.id === clientId) || null;
  return isVerified(client) ? client : null;
}

export async function createSession(db: D1Database, clientId: string): Promise<string> {
  const token = randomToken();
  const now = new Date();
  const expires = new Date(now.getTime() + CLIENT_SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.batch([
    db
      .prepare("INSERT INTO cn_client_sessions (token_hash, client_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await sha256Hex(token), clientId, now.toISOString(), expires.toISOString()),
    db.prepare("DELETE FROM cn_client_sessions WHERE expires_at < ?").bind(now.toISOString()),
  ]);
  return token;
}

export async function endSession(db: D1Database, request: Request): Promise<void> {
  const token = readCookie(request, CLIENT_SESSION_COOKIE);
  if (!token || token.length > 200) return;
  await db.prepare("DELETE FROM cn_client_sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
}
