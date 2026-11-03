/**
 * Public prices. Curated /usa seeds plus shelf products, read from the D1 `prices` table that
 * staff keep in Operations → Prices. Sales price in ZAR only. Never cost, never a formula.
 * An empty or unreadable table returns an empty list ("price on request"), not an error.
 */
import { listPrices, priceRowsForShapers } from "./catalogue-prices";
import {
  extendBooksPriceAllowlist,
  publicUsaPriceBody,
  shapeUsaLivePrices,
  shelfProductsFromRows,
  withShelfLabels,
} from "../src/lib/usa-live-prices.mjs";

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });

export async function handleUsaPricesApi(request: Request, db?: D1Database): Promise<Response> {
  if (request.method !== "GET") return json(405, { error: "Method not allowed." });
  let rows: ReturnType<typeof priceRowsForShapers> = [];
  if (db) {
    try {
      rows = priceRowsForShapers(await listPrices(db));
    } catch {
      console.error("[usa-prices] D1 prices unavailable");
    }
  }
  const shelfTiles = shelfProductsFromRows(rows);
  const tiles = extendBooksPriceAllowlist(shelfTiles);
  const body = publicUsaPriceBody(shapeUsaLivePrices(rows, tiles), tiles);
  return json(200, { ...body, items: withShelfLabels(body.items, shelfTiles) });
}
