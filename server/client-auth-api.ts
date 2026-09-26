/**
 * Public client registration for the Worker.
 * Shares the cn_session cookie and cn_workspace_state row with quote submit.
 * WhatsApp and SMS are not connected: the one-time code is returned as
 * previewCode and stored only as a SHA-256 hash.
 */
const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const MAX_AUTH_BODY = 262144;

type ClientRecord = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city?: string;
  phone_verified?: boolean;
  created_at?: string;
};

type SessionRecord = {
  token: string;
  clientId: string;
  created_at: string;
  expires_at: string;
};

type OtpRecord = {
  phone: string;
  clientId: string;
  hash: string;
  channel: "sms" | "whatsapp";
  attempts: number;
  created_at: string;
  expires_at: string;
};

type WorkspacePayload = Record<string, unknown> & {
  clients: ClientRecord[];
  sessions: SessionRecord[];
  otps: OtpRecord[];
};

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

function readCookie(request: Request, name: string): string {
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

function sessionCookie(request: Request, token: string, maxAge: number): string {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return `cn_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function saPhone(raw: unknown): string {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = `27${digits.slice(1)}`;
  if (digits.startsWith("27") && digits.length === 11) return digits;
  return "";
}

function publicClient(client: ClientRecord) {
  return {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone || "",
    city: client.city || "",
    phone_verified: !!client.phone_verified,
  };
}

function sessionClient(state: WorkspacePayload, request: Request): ClientRecord | null {
  const token = readCookie(request, "cn_session");
  if (!token) return null;
  const session = state.sessions.find(
    (row) => row.token === token && Date.parse(String(row.expires_at || "")) > Date.now(),
  );
  if (!session?.clientId) return null;
  return state.clients.find((client) => client.id === session.clientId) || null;
}

function smsDeliveryConfigured(): boolean {
  const env = typeof process === "undefined" ? undefined : process.env;
  return !!(env?.SMS_API_KEY || env?.WHATSAPP_TOKEN);
}

function oneTimeCode(): string {
  const bytes = new Uint32Array(1);
  crypto.getRandomValues(bytes);
  return String(100000 + (bytes[0] % 900000));
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function hashEquals(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let mismatch = 0;
  for (let index = 0; index < left.length; index += 1) {
    mismatch |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return mismatch === 0;
}

function asWorkspace(value: unknown): WorkspacePayload {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { clients: [], sessions: [], otps: [] };
  }
  const state = value as WorkspacePayload;
  if (!Array.isArray(state.clients)) state.clients = [];
  if (!Array.isArray(state.sessions)) state.sessions = [];
  if (!Array.isArray(state.otps)) state.otps = [];
  return state;
}

async function loadState(db: D1Database): Promise<WorkspacePayload> {
  const row = await db
    .prepare("SELECT payload FROM cn_workspace_state WHERE id = 1")
    .first<{ payload: string }>();
  if (!row?.payload) return { clients: [], sessions: [], otps: [] };
  try {
    return asWorkspace(JSON.parse(row.payload));
  } catch {
    return { clients: [], sessions: [], otps: [] };
  }
}

async function saveState(db: D1Database, state: WorkspacePayload) {
  await db
    .prepare(
      `INSERT INTO cn_workspace_state (id, payload, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .bind(JSON.stringify(state), new Date().toISOString())
    .run();
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const length = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(length) && length > MAX_AUTH_BODY) throw new AuthError("Request is too large.");
  const text = await request.text();
  if (text.length > MAX_AUTH_BODY) throw new AuthError("Request is too large.");
  if (!text.trim()) return {};
  try {
    const value = JSON.parse(text) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return value as Record<string, unknown>;
  } catch (error) {
    if (error instanceof AuthError) throw error;
    throw new AuthError("We couldn\u2019t read that request.");
  }
}

async function issueOtp(
  state: WorkspacePayload,
  client: ClientRecord,
  channel: "sms" | "whatsapp",
  now: string,
) {
  const recent = state.otps.find(
    (otp) => otp.phone === client.phone && Date.parse(otp.created_at) > Date.now() - 60_000,
  );
  if (recent) throw new AuthError("Wait a minute before requesting another code.");
  const code = oneTimeCode();
  const hash = await sha256Hex(code);
  state.otps = state.otps.filter((otp) => otp.phone !== client.phone);
  state.otps.unshift({
    phone: client.phone,
    clientId: client.id,
    hash,
    channel,
    attempts: 0,
    created_at: now,
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
  });
  return { code: smsDeliveryConfigured() ? "" : code, channel };
}

async function registerClient(db: D1Database, state: WorkspacePayload, body: Record<string, unknown>, now: string) {
  const channel = body.channel === "sms" ? "sms" : "whatsapp";
  const phone = saPhone(body.phone);
  const fullName = String(body.fullName || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const city = String(body.city || "").trim();
  if (fullName.split(/\s+/).filter(Boolean).length < 2) throw new AuthError("Enter your full name.");
  if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) throw new AuthError("Enter a real email address.");
  if (!phone) throw new AuthError("Enter a South African mobile number.");
  if (city.length < 2) throw new AuthError("Enter your city.");
  let client = state.clients.find((row) => row.phone === phone || row.email === email);
  if (client?.phone_verified) throw new AuthError("This mobile is already registered. Sign in instead.");
  if (!client) {
    client = {
      id: crypto.randomUUID(),
      name: fullName,
      email,
      phone,
      city,
      phone_verified: false,
      created_at: now,
    };
    state.clients.push(client);
  } else {
    client.name = fullName;
    client.email = email;
    client.phone = phone;
    client.city = city;
  }
  const otp = await issueOtp(state, client, channel, now);
  await saveState(db, state);
  return json(200, { ok: true, previewCode: otp.code, channel: otp.channel });
}

async function sendOtp(db: D1Database, state: WorkspacePayload, body: Record<string, unknown>, now: string) {
  const channel = body.channel === "sms" ? "sms" : "whatsapp";
  const phone = saPhone(body.phone);
  if (!phone) throw new AuthError("Enter a South African mobile number.");
  const client = state.clients.find((row) => row.phone === phone);
  if (!client) throw new AuthError("No account for that number. Register first.");
  const otp = await issueOtp(state, client, channel, now);
  await saveState(db, state);
  return json(200, { ok: true, previewCode: otp.code, channel: otp.channel });
}

async function verifyOtp(db: D1Database, request: Request, state: WorkspacePayload, body: Record<string, unknown>, now: string) {
  const phone = saPhone(body.phone);
  if (!phone) throw new AuthError("Enter a South African mobile number.");
  const entered = String(body.code || "").replace(/\D/g, "");
  const otp = state.otps.find((row) => row.phone === phone);
  if (!otp || Date.parse(otp.expires_at) < Date.now()) {
    throw new AuthError("That code has expired. Request a new one.");
  }
  otp.attempts += 1;
  if (otp.attempts > 5) {
    await saveState(db, state);
    throw new AuthError("Too many attempts. Request a new code.");
  }
  const hash = await sha256Hex(entered);
  if (!hashEquals(hash, otp.hash)) {
    await saveState(db, state);
    throw new AuthError("That code is not correct.");
  }
  const client = state.clients.find((row) => row.id === otp.clientId);
  if (!client) {
    await saveState(db, state);
    throw new AuthError("Account not found.");
  }
  client.phone_verified = true;
  client.phone = phone;
  state.otps = state.otps.filter((row) => row.phone !== phone);
  const token = crypto.randomUUID();
  state.sessions.unshift({
    token,
    clientId: client.id,
    created_at: now,
    expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  });
  await saveState(db, state);
  return json(200, { ok: true, user: publicClient(client) }, [sessionCookie(request, token, SESSION_MAX_AGE)]);
}

async function routeClientAuth(db: D1Database, request: Request): Promise<Response> {
  const path = requestPath(request);
  if (path === "/api/auth/me") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    const client = sessionClient(await loadState(db), request);
    return json(200, { user: client ? publicClient(client) : null });
  }
  if (path === "/api/auth/sign-out") {
    if (request.method !== "POST") return json(405, { error: "Method not allowed." });
    const state = await loadState(db);
    const token = readCookie(request, "cn_session");
    if (token) {
      state.sessions = state.sessions.filter((row) => row.token !== token);
      await saveState(db, state);
    }
    return json(200, { ok: true }, [sessionCookie(request, "", 0)]);
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  const body = await readJson(request);
  const state = await loadState(db);
  const now = new Date().toISOString();
  if (path === "/api/auth/register") return registerClient(db, state, body, now);
  if (path === "/api/auth/otp") return sendOtp(db, state, body, now);
  if (path === "/api/auth/verify") return verifyOtp(db, request, state, body, now);
  return json(404, { error: "Not found." });
}

export async function handleClientAuthApi(db: D1Database, request: Request): Promise<Response> {
  try {
    return await routeClientAuth(db, request);
  } catch (error) {
    if (error instanceof AuthError) return json(error.status, { error: error.message });
    console.error("[auth] client auth unavailable");
    return json(503, { error: "Please try again." });
  }
}
