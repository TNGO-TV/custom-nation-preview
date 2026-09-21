import { env } from "cloudflare:workers";

const AUTHORIZE = "https://appcenter.intuit.com/connect/oauth2";
const TOKEN = "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer";
const SCOPE = "com.intuit.quickbooks.accounting";

function qboHost() {
  const environment = String(env.QBO_ENVIRONMENT || "sandbox").toLowerCase();
  return environment === "production"
    ? "https://quickbooks.api.intuit.com"
    : "https://sandbox-quickbooks.api.intuit.com";
}

function origin() {
  return "https://customnation.co.za".replace(/\/$/, "");
}

function basicAuth() {
  return btoa(`${env.QBO_CLIENT_ID}:${env.QBO_CLIENT_SECRET}`);
}

async function loadTokens(db: D1Database) {
  return (
    (await db
      .prepare("SELECT realm_id, access_token, refresh_token, expires_at FROM cn_qbo_tokens WHERE id = 1")
      .first<{ realm_id: string; access_token: string; refresh_token: string; expires_at: string }>()) || {
      realm_id: "",
      access_token: "",
      refresh_token: "",
      expires_at: "",
    }
  );
}

async function saveTokens(
  db: D1Database,
  tokens: { realm_id: string; access_token: string; refresh_token: string; expires_at: string },
) {
  await db
    .prepare(
      `INSERT INTO cn_qbo_tokens (id, realm_id, access_token, refresh_token, expires_at, updated_at)
       VALUES (1, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         realm_id = excluded.realm_id,
         access_token = excluded.access_token,
         refresh_token = excluded.refresh_token,
         expires_at = excluded.expires_at,
         updated_at = excluded.updated_at`,
    )
    .bind(tokens.realm_id, tokens.access_token, tokens.refresh_token, tokens.expires_at, new Date().toISOString())
    .run();
}

export function quickbooksConnectUrl() {
  const params = new URLSearchParams({
    client_id: String(env.QBO_CLIENT_ID || ""),
    response_type: "code",
    scope: SCOPE,
    redirect_uri: `${origin()}/auth/quickbooks/callback`,
    state: "staff-qbo",
  });
  return `${AUTHORIZE}?${params}`;
}

export async function quickbooksCallback(db: D1Database, request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code") || "";
  const realmId = url.searchParams.get("realmId") || "";
  const error = url.searchParams.get("error") || "";
  if (error || !code) {
    return Response.redirect(`${origin()}/operations?qbo=error`, 302);
  }
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: `${origin()}/auth/quickbooks/callback`,
  });
  const tokenResponse = await fetch(TOKEN, {
    method: "POST",
    headers: {
      authorization: `Basic ${basicAuth()}`,
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
    },
    body,
  });
  const tokens = (await tokenResponse.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
    error?: string;
  };
  if (!tokenResponse.ok || !tokens.access_token || !tokens.refresh_token) {
    return Response.redirect(`${origin()}/operations?qbo=token`, 302);
  }
  await saveTokens(db, {
    realm_id: realmId,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token,
    expires_at: new Date(Date.now() + (Number(tokens.expires_in || 3600) - 60) * 1000).toISOString(),
  });
  return Response.redirect(`${origin()}/operations?qbo=connected`, 302);
}

async function accessToken(db: D1Database) {
  const current = await loadTokens(db);
  if (!current.refresh_token) throw new Error("Connect QuickBooks in Settings first.");
  if (current.access_token && current.expires_at && Date.parse(current.expires_at) > Date.now()) {
    return current;
  }
  const tokenResponse = await fetch(TOKEN, {
    method: "POST",
    headers: {
      authorization: `Basic ${basicAuth()}`,
      "content-type": "application/x-www-form-urlencoded",
      accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: current.refresh_token,
    }),
  });
  const tokens = (await tokenResponse.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  if (!tokenResponse.ok || !tokens.access_token) throw new Error("QuickBooks login expired. Connect again.");
  const next = {
    realm_id: current.realm_id,
    access_token: tokens.access_token,
    refresh_token: tokens.refresh_token || current.refresh_token,
    expires_at: new Date(Date.now() + (Number(tokens.expires_in || 3600) - 60) * 1000).toISOString(),
  };
  await saveTokens(db, next);
  return next;
}

async function qbo(db: D1Database, method: string, path: string, payload?: unknown) {
  const tokens = await accessToken(db);
  const response = await fetch(`${qboHost()}/v3/company/${tokens.realm_id}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${tokens.access_token}`,
      accept: "application/json",
      "content-type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error((data as { Fault?: { Error?: { Message?: string }[] } }).Fault?.Error?.[0]?.Message || "QuickBooks request failed.");
  }
  return data as Record<string, any>;
}


export async function quickbooksDisconnect(db: D1Database) {
  await db
    .prepare(
      `INSERT INTO cn_qbo_tokens (id, realm_id, access_token, refresh_token, expires_at, updated_at)
       VALUES (1, '', '', '', '', ?)
       ON CONFLICT(id) DO UPDATE SET
         realm_id = '',
         access_token = '',
         refresh_token = '',
         expires_at = '',
         updated_at = excluded.updated_at`,
    )
    .bind(new Date().toISOString())
    .run();
  return { ok: true };
}

export async function sendQuoteToQuickBooks(db: D1Database, quote: {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  line_items_json: string;
  total_cents: number;
}) {
  let lines: Array<{ name?: string; priceCents?: number }> = [];
  try {
    lines = JSON.parse(quote.line_items_json || "[]");
  } catch {
    lines = [];
  }
  const query = quote.email
    ? await qbo(db, "GET", `/query?query=${encodeURIComponent(`select * from Customer where PrimaryEmailAddr = '${quote.email.replace(/'/g, "")}'`)}`)
    : { QueryResponse: {} };
  let customerId = query.QueryResponse?.Customer?.[0]?.Id as string | undefined;
  if (!customerId) {
    const created = await qbo(db, "POST", "/customer", {
      DisplayName: `${quote.full_name || "Custom Nation client"} ${quote.id.slice(0, 6)}`.slice(0, 100),
      PrimaryEmailAddr: quote.email ? { Address: quote.email } : undefined,
      PrimaryPhone: quote.phone ? { FreeFormNumber: quote.phone } : undefined,
    });
    customerId = created.Customer?.Id;
  }
  if (!customerId) throw new Error("Could not create the QuickBooks customer.");
  const estimateLines = (lines.length ? lines : [{ name: "Custom rifle build", priceCents: quote.total_cents || 0 }]).map((line) => {
    const amount = Number(line.priceCents || 0) / 100;
    return {
      DetailType: "SalesItemLineDetail",
      Amount: amount,
      Description: line.name || "Build option",
      SalesItemLineDetail: {
        Qty: 1,
        UnitPrice: amount,
      },
    };
  });
  const estimate = await qbo(db, "POST", "/estimate", {
    CustomerRef: { value: customerId },
    PrivateNote: `Custom Nation quote ${quote.id}`,
    Line: estimateLines,
  });
  return { estimateId: estimate.Estimate?.Id, customerId };
}
