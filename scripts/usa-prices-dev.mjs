/**
 * Vite-dev read of the same company-2 sales prices as the Worker.
 * Uses the process key when present. Fail closed otherwise. Never logs the key.
 */
import {
  booksPriceAllowlist,
  extendBooksPriceAllowlist,
  publicUsaPriceBody,
  publicUsaPriceFailure,
  shapeUsaLivePrices,
  shelfKindForCategory,
  shelfProductsFromOdoo,
  SHELF_PRODUCT_FIELDS,
  USA_TILE_PRICE_FIELDS,
  withShelfLabels,
} from "../src/lib/usa-live-prices.mjs";

const ODOO_JSON2 = "https://tngo-tv.odoo.com/json/2";

async function odooCall(key, model, method, params) {
  const response = await fetch(`${ODOO_JSON2}/${model}/${method}`, {
    method: "POST",
    headers: {
      Authorization: `bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...params,
      context: { allowed_company_ids: [2] },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("odoo");
  const body = await response.json();
  if (body && typeof body === "object" && !Array.isArray(body) && body.error) {
    throw new Error("odoo");
  }
  return body;
}

const SHELF_PAGE_SIZE = 400;
const SHELF_MAX_PAGES = 25;

async function readShelf(key) {
  const categories = [];
  for (let page = 0; page < SHELF_MAX_PAGES; page++) {
    let rows;
    try {
      rows = await odooCall(key, "product.public.category", "search_read", {
        domain: [["id", ">", 0]],
        fields: ["id", "name"],
        limit: SHELF_PAGE_SIZE,
        offset: page * SHELF_PAGE_SIZE,
        order: "id asc",
      });
    } catch {
      if (page === 0) return { products: [], categories: [] };
      break;
    }
    if (!Array.isArray(rows)) break;
    for (const row of rows) {
      if (!row || typeof row.id !== "number" || row.id <= 0) continue;
      if (!shelfKindForCategory(row.name)) continue;
      categories.push({ id: row.id, name: row.name });
    }
    if (rows.length < SHELF_PAGE_SIZE) break;
  }
  if (!categories.length) return { products: [], categories: [] };
  const domain = [
    ["company_id", "=", 2],
    ["sale_ok", "=", true],
    ["public_categ_ids", "in", categories.map((row) => row.id)],
  ];
  const products = [];
  for (let page = 0; page < SHELF_MAX_PAGES; page++) {
    let batch;
    try {
      batch = await odooCall(key, "product.product", "search_read", {
        domain,
        fields: SHELF_PRODUCT_FIELDS,
        limit: SHELF_PAGE_SIZE,
        offset: page * SHELF_PAGE_SIZE,
        order: "id asc",
      });
    } catch {
      if (page === 0) return { products: [], categories: [] };
      break;
    }
    if (!Array.isArray(batch)) break;
    products.push(...batch);
    if (batch.length < SHELF_PAGE_SIZE) break;
  }
  return { products, categories };
}

export async function readDevUsaPrices() {
  const key = process.env.CN_ODOO_API_KEY?.trim();
  if (!key) return { status: 503, body: publicUsaPriceFailure() };
  let tiles = booksPriceAllowlist();
  let shelfTiles = [];
  try {
    const shelf = await readShelf(key);
    shelfTiles = shelfProductsFromOdoo(shelf.products, shelf.categories);
    tiles = extendBooksPriceAllowlist(shelfTiles);
  } catch {
    shelfTiles = [];
    tiles = booksPriceAllowlist();
  }
  const codes = tiles.map((tile) => tile.defaultCode).filter(Boolean);
  if (!codes.length) return { status: 503, body: publicUsaPriceFailure() };
  try {
    const rows = await odooCall(key, "product.product", "search_read", {
      domain: [
        ["default_code", "in", codes],
        ["company_id", "=", 2],
      ],
      fields: USA_TILE_PRICE_FIELDS,
      limit: codes.length,
    });
    if (!Array.isArray(rows))
      return { status: 503, body: publicUsaPriceFailure() };
    const body = publicUsaPriceBody(shapeUsaLivePrices(rows, tiles), tiles);
    if (body.currency !== "ZAR" || body.companyId !== 2)
      return { status: 503, body: publicUsaPriceFailure() };
    return { status: 200, body: { ...body, items: withShelfLabels(body.items, shelfTiles) } };
  } catch {
    return { status: 503, body: publicUsaPriceFailure() };
  }
}
