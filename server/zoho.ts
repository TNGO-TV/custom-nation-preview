import { env } from "cloudflare:workers";

const DEFAULT_PRODUCT = "Custom rifle build";

type ZohoTokens = {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
};

export type QuoteForZoho = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  line_items_json: string;
  total_cents: number;
  zoho_contact_id?: string;
  zoho_quote_id?: string;
  zoho_invoice_id?: string;
};

let token = "";
let tokenUntil = 0;
let tokenInflight: Promise<string> | null = null;
let productId = "";

function accountsHost() {
  const api = String(env.ZOHO_API_DOMAIN || "https://www.zohoapis.com").replace(/\/$/, "");
  if (api.includes("zohoapis.eu")) return "https://accounts.zoho.eu";
  if (api.includes("zohoapis.in")) return "https://accounts.zoho.in";
  if (api.includes("zohoapis.com.au")) return "https://accounts.zoho.com.au";
  return "https://accounts.zoho.com";
}

function apiHost() {
  return String(env.ZOHO_API_DOMAIN || "https://www.zohoapis.com").replace(/\/$/, "");
}

export function zohoConfigured() {
  return Boolean(env.ZOHO_CLIENT_ID && env.ZOHO_CLIENT_SECRET && env.ZOHO_REFRESH_TOKEN);
}

