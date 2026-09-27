/**
 * Vite-dev read of the same curated company-2 sales prices as the Worker.
 * Uses the process key when present. Fail closed otherwise. Never logs the key.
 */
import {
  booksPriceAllowlist,
  publicUsaPriceBody,
  publicUsaPriceFailure,
  shapeUsaLivePrices,
  USA_TILE_PRICE_FIELDS,
} from "../src/lib/usa-live-prices.mjs";

const ODOO_JSON2 = "https://tngo-tv.odoo.com/json/2";

export async function readDevUsaPrices() {
  const key = process.env.CN_ODOO_API_KEY?.trim();
  if (!key) return { status: 503, body: publicUsaPriceFailure() };
  const codes = booksPriceAllowlist().map((tile) => tile.defaultCode);
  if (!codes.length) return { status: 503, body: publicUsaPriceFailure() };
  try {
    const response = await fetch(`${ODOO_JSON2}/product.product/search_read`, {
      method: "POST",
      headers: {
        Authorization: `bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        domain: [
          ["default_code", "in", codes],
          ["company_id", "=", 2],
        ],
        fields: USA_TILE_PRICE_FIELDS,
        limit: codes.length,
        context: { allowed_company_ids: [2] },
      }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return { status: 503, body: publicUsaPriceFailure() };
    const rows = await response.json();
    if (!Array.isArray(rows))
      return { status: 503, body: publicUsaPriceFailure() };
    const body = publicUsaPriceBody(shapeUsaLivePrices(rows));
    if (body.currency !== "ZAR" || body.companyId !== 2)
      return { status: 503, body: publicUsaPriceFailure() };
    return { status: 200, body };
  } catch {
    return { status: 503, body: publicUsaPriceFailure() };
  }
}
