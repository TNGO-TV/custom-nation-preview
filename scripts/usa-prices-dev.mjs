/**
 * Vite-dev mirror of the Worker's D1 price list (server/catalogue-prices.ts).
 * In-memory only: rows added in dev Operations → Prices last until the dev server restarts.
 */
import {
  extendBooksPriceAllowlist,
  publicUsaPriceBody,
  shapeUsaLivePrices,
  shelfProductsFromRows,
  SHELF_KINDS,
  withShelfLabels,
} from "../src/lib/usa-live-prices.mjs";

/** @type {Map<string, { id: string, title: string, amount_cents: number, active: number, version: number, shelf: string, updated_at: string }>} */
const devPrices = new Map();

function shaperRows() {
  return [...devPrices.values()]
    .filter((row) => row.active && row.amount_cents > 0)
    .map((row) => ({
      name: row.title,
      default_code: row.id,
      list_price: row.amount_cents / 100,
      company_id: 2,
      sale_ok: true,
      categ_id: row.shelf ? [0, row.shelf.replace(/-/g, " ")] : false,
      public_categ_ids: [],
    }));
}

export async function readDevUsaPrices() {
  const rows = shaperRows();
  const shelfTiles = shelfProductsFromRows(rows);
  const tiles = extendBooksPriceAllowlist(shelfTiles);
  const body = publicUsaPriceBody(shapeUsaLivePrices(rows, tiles), tiles);
  return { status: 200, body: { ...body, items: withShelfLabels(body.items, shelfTiles) } };
}

/**
 * Staff /api/prices in dev. Same request shape as server/prices-api.ts.
 * @param {string} method
 * @param {Record<string, unknown>} body
 * @param {unknown} staff
 */
export function devPricesResult(method, body, staff) {
  if (!staff) return { status: 401, body: { error: "Staff sign-in required." } };
  if (method === "GET") {
    const prices = [...devPrices.values()].sort((a, b) => b.active - a.active || a.title.localeCompare(b.title));
    return { status: 200, body: { ok: true, currency: "ZAR", prices } };
  }
  if (method !== "POST") return { status: 405, body: { error: "Method not allowed." } };
  const action = String(body.action || "save");
  const code = String(body.code || "").trim();
  const before = devPrices.get(code);
  if (action === "deactivate" || action === "activate") {
    if (!before) return { status: 404, body: { error: "Price not found." } };
    const price = { ...before, active: action === "activate" ? 1 : 0, version: before.version + 1, updated_at: new Date().toISOString() };
    devPrices.set(code, price);
    return { status: 200, body: { ok: true, price } };
  }
  if (action !== "save") return { status: 400, body: { error: "Unknown action." } };
  if (!code || code.length > 80) return { status: 400, body: { error: "Enter a product code (up to 80 characters)." } };
  const title = body.name === undefined && before ? before.title : String(body.name || "").trim();
  if (!title || title.length > 180) return { status: 400, body: { error: "Enter a product name (up to 180 characters)." } };
  const cents =
    body.amountCents !== undefined
      ? Number(body.amountCents)
      : body.amountZar !== undefined
        ? Math.round(Number(body.amountZar) * 100)
        : before
          ? before.amount_cents
          : NaN;
  if (!Number.isFinite(cents) || cents < 0) return { status: 400, body: { error: "Enter the sales price in rand." } };
  const shelf = body.shelf === undefined && before ? before.shelf : String(body.shelf || "").trim();
  if (shelf && !SHELF_KINDS.includes(shelf)) return { status: 400, body: { error: "Unknown shelf." } };
  const active = body.active === undefined ? (before ? before.active : 1) : body.active === false ? 0 : 1;
  const price = { id: code, title, amount_cents: Math.round(cents), active, version: before ? before.version + 1 : 1, shelf, updated_at: new Date().toISOString() };
  devPrices.set(code, price);
  return { status: 200, body: { ok: true, price } };
}
