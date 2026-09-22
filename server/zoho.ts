import { env } from "cloudflare:workers";

type ZohoTokens = {
  access_token?: string;
  refresh_token?: string;
  api_domain?: string;
  error?: string;
  error_description?: string;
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
  if (!zohoConfigured()) throw new Error("Zoho is not connected.");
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
    throw new Error(tokens.error_description || tokens.error || "Zoho login expired.");
  }
  return tokens.access_token;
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
  if (!response.ok) {
    throw new Error(data.message || data.code || "Zoho request failed.");
  }
  return data;
}

export async function zohoStatus() {
  if (!zohoConfigured()) return { connected: false, app: "crm" as const };
  const org = await zoho("/crm/v6/org", "GET");
  const company = org.org?.[0]?.company_name || org.org?.[0]?.domain_name || "Zoho CRM";
  return { connected: true, app: "crm" as const, company };
}

export async function upsertZohoContact(input: { name: string; email: string; phone?: string }) {
  const email = String(input.email || "").trim();
  if (!email) return { skipped: true as const };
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
  return { skipped: false as const, id };
}