async function refreshAccessToken() {
  if (!zohoConfigured()) throw new Error("Zoho CRM is not connected.");
  const response = await fetch(`${accountsHost()}/oauth/v2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: String(env.ZOHO_CLIENT_ID),
      client_secret: String(env.ZOHO_CLIENT_SECRET),
      refresh_token: String(env.ZOHO_REFRESH_TOKEN),
    }),
  });
  const tokens = (await response.json()) as ZohoTokens;
  if (!response.ok || !tokens.access_token) {
    token = "";
    tokenUntil = 0;
    throw new Error(tokens.error_description || tokens.error || "Zoho login expired.");
  }
  token = tokens.access_token;
  tokenUntil = Date.now() + Math.max(60, Number(tokens.expires_in || 3600) - 90) * 1000;
  return token;
}

async function accessToken(force = false) {
  if (!force && token && Date.now() < tokenUntil) return token;
  if (!force && tokenInflight) return tokenInflight;
  tokenInflight = refreshAccessToken().finally(() => {
    tokenInflight = null;
  });
  return tokenInflight;
}

function zohoError(data: Record<string, any>, fallback: string) {
  const row = data.data?.[0] || data;
  const message = String(row.message || data.message || "");
  if (/too many requests/i.test(message)) {
    return "Zoho asked us to wait a minute. Click once after that.";
  }
  const field = row.details?.api_name || row.details?.resource_path_index;
  return [message, field, row.code].filter(Boolean).join(" \u2014 ") || fallback;
}

async function zoho(path: string, method: string, payload?: unknown, retried = false): Promise<Record<string, any>> {
  const auth = await accessToken(retried);
  const response = await fetch(`${apiHost()}${path}`, {
    method,
    headers: {
      authorization: `Zoho-oauthtoken ${auth}`,
      accept: "application/json",
      ...(payload ? { "content-type": "application/json" } : {}),
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, any>;
  if ((response.status === 401 || data.code === "INVALID_TOKEN") && !retried) {
    token = "";
    tokenUntil = 0;
    return zoho(path, method, payload, true);
  }
  if (!response.ok || data.data?.[0]?.status === "error") {
    throw new Error(zohoError(data, "Zoho request failed."));
  }
  return data;
}

export async function zohoStatus() {
  if (!zohoConfigured()) return { connected: false, approved: false, app: "crm" as const };
  const org = await zoho("/crm/v6/org", "GET");
  const company = org.org?.[0]?.company_name || org.org?.[0]?.domain_name || "Zoho CRM";
  return {
    connected: true,
    approved: true,
    app: "crm" as const,
    company,
    books: false,
    modules: ["Contacts", "Quotes", "Invoices", "Products"],
  };
}

export async function upsertZohoContact(input: { name: string; email: string; phone?: string }) {
  const email = String(input.email || "").trim();
  if (!email) return { skipped: true as const, id: "" };
  const parts = String(input.name || "").trim().split(/\s+/);
  const last = parts.slice(1).join(" ") || parts[0] || email;
  const first = parts.length > 1 ? parts[0] : "";
  const created = await zoho("/crm/v6/Contacts/upsert", "POST", {
    data: [
      {
        Email: email,
        Last_Name: last.slice(0, 100),
        First_Name: first.slice(0, 40),
        Phone: String(input.phone || "").slice(0, 30),
      },
    ],
    duplicate_check_fields: ["Email"],
  });
  const id = String(created.data?.[0]?.details?.id || "");
  if (!id) throw new Error("Could not save the Zoho CRM contact.");
  return { skipped: false as const, id };
}

async function upsertAccount(name: string) {
  const created = await zoho("/crm/v6/Accounts/upsert", "POST", {
    data: [{ Account_Name: (name || "Custom Nation client").slice(0, 120) }],
    duplicate_check_fields: ["Account_Name"],
  });
  return String(created.data?.[0]?.details?.id || "");
}

async function ensureProduct() {
  if (productId) return productId;
  const search = await zoho(
    `/crm/v6/Products/search?criteria=${encodeURIComponent(`(Product_Name:equals:${DEFAULT_PRODUCT})`)}`,
    "GET",
  ).catch(() => ({ data: [] }));
  const existing = String(search.data?.[0]?.id || "");
  if (existing) {
    productId = existing;
    return existing;
  }
  const created = await zoho("/crm/v6/Products", "POST", {
    data: [{ Product_Name: DEFAULT_PRODUCT, Unit_Price: 0 }],
  });
  const id = String(created.data?.[0]?.details?.id || "");
  if (!id) throw new Error(`Create a CRM Product named ${DEFAULT_PRODUCT}.`);
  productId = id;
  return id;
}

function amountZar(quote: QuoteForZoho) {
  return Number(quote.total_cents || 0) / 100;
}

function lineNote(quote: QuoteForZoho) {
  try {
    const lines = JSON.parse(quote.line_items_json || "[]") as Array<{ name?: string }>;
    return lines.map((line) => line.name).filter(Boolean).join(" \u00b7 ").slice(0, 3000);
  } catch {
    return "";
  }
}

function lineItems(id: string, amount: number, note: string) {
  return [
    {
      Product_Name: { id },
      Quantity: 1,
      List_Price: amount,
      Description: note || DEFAULT_PRODUCT,
    },
  ];
}

async function relatedIds(quote: QuoteForZoho) {
  const [contact, account, product] = await Promise.all([
    quote.zoho_contact_id
      ? Promise.resolve({ id: quote.zoho_contact_id })
      : upsertZohoContact({ name: quote.full_name, email: quote.email, phone: quote.phone }),
    upsertAccount(quote.full_name || quote.email),
    ensureProduct(),
  ]);
  return { contactId: contact.id, accountId: account, productId: product };
}

export async function sendQuoteToZoho(quote: QuoteForZoho) {
  if (quote.zoho_quote_id) {
    return { quoteId: quote.zoho_quote_id, contactId: quote.zoho_contact_id || "", reused: true };
  }
  if (!quote.total_cents) throw new Error("Price the quote before sending it to Zoho CRM.");
  const related = await relatedIds(quote);
  const note = lineNote(quote);
  const created = await zoho("/crm/v6/Quotes", "POST", {
    data: [
      {
        Subject: `Custom Nation ${quote.id.slice(0, 8).toUpperCase()}`,
        Contact_Name: related.contactId ? { id: related.contactId } : undefined,
        Account_Name: related.accountId ? { id: related.accountId } : undefined,
        Description: note || "Custom Nation quotation",
        Quoted_Items: lineItems(related.productId, amountZar(quote), note),
      },
    ],
  });
  const quoteId = String(created.data?.[0]?.details?.id || "");
  if (!quoteId) throw new Error("Zoho CRM did not return a Quote id.");
  return { quoteId, contactId: related.contactId, reused: false };
}

async function convertQuoteToInvoice(quoteId: string) {
  const converted = await zoho(`/crm/v6/Quotes/${quoteId}/actions/convert`, "POST", {
    data: [
      {
        convert_to: [{ module: { api_name: "Invoices" } }],
      },
    ],
  });
  const row = converted.data?.[0] || {};
  return String(
    row.details?.Invoices?.id ||
      row.details?.Invoice?.id ||
      row.details?.id ||
      row.Invoices?.id ||
      "",
  );
}

export async function sendInvoiceToZoho(quote: QuoteForZoho) {
  if (quote.zoho_invoice_id) {
    return { invoiceId: quote.zoho_invoice_id, contactId: quote.zoho_contact_id || "", reused: true };
  }
  if (!quote.total_cents) throw new Error("Price the quote before creating a Zoho CRM invoice.");
  if (quote.zoho_quote_id) {
    const invoiceId = await convertQuoteToInvoice(quote.zoho_quote_id);
    if (invoiceId) return { invoiceId, contactId: quote.zoho_contact_id || "", reused: false };
  }
  const related = await relatedIds(quote);
  const note = lineNote(quote);
  const created = await zoho("/crm/v6/Invoices", "POST", {
    data: [
      {
        Subject: `Custom Nation invoice ${quote.id.slice(0, 8).toUpperCase()}`,
        Contact_Name: related.contactId ? { id: related.contactId } : undefined,
        Account_Name: related.accountId ? { id: related.accountId } : undefined,
        Description: note || "Custom Nation invoice",
        Invoiced_Items: lineItems(related.productId, amountZar(quote), note),
      },
    ],
  });
  const invoiceId = String(created.data?.[0]?.details?.id || "");
  if (!invoiceId) throw new Error("Zoho CRM did not return an Invoice id.");
  return { invoiceId, contactId: related.contactId, reused: false };
}
