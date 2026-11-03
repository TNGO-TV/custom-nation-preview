/**
 * Staff-only /api/prices — the D1 sales price list behind /usa, the shop shelves and Go Custom.
 * GET lists every row (active first). POST { action: "save", code, name, amountZar, shelf, active }
 * adds or changes one row; POST { action: "deactivate" | "activate", code } hides or shows it.
 */
import { listPrices, PriceInputError, savePrice } from "./catalogue-prices";
import type { StaffActor } from "./workspace-store";

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

export async function handlePricesApi(db: D1Database, request: Request, staff: StaffActor | null): Promise<Response> {
  if (!staff) return json(401, { error: "Staff sign-in required." });
  if (request.method === "GET") return json(200, { ok: true, currency: "ZAR", prices: await listPrices(db, { activeOnly: false }) });
  if (request.method !== "POST") return json(405, { error: "Method not allowed." });
  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > 8192) return json(413, { error: "That request is too large." });
    body = JSON.parse(text || "{}") as Record<string, unknown>;
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error();
  } catch {
    return json(400, { error: "We couldn’t read that request." });
  }
  const action = String(body.action || "save");
  const actor = String(staff.email || staff.name || "staff");
  try {
    if (action === "save") {
      const price = await savePrice(
        db,
        { code: body.code, name: body.name, amountCents: body.amountCents, amountZar: body.amountZar, shelf: body.shelf, active: body.active },
        actor,
      );
      return json(200, { ok: true, price });
    }
    if (action === "deactivate" || action === "activate") {
      const existing = (await listPrices(db, { activeOnly: false })).find((row) => row.id === String(body.code || "").trim());
      if (!existing) return json(404, { error: "Price not found." });
      const price = await savePrice(db, { code: existing.id, active: action === "activate" }, actor);
      return json(200, { ok: true, price });
    }
    return json(400, { error: "Unknown action." });
  } catch (error) {
    if (error instanceof PriceInputError) return json(400, { error: error.message });
    throw error;
  }
}
