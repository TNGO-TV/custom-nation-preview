import { env } from "cloudflare:workers";

const AUTHORIZE = "https://appcenter.intuit.com/connect/oauth2";
const TOKEN = "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer";
const SCOPE = "com.intuit.quickbooks.accounting";
const DEFAULT_ITEM_NAME = "Custom rifle build";

export type QuoteForQbo = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  line_items_json: string;
  total_cents: number;
  qbo_estimate_id?: string;
  qbo_invoice_id?: string;
  qbo_customer_id?: string;
};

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

function safeEmail(value: string) {
  return value.replace(/['\\"]/g, "");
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
    throw new Error(
      (data as { Fault?: { Error?: { Message?: string }[] } }).Fault?.Error?.[0]?.Message ||
        "QuickBooks request failed.",
    );
  }
  return data as Record<string, any>;
}

export async function isQuickBooksConnected(db: D1Database) {
  const current = await loadTokens(db);
  return Boolean(current.realm_id && current.refresh_token);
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

async function loadQboSettings(db: D1Database) {
  const row = await db.prepare("SELECT payload FROM cn_workspace_state WHERE id = 1").first<{ payload: string }>();
  if (!row?.payload) return { itemId: "", itemName: DEFAULT_ITEM_NAME };
  try {
    const parsed = JSON.parse(row.payload) as { quickbooks?: { itemId?: string; itemName?: string } };
    return {
      itemId: String(parsed.quickbooks?.itemId || "").trim(),
      itemName: String(parsed.quickbooks?.itemName || DEFAULT_ITEM_NAME).trim() || DEFAULT_ITEM_NAME,
    };
  } catch {
    return { itemId: "", itemName: DEFAULT_ITEM_NAME };
  }
}

async function resolveItemRef(db: D1Database) {
  const fromEnv = String(env.QBO_ITEM_REF || "").trim();
  if (fromEnv) return fromEnv;
  const settings = await loadQboSettings(db);
  if (settings.itemId) return settings.itemId;
  const name = (settings.itemName || DEFAULT_ITEM_NAME).replace(/['\\"]/g, "");
  const found = await qbo(
    db,
    "GET",
    `/query?query=${encodeURIComponent(`select * from Item where Name = '${name}'`)}`,
  );
  const id = found.QueryResponse?.Item?.[0]?.Id as string | undefined;
  if (id) return id;
  throw new Error(
    `QuickBooks has no item named "${name}". Create that service in the connected company, or set Worker var QBO_ITEM_REF.`,
  );
}

function parseLines(quote: QuoteForQbo) {
  try {
    const parsed = JSON.parse(quote.line_items_json || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function salesLines(quote: QuoteForQbo, itemRef: string) {
  const lines = parseLines(quote) as Array<{ name?: string; priceCents?: number }>;
  const priced = lines.filter((line) => Number(line.priceCents || 0) > 0);
  const source =
    priced.length > 0
      ? priced
      : [{ name: lines[0]?.name || "Custom Nation quotation", priceCents: quote.total_cents || 0 }];
  return source.map((line) => {
    const amount = Number(line.priceCents || 0) / 100;
    return {
      DetailType: "SalesItemLineDetail",
      Amount: amount,
      Description: String(line.name || "Custom Nation quotation").slice(0, 4000),
      SalesItemLineDetail: {
        ItemRef: { value: itemRef },
        Qty: 1,
        UnitPrice: amount,
      },
    };
  });
}

async function ensureCustomer(db: D1Database, quote: QuoteForQbo) {
  if (quote.qbo_customer_id) return quote.qbo_customer_id;
  const email = safeEmail(quote.email || "");
  const query = email
    ? await qbo(
        db,
        "GET",
        `/query?query=${encodeURIComponent(`select * from Customer where PrimaryEmailAddr = '${email}'`)}`,
      )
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
  return customerId;
}

export async function sendQuoteToQuickBooks(db: D1Database, quote: QuoteForQbo) {
  if (quote.qbo_estimate_id) {
    return { estimateId: quote.qbo_estimate_id, customerId: quote.qbo_customer_id || "", reused: true };
  }
  const itemRef = await resolveItemRef(db);
  const customerId = await ensureCustomer(db, quote);
  const estimate = await qbo(db, "POST", "/estimate", {
    CustomerRef: { value: customerId },
    PrivateNote: `Custom Nation quote ${quote.id}`,
    DocNumber: `CNQ-${quote.id.slice(0, 8).toUpperCase()}`,
    Line: salesLines(quote, itemRef),
  });
  return { estimateId: estimate.Estimate?.Id as string | undefined, customerId, reused: false };
}

export async function sendInvoiceToQuickBooks(db: D1Database, quote: QuoteForQbo) {
  if (quote.qbo_invoice_id) {
    return { invoiceId: quote.qbo_invoice_id, customerId: quote.qbo_customer_id || "", reused: true };
  }
  if (!quote.total_cents) throw new Error("Price the quote before creating a QuickBooks invoice.");
  const itemRef = await resolveItemRef(db);
  const customerId = await ensureCustomer(db, quote);
  const invoice = await qbo(db, "POST", "/invoice", {
    CustomerRef: { value: customerId },
    PrivateNote: `Custom Nation invoice ${quote.id}`,
    DocNumber: `CNI-${quote.id.slice(0, 8).toUpperCase()}`,
    Line: salesLines(quote, itemRef),
  });
  return { invoiceId: invoice.Invoice?.Id as string | undefined, customerId, reused: false };
}
