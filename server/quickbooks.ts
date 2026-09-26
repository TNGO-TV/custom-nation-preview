/** QuickBooks Online removed from Custom Nation Ops (2026-09-26). */
export function quickbooksConnectUrl() {
  return "https://customnation.co.za/operations";
}

export async function quickbooksCallback(_db: D1Database, _request: Request) {
  return Response.redirect("https://customnation.co.za/operations", 302);
}

export async function quickbooksDisconnect(_db: D1Database) {
  return { ok: true, removed: true };
}

export async function sendQuoteToQuickBooks(_db: D1Database, _quote: unknown) {
  throw new Error("QuickBooks Online has been removed from Custom Nation.");
}
