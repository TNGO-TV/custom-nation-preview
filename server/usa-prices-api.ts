/**
 * Public curated /usa prices. Seed default_codes only, company 2 list_price in ZAR.
 * Fail closed. Never cost, never a formula, never an Odoo host.
 */
import {
  CN_COMPANY_ID,
  listCnUsaTilePrices,
  odooConfigured,
  scrubPublicPayload,
} from "./odoo-cn";
import {
  booksPriceAllowlist,
  publicUsaPriceBody,
  publicUsaPriceFailure,
  shapeUsaLivePrices,
} from "../src/lib/usa-live-prices.mjs";

const json = (status: number, body: unknown) =>
  Response.json(scrubPublicPayload(body), {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });

export async function handleUsaPricesApi(request: Request): Promise<Response> {
  if (request.method !== "GET")
    return json(405, { error: "Method not allowed." });
  if (!odooConfigured()) return json(503, publicUsaPriceFailure());
  try {
    const codes = booksPriceAllowlist()
      .map((tile: { defaultCode?: string | null }) =>
        String(tile.defaultCode || "").trim(),
      )
      .filter(Boolean);
    const rows = await listCnUsaTilePrices(codes);
    const body = publicUsaPriceBody(shapeUsaLivePrices(rows));
    if (body.currency !== "ZAR" || body.companyId !== CN_COMPANY_ID) {
      return json(503, publicUsaPriceFailure());
    }
    return json(200, body);
  } catch {
    console.error("[usa-prices] unavailable");
    return json(503, publicUsaPriceFailure());
  }
}
