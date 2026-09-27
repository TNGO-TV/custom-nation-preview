// @ts-check
/**
 * Curated /usa sales prices. Seed codes only (company 2).
 * Never cost, never a public formula, never an excluded house.
 */
import { BRAND_TILE_SKUS } from "./brand-tile-skus.mjs";
import { matrixPriceSeeds } from "./builder-books-matrix.mjs";

/** @typedef {{ brandSlug: string, label: string, name: string, defaultCode: string, image?: string }} UsaSellableTile */
/** @typedef {{ brandSlug: string, label: string, name: string, defaultCode: string, listPriceZar: number, image?: string }} UsaLivePriceItem */

export const USA_LIVE_CURRENCY = "ZAR";
export const CN_PRICE_COMPANY_ID = 2;
/** Books read fields for the customer sales price. */
export const USA_TILE_PRICE_FIELDS = [
  "name",
  "default_code",
  "list_price",
  "company_id",
];

const MFT = /mission\s*first|missionfirst|\bmft\b/i;

/**
 * @param {unknown} value
 */
function textOf(value) {
  return typeof value === "string" ? value.trim() : "";
}

/**
 * @param {unknown} value
 */
function blocked(value) {
  return MFT.test(textOf(value));
}

/**
 * @param {unknown} value
 * @returns {number | null}
 */
function companyIdOf(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (
    Array.isArray(value) &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0])
  )
    return value[0];
  return null;
}

/**
 * @param {unknown} value
 */
function priceOf(value) {
  const price =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : NaN;
  if (!Number.isFinite(price) || price <= 0) return null;
  return Math.round(price * 100) / 100;
}

/**
 * Brand tiles plus builder-matrix codes that are not already a tile.
 * /usa shells stay on sellableUsaTiles(). This list is the price read.
 * VOERE and any MFT name stay off.
 */
export function booksPriceAllowlist() {
  const tiles = sellableUsaTiles();
  const seen = new Set(tiles.map((tile) => tile.defaultCode));
  /** @type {UsaSellableTile[]} */
  const extra = [];
  for (const seed of matrixPriceSeeds()) {
    const code = textOf(seed && seed.defaultCode);
    const name = textOf(seed && seed.name);
    const label = textOf(seed && seed.label) || name;
    const brandSlug = textOf(seed && seed.brandSlug);
    if (!code || !name || seen.has(code)) continue;
    if (blocked(brandSlug) || blocked(label) || blocked(name) || blocked(code))
      continue;
    seen.add(code);
    extra.push({ brandSlug, label, name, defaultCode: code });
  }
  return tiles.concat(extra);
}

/** Sellable brand tiles with a company-2 default_code. VOERE and any MFT name stay off. */
export function sellableUsaTiles() {
  /** @type {UsaSellableTile[]} */
  const out = [];
  for (const tile of BRAND_TILE_SKUS) {
    const code = textOf(tile && tile.defaultCode);
    const name = textOf(tile && tile.name);
    if (!code || !name) continue;
    const brandSlug = textOf(tile.brandSlug);
    const label = textOf(tile.label);
    if (blocked(brandSlug) || blocked(label) || blocked(name) || blocked(code))
      continue;
    /** @type {UsaSellableTile} */
    const item = { brandSlug, label, name, defaultCode: code };
    const image = textOf(tile.image);
    if (image.startsWith("/images/")) item.image = image;
    out.push(item);
  }
  return out;
}

/**
 * Keep Books rows that match a seeded code, company 2, and a positive list_price.
 * Drops every other code, other companies, missing prices, and MFT names.
 * @param {unknown} rows
 * @returns {UsaLivePriceItem[]}
 */
