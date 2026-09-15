const COOKIE = "cn_session";

type Client = {
  id: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  phone_verified: boolean;
};
type Otp = { phone: string; clientId: string; code: string; expires_at: string };
type Session = { token: string; clientId: string; expires_at: string };

function text(value: unknown) {
  return String(value ?? "").trim();
}

function saPhone(raw: string) {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = `27${digits.slice(1)}`;
  if (digits.startsWith("27") && digits.length === 11) return digits;
  return "";
}

function cookie(request: Request) {
  const raw = request.headers.get("cookie") || "";
  const match = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  return match ? decodeURIComponent(match.slice(COOKIE.length + 1)) : "";
}

function json(status: number, body: unknown, headers?: HeadersInit) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      ...headers,
    },
  });
}

async function load(db: D1Database) {
  const row = await db.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").first<{ payload: string }>();
  const empty = {
    clients: [] as Client[],
    journeys: [] as unknown[],
    quoteRequests: [] as unknown[],
    documents: [] as unknown[],
    receipts: [] as unknown[],
    messages: [] as unknown[],
    outbox: [] as unknown[],
    updates: [] as unknown[],
    paperwork: [] as unknown[],
    audit: [] as unknown[],
    otps: [] as Otp[],
    sessions: [] as Session[],
  };
  if (!row?.payload) return empty;
  try {
    return { ...empty, ...JSON.parse(row.payload) };
  } catch {
    return empty;
  }
}

async function save(db: D1Database, state: Record<string, unknown>) {
  await db
    .prepare(
      `INSERT INTO cn_workspace_state (id, payload, updated_at)
       VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at`,
    )
    .bind(JSON.stringify(state), new Date().toISOString())
    .run();
}

function publicClient(client: Client) {
  return {
    id: client.id,
    name: client.name,
    email: client.email,
    phone: client.phone,
    city: client.city,
    phone_verified: client.phone_verified,
  };
}

export async function handleClientAuth(db: D1Database, request: Request) {
  const path = new URL(request.url).pathname.replace(/\/+$/, "") || "/";
  const state = await load(db);
  const token = cookie(request);
  const session = state.sessions.find((item) => item.token === token && Date.parse(item.expires_at) > Date.now());
  const current = session ? state.clients.find((client) => client.id === session.clientId) : null;

  if (path === "/api/auth/me") {
    return json(200, { user: current ? publicClient(current) : null });
  }
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const now = new Date().toISOString();

  if (path === "/api/auth/register") {
    const name = text(body.fullName);
    const email = text(body.email).toLowerCase();
    const phone = saPhone(text(body.phone));
    const city = text(body.city);
    if (!name || !email || !phone || !city) {
      return json(400, { error: "Full name, email, South African mobile and city are required." });
    }
    let client = state.clients.find((item) => item.email === email || item.phone === phone);
    if (!client) {
      client = { id: crypto.randomUUID(), name, email, phone, city, phone_verified: false };
      state.clients.push(client);
    } else {
      client.name = name;
      client.email = email;
      client.phone = phone;
      client.city = city;
    }
    const code = String(100000 + Math.floor(Math.random() * 900000));
    state.otps = state.otps.filter((item) => item.phone !== phone);
    state.otps.unshift({
      phone,
      clientId: client.id,
      code,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await save(db, state);
    return json(200, { ok: true, previewCode: code });
  }

  if (path === "/api/auth/otp") {
    const phone = saPhone(text(body.phone));
    const client = state.clients.find((item) => item.phone === phone);
    if (!phone || !client) return json(404, { error: "No client with that mobile." });
    const code = String(100000 + Math.floor(Math.random() * 900000));
    state.otps = state.otps.filter((item) => item.phone !== phone);
    state.otps.unshift({
      phone,
      clientId: client.id,
      code,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
    await save(db, state);
    return json(200, { ok: true, previewCode: code });
  }

  if (path === "/api/auth/verify") {
    const phone = saPhone(text(body.phone)) || current?.phone || "";
    const code = text(body.code);
    const otp = state.otps.find((item) => item.phone === phone && item.code === code && Date.parse(item.expires_at) > Date.now());
    if (!otp) return json(400, { error: "That code is wrong or has expired." });
    const client = state.clients.find((item) => item.id === otp.clientId);
    if (!client) return json(404, { error: "Client not found." });
    client.phone_verified = true;
    const sessionToken = crypto.randomUUID();
    state.sessions = state.sessions.filter((item) => item.clientId !== client.id);
    state.sessions.unshift({
      token: sessionToken,
      clientId: client.id,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
    state.otps = state.otps.filter((item) => item.phone !== phone);
    await save(db, state);
    return json(200, { ok: true, user: publicClient(client) }, {
      "set-cookie": `${COOKIE}=${sessionToken}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${60 * 60 * 24 * 30}`,
    });
  }

  return json(404, { error: "Not found." });
}
