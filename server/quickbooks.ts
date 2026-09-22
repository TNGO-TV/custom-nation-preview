/** QuickBooks was removed. Zoho CRM is the ledger. */
export function quickbooksConnectUrl() {
  return "https://customnation.co.za/operations?tab=quotes";
}

export async function quickbooksCallback(_db: D1Database, _request: Request) {
  return Response.redirect("https://customnation.co.za/operations", 302);
}

export async function quickbooksDisconnect(_db: D1Database) {
  return { ok: true, removed: true };
}