export function shapeUsaLivePrices(rows) {
  if (!Array.isArray(rows)) return [];
  const tiles = booksPriceAllowlist();
  /** @type {Map<string, UsaSellableTile>} */
  const byCode = new Map(tiles.map((tile) => [tile.defaultCode, tile]));
  /** @type {Map<string, UsaLivePriceItem>} */
  const found = new Map();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = /** @type {Record<string, unknown>} */ (row);
    const code = textOf(record.default_code);
    if (!code || found.has(code)) continue;
    const tile = byCode.get(code);
    if (!tile) continue;
    if (companyIdOf(record.company_id) !== CN_PRICE_COMPANY_ID) continue;
    const odooName = textOf(record.name);
    const name = odooName || tile.name;
    if (
      blocked(name) ||
      blocked(code) ||
      blocked(tile.label) ||
      blocked(tile.brandSlug) ||
      blocked(tile.name)
    )
      continue;
    const listPriceZar = priceOf(record.list_price);
    if (listPriceZar == null) continue;
    /** @type {UsaLivePriceItem} */
    const item = {
      brandSlug: tile.brandSlug,
      label: tile.label,
      name,
      defaultCode: tile.defaultCode,
      listPriceZar,
    };
    if (tile.image) item.image = tile.image;
    found.set(code, item);
  }
  return tiles.flatMap((tile) => {
    const item = found.get(tile.defaultCode);
    return item ? [item] : [];
  });
}

/**
 * Same-origin public JSON. Seed, price, and MFT checks still apply.
 * @param {unknown} items
 * @returns {UsaLivePriceItem[]}
 */
export function shapePublicUsaPriceItems(items) {
  if (!Array.isArray(items)) return [];
  return shapeUsaLivePrices(
    items.map((item) => {
      const record =
        item && typeof item === "object"
          ? /** @type {Record<string, unknown>} */ (item)
          : {};
      return {
        name: record.name,
        default_code: record.defaultCode || record.default_code,
        list_price: record.listPriceZar ?? record.list_price,
        company_id: CN_PRICE_COMPANY_ID,
      };
    }),
  );
}

/**
 * @param {UsaLivePriceItem} item
 */
function toPublicItem(item) {
  /** @type {{ name: string, defaultCode: string, listPriceZar: number, label: string, brandSlug: string, image?: string }} */
  const row = {
    name: item.name,
    defaultCode: item.defaultCode,
    listPriceZar: item.listPriceZar,
    label: item.label,
    brandSlug: item.brandSlug,
  };
  if (item.image) row.image = item.image;
  return row;
}

/**
 * Customer payload: name, code, ZAR sales price, label, optional house image.
 * @param {unknown} items
 */
export function publicUsaPriceBody(items) {
  const safe = shapePublicUsaPriceItems(items);
  return {
    ok: true,
    currency: USA_LIVE_CURRENCY,
    companyId: CN_PRICE_COMPANY_ID,
    items: safe.map(toPublicItem),
  };
}

export function publicUsaPriceFailure() {
  return {
    ok: false,
    currency: USA_LIVE_CURRENCY,
    items: [],
    error: "Live prices are unavailable.",
  };
}

/**
 * One product shell per seeded tile. Live list_price fills the price slot.
 * Missing Books data leaves the slot empty — never a stand-in figure.
 * @param {unknown} liveItems
 * @returns {Array<UsaSellableTile & { listPriceZar: number | null }>}
 */
export function usaProductShells(liveItems) {
  /** @type {Map<string, UsaLivePriceItem>} */
  const priced = new Map();
  for (const item of shapePublicUsaPriceItems(liveItems)) {
    priced.set(item.defaultCode, item);
  }
  return sellableUsaTiles().map((tile) => {
    const live = priced.get(tile.defaultCode);
    /** @type {UsaSellableTile & { listPriceZar: number | null }} */
    const shell = {
      brandSlug: tile.brandSlug,
      label: tile.label,
      name: live?.name || tile.name,
      defaultCode: tile.defaultCode,
      listPriceZar: live ? live.listPriceZar : null,
    };
    if (tile.image) shell.image = tile.image;
    return shell;
  });
}
