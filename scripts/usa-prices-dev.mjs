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

async function readShelf(key) {
  const domain = [
    ["company_id", "=", 2],
    ["sale_ok", "=", true],
  ];
  let products;
  try {
    products = await odooCall(key, "product.product", "search_read", {
      domain,
      fields: SHELF_PRODUCT_FIELDS,
      limit: 400,
      order: "name asc",
    });
  } catch {
    products = await odooCall(key, "product.product", "search_read", {
      domain,
      fields: SHELF_PRODUCT_FIELDS.filter((field) => field !== "public_categ_ids"),
      limit: 400,
      order: "name asc",
    });
  }
  if (!Array.isArray(products)) return { products: [], categories: [] };
  const ids = [
    ...new Set(
      products.flatMap((row) =>
        Array.isArray(row && row.public_categ_ids) ? row.public_categ_ids : [],
      ),
    ),
  ].filter((id) => typeof id === "number" && id > 0);
  let categories = [];
  if (ids.length) {
    try {
      const read = await odooCall(key, "product.public.category", "read", {
        ids,
        fields: ["id", "name"],
      });
      if (Array.isArray(read)) categories = read;
    } catch {
      categories = [];
    }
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
