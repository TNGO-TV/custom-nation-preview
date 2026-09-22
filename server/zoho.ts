import { env } from "cloudflare:workers";

const DEFAULT_PRODUCT = "Custom rifle build";

let cachedAccessToken = "";
let cachedAccessUntil = 0;
let cachedProductId = "";

type ZohoTokens = {
  access_token?: string;
  refresh_token?: string;
  api_domain?: string;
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

async function accessToken() {
  if (!zohoConfigured()) throw new Error("Zoho CRM is not connected.");
  if (cachedAccessToken && Date.now() < cachedAccessUntil) return cachedAccessToken;
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    client_id: String(env.ZOHO_CLIENT_ID),
    client_secret: String(env.ZOHO_CLIENT_SECRET),
    refresh_token: String(env.ZOHO_REFRESH_TOKEN),
  });
  const response = await fetch(`${accountsHost()}/oauth/v2/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  const tokens = (await response.json()) as ZohoTokens;
  if (!response.ok || !tokens.access_token) {
    cachedAccessToken = "";
    cachedAccessUntil = 0;
    throw new Error(tokens.error_description || tokens.error || "Zoho login expired.");
  }
  const ttlMs = Math.max(60, Number(tokens.expires_in || 3600) - 90) * 1000;
  cachedAccessToken = tokens.access_token;
  cachedAccessUntil = Date.now() + ttlMs;
  return cachedAccessToken;
}

function zohoError(data: Record<string, any>, fallback: string) {
  const row = data.data?.[0] || data;
  const field = row.details?.api_name || row.details?.resource_path_index;
  return [row.message || data.message, field, row.code].filter(Boolean).join(" \u2014 ") || fallback;
}

async function zoho(path: string, method: string, payload?: unknown) {
  const token = await accessToken();
  const response = await fetch(`${apiHost()}${path}`, {
    method,
    headers: {
      authorization: `Zoho-oauthtoken ${token}`,
      accept: "application/json",
      "content-type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : undefined,
  });
  const data = (await response.json().catch(() => ({}))) as Record<string, any>;
  const rowStatus = data.data?.[0]?.status;
  if (!response.ok || rowStatus === "error") {
    throw new Error(zohoError(data, "Zoho request failed."));
  }
  return data;
}

async function upsertAccount(name: string) {
  const accountName = (name || "Custom Nation client").slice(0, 120);
  const created = await zoho("/crm/v6/Accounts/upsert", "POST", {
    data: [{ Account_Name: accountName }],
    duplicate_check_fields: ["Account_Name"],
  });
  return (created.data?.[0]?.details?.id as string | undefined) || "";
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
  const id = created.data?.[0]?.details?.id as string | undefined;
  if (!id) throw new Error("Could not save the Zoho CRM contact.");
  return { skipped: false as const, id };
}

async function ensureProduct() {
  if (cachedProductId) return cachedProductId;
  const name = DEFAULT_PRODUCT;
  const search = await zoho(
    `/crm/v6/Products/search?criteria=${encodeURIComponent(`(Product_Name:equals:${name})`)}`,
    "GET",
  ).catch(() => ({ data: [] }));
  const existing = search.data?.[0]?.id as string | undefined;
  if (existing) {
    cachedProductId = existing;
    return existing;
  }
  const created = await zoho("/crm/v6/Products", "POST", {
    data: [{ Product_Name: name, Unit_Price: 0 }],
  });
  const id = created.data?.[0]?.details?.id as string | undefined;
  if (!id) throw new Error(`Create a CRM Product named ${name}.`);
  cachedProductId = id;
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

function lineItems(productId: string, amount: number, note: string) {
  return [
    {
      Product_Name: { id: productId },
      Quantity: 1,
      List_Price: amount,
      Description: note || DEFAULT_PRODUCT,
    },
  ];
}

export async function sendQuoteToZoho(quote: QuoteForZoho) {
  if (quote.zoho_quote_id) return { quoteId: quote.zoho_quote_id, contactId: quote.zoho_contact_id || "", reused: true };
  if (!quote.total_cents) throw new Error("Price the quote before sending it to Zoho CRM.");
  const contact = quote.zoho_contact_id
    ? { id: quote.zoho_contact_id }
    : await upsertZohoContact({
        name: quote.full_name,
        email: quote.email,
        phone: quote.phone,
      });
  const accountId = await upsertAccount(quote.full_name || quote.email);
  const productId = await ensureProduct();
  const amount = amountZar(quote);
  const note = lineNote(quote);
  const created = await zoho("/crm/v6/Quotes", "POST", {
    data: [
      {
        Subject: `Custom Nation ${quote.id.slice(0, 8).toUpperCase()}`,
        Contact_Name: contact.id ? { id: contact.id } : undefined,
        Account_Name: accountId ? { id: accountId } : undefined,
        Description: note || "Custom Nation quotation",
        Quoted_Items: lineItems(productId, amount, note),
      },
    ],
  });
  const quoteId = created.data?.[0]?.details?.id as string | undefined;
  if (!quoteId) throw new Error("Zoho CRM did not return a Quote id.");
  return { quoteId, contactId: contact.id, reused: false };
}

export async function sendInvoiceToZoho(quote: QuoteForZoho) {
  if (quote.zoho_invoice_id) return { invoiceId: quote.zoho_invoice_id, contactId: quote.zoho_contact_id || "", reused: true };
  if (!quote.total_cents) throw new Error("Price the quote before creating a Zoho CRM invoice.");
  const contact = quote.zoho_contact_id
    ? { id: quote.zoho_contact_id }
    : await upsertZohoContact({
        name: quote.full_name,
        email: quote.email,
        phone: quote.phone,
      });
  const accountId = await upsertAccount(quote.full_name || quote.email);
  const productId = await ensureProduct();
  const amount = amountZar(quote);
  const note = lineNote(quote);
  const created = await zoho("/crm/v6/Invoices", "POST", {
    data: [
      {
        Subject: `Custom Nation invoice ${quote.id.slice(0, 8).toUpperCase()}`,
        Contact_Name: contact.id ? { id: contact.id } : undefined,
        Account_Name: accountId ? { id: accountId } : undefined,
        Description: note || "Custom Nation invoice",
        Invoiced_Items: lineItems(productId, amount, note),
      },
    ],
  });
  const invoiceId = created.data?.[0]?.details?.id as string | undefined;
  if (!invoiceId) throw new Error("Zoho CRM did not return an Invoice id.");
  return { invoiceId, contactId: contact.id, reused: false };
}
