/**
 * Public prices. Curated /usa seeds, plus company-2 saleable products assigned
 * to a shelf eCommerce category. No public category means the product stays off.
 * list_price in ZAR only. Fail closed. Never cost, never a formula, never an Odoo host.
 */
import {
  CN_COMPANY_ID,
  listCnShelfProducts,
  listCnUsaTilePrices,
  odooConfigured,
  scrubPublicPayload,
} from "./odoo-cn";
import {
  booksPriceAllowlist,
  extendBooksPriceAllowlist,
  publicUsaPriceBody,
  publicUsaPriceFailure,
  shapeUsaLivePrices,
  shelfProductsFromOdoo,
  withShelfLabels,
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
    let tiles = booksPriceAllowlist();
    let shelfTiles: ReturnType<typeof shelfProductsFromOdoo> = [];
    try {
      const shelf = await listCnShelfProducts();
      shelfTiles = shelfProductsFromOdoo(shelf.products, shelf.categories);
      tiles = extendBooksPriceAllowlist(shelfTiles);
    } catch {
      console.error("[usa-prices] shelf catalogue skipped");
    }
    const codes = tiles
      .map((tile: { defaultCode?: string | null }) =>
        String(tile.defaultCode || "").trim(),
      )
      .filter(Boolean);
    const rows = await listCnUsaTilePrices(codes);
    const body = publicUsaPriceBody(shapeUsaLivePrices(rows, tiles), tiles);
    if (body.currency !== "ZAR" || body.companyId !== CN_COMPANY_ID) {
      return json(503, publicUsaPriceFailure());
    }
    return json(200, { ...body, items: withShelfLabels(body.items, shelfTiles) });
  } catch {
    console.error("[usa-prices] unavailable");
    return json(503, publicUsaPriceFailure());
  }
}
