/**
 * QuickBooks Online — production OAuth 2.0 (authorization_code).
 * Endpoints from Intuit OAuth 2.0 docs only.
 * https://developer.intuit.com/app/developer/qbo/docs/develop/authentication-and-authorization/oauth-2.0
 */

export const QBO_AUTHORIZE_URL = "https://appcenter.intuit.com/connect/oauth2";
export const QBO_TOKEN_URL = "https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer";
export const QBO_REVOKE_URL = "https://developer.api.intuit.com/v2/oauth2/tokens/revoke";
export const QBO_USERINFO_URL = "https://accounts.platform.intuit.com/v1/openid_connect/userinfo";
export const QBO_ACCOUNTING_HOST = "https://quickbooks.api.intuit.com";

export const QBO_SCOPES = "com.intuit.quickbooks.accounting openid profile email";

export type QboTokens = {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_at: number;
  realmId: string;
};

export function qboConfigFromEnv(env: Record<string, string | undefined> = process.env) {
  const clientId = (env.QBO_CLIENT_ID || "").trim();
  const clientSecret = (env.QBO_CLIENT_SECRET || "").trim();
  const redirectUri = (env.QBO_REDIRECT_URI || "").trim();
  if (!clientId || !clientSecret || !redirectUri) return null;
  return { clientId, clientSecret, redirectUri };
}

function basicAuth(clientId: string, clientSecret: string) {
  const raw = `${clientId}:${clientSecret}`;
  if (typeof btoa === "function") return btoa(raw);
  return Buffer.from(raw, "utf8").toString("base64");
}

export function buildAuthorizeUrl(input: { clientId: string; redirectUri: string; state: string }) {
  const url = new URL(QBO_AUTHORIZE_URL);
  url.searchParams.set("client_id", input.clientId);
  url.searchParams.set("scope", QBO_SCOPES);
  url.searchParams.set("redirect_uri", input.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("state", input.state);
  return url.toString();
}

async function tokenRequest(body: URLSearchParams, clientId: string, clientSecret: string) {
  const response = await fetch(QBO_TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth(clientId, clientSecret)}`,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body,
  });
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof json.error_description === "string" ? json.error_description : "QuickBooks token request failed.";
    throw new Error(message);
  }
  const access = String(json.access_token || "");
  const refresh = String(json.refresh_token || "");
  const expiresIn = Number(json.expires_in || 3600);
  if (!access || !refresh) throw new Error("QuickBooks did not return tokens.");
  return {
    access_token: access,
    refresh_token: refresh,
    token_type: String(json.token_type || "bearer"),
    expires_at: Date.now() + Math.max(60, expiresIn - 60) * 1000,
  };
}

export async function exchangeCode(input: {
  code: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
  realmId: string;
}): Promise<QboTokens> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code: input.code,
    redirect_uri: input.redirectUri,
  });
  const tokens = await tokenRequest(body, input.clientId, input.clientSecret);
  return { ...tokens, realmId: input.realmId };
}

export async function refreshTokens(tokens: QboTokens, clientId: string, clientSecret: string): Promise<QboTokens> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: tokens.refresh_token,
  });
  const next = await tokenRequest(body, clientId, clientSecret);
  return { ...tokens, ...next };
}

export async function revokeToken(token: string, clientId: string, clientSecret: string) {
  await fetch(QBO_REVOKE_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth(clientId, clientSecret)}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ token }),
  });
}

export async function withFreshAccess(tokens: QboTokens, clientId: string, clientSecret: string) {
  if (tokens.expires_at > Date.now() + 30_000) return tokens;
  return refreshTokens(tokens, clientId, clientSecret);
}

export async function getCompanyInfo(tokens: QboTokens) {
  const url = `${QBO_ACCOUNTING_HOST}/v3/company/${tokens.realmId}/companyinfo/${tokens.realmId}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${tokens.access_token}`,
      Accept: "application/json",
    },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Could not read QuickBooks company info.");
  return json;
}

export async function getUserInfo(accessToken: string) {
  const response = await fetch(QBO_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error("Could not read QuickBooks user info.");
  return json;
}
