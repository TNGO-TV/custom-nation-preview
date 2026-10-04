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
 * Keep Books rows that match the allowlist, company 2, and a positive list_price.
 * Drops every other code, other companies, missing prices, and MFT names.
 * Pass tiles to include shelf products. The default stays the static seed.
 * @param {unknown} rows
 * @param {unknown=} [tiles]
 * @returns {UsaLivePriceItem[]}
 */
export function shapeUsaLivePrices(rows, tiles = booksPriceAllowlist()) {
  if (!Array.isArray(rows) || !Array.isArray(tiles)) return [];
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
 * @param {unknown=} [tiles]
 * @returns {UsaLivePriceItem[]}
 */
export function shapePublicUsaPriceItems(items, tiles) {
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
    tiles,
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
 * @param {unknown=} [tiles]
 */
export function publicUsaPriceBody(items, tiles) {
  const safe = shapePublicUsaPriceItems(items, tiles);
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

/** Shelves a new company-2 product can land on. Go Custom is actions, barrels, and barreled actions. */
export const SHELF_KINDS = [
  "actions",
  "barrels",
  "barreled-actions",
  "optics",
  "suppressors",
  "triggers",
];

/** @type {Record<string, string>} */
const SHELF_CATEGORY_LABEL = {
  actions: "Actions",
  barrels: "Barrels",
  "barreled-actions": "Barreled actions",
  optics: "Optics",
  suppressors: "Suppressors",
  triggers: "Triggers",
};

/**
 * Company-2 product read for shelves. Sales price and category only.
 * Never cost. public_categ_ids is the eCommerce category.
 */
export const SHELF_PRODUCT_FIELDS = [
  "name",
  "default_code",
  "list_price",
  "company_id",
  "sale_ok",
  "categ_id",
  "public_categ_ids",
];

/**
 * Map an Odoo category label onto a shelf.
 * Barreled/barrelled wins over the words action and barrel.
 * @param {unknown} value
 * @returns {"actions"|"barrels"|"barreled-actions"|"optics"|"suppressors"|"triggers"|null}
 */
export function shelfKindForCategory(value) {
  const label = textOf(value).toLowerCase();
  if (!label) return null;
  if (/barrelled|barreled/.test(label)) return "barreled-actions";
  if (/\btriggers?\b/.test(label) || /get triggered/.test(label)) return "triggers";
  if (/suppressor|silencer|\bcans?\b/.test(label)) return "suppressors";
  if (/\boptics?\b|\bscope\b|\bglass\b/.test(label)) return "optics";
  if (/\bbarrels?\b/.test(label)) return "barrels";
  if (/\bactions?\b/.test(label)) return "actions";
  return null;
}

/**
 * @param {unknown} value
 */
export function shelfSpecFamily(value) {
  const family = textOf(value);
  return SHELF_KINDS.includes(family) ? family : "";
}

/**
 * @param {unknown} categories
 * @returns {Map<number, string>}
 */
function publicCategoryNames(categories) {
  /** @type {Map<number, string>} */
  const names = new Map();
  if (!Array.isArray(categories)) return names;
  for (const row of categories) {
    if (!row || typeof row !== "object") continue;
    const record = /** @type {Record<string, unknown>} */ (row);
    const id = typeof record.id === "number" ? record.id : null;
    const name = textOf(record.name);
    if (id != null && name) names.set(id, name);
  }
  return names;
}

/**
 * Saleable company-2 products for the shelves.
 * Staff add a card in Odoo on company Custom Nation: Can be Sold, a positive
 * list_price, an internal reference, and an eCommerce category (public_categ_ids)
 * named Actions, Barrels, Barreled Actions, Optics, Suppressors, or Triggers.
 * No eCommerce assignment means the product stays off every shelf. The internal
 * product category and the product name are not a shelf. Changing list_price
 * changes the card. catalogue-data.json is not required. The card is a quote,
 * not a checkout.
 * @param {unknown} rows
 * @param {unknown} [categories]
 */
export function shelfProductsFromOdoo(rows, categories) {
  if (!Array.isArray(rows)) return [];
  const names = publicCategoryNames(categories);
  /** @type {Array<UsaSellableTile & { listPriceZar: number, shelf: string, category: string }>} */
  const out = [];
  const seen = new Set();
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = /** @type {Record<string, unknown>} */ (row);
    if (record.sale_ok !== true) continue;
    if (companyIdOf(record.company_id) !== CN_PRICE_COMPANY_ID) continue;
    const code = textOf(record.default_code);
    const name = textOf(record.name);
    if (!code || !name || seen.has(code)) continue;
    if (blocked(name) || blocked(code)) continue;
    const listPriceZar = priceOf(record.list_price);
    if (listPriceZar == null) continue;
    const publicIds = Array.isArray(record.public_categ_ids)
      ? record.public_categ_ids
      : [];
    /** @type {string[]} */
    const publicLabels = [];
    for (const id of publicIds) {
      if (typeof id !== "number") continue;
      const label = names.get(id);
      if (label) publicLabels.push(label);
    }
    let shelf = null;
    // eCommerce category assignment only. An empty public_categ_ids stays off
    // the shelf even when categ_id (internal) is named Barrel or Action.
    if (publicLabels.length) {
      for (const label of publicLabels) {
        if (blocked(label)) {
          shelf = null;
          break;
        }
        const kind = shelfKindForCategory(label);
        if (kind) {
          shelf = kind;
          break;
        }
      }
    }
    if (!shelf || !SHELF_KINDS.includes(shelf)) continue;
    seen.add(code);
    out.push({
      brandSlug: "",
      label: name,
      name,
      defaultCode: code,
      listPriceZar,
      shelf,
      category: SHELF_CATEGORY_LABEL[shelf],
    });
  }
  return out;
}

/**
 * Static price seeds plus new shelf products. Existing codes stay first and are not duplicated.
 * @param {unknown} extra
 */
export function extendBooksPriceAllowlist(extra) {
  const base = booksPriceAllowlist();
  const seen = new Set(base.map((tile) => tile.defaultCode));
  /** @type {UsaSellableTile[]} */
  const added = [];
  const rows = Array.isArray(extra) ? extra : [];
  for (const tile of rows) {
    if (!tile || typeof tile !== "object") continue;
    const record = /** @type {Record<string, unknown>} */ (tile);
    const code = textOf(record.defaultCode || record.default_code);
    const name = textOf(record.name);
    const label = textOf(record.label) || name;
    const brandSlug = textOf(record.brandSlug || record.brand_slug);
    if (!code || !name || seen.has(code)) continue;
    if (blocked(brandSlug) || blocked(label) || blocked(name) || blocked(code)) continue;
    seen.add(code);
    added.push({ brandSlug, label, name, defaultCode: code });
  }
  return base.concat(added);
}

/**
 * Tag price rows that belong on a shelf. Curated rows without a category are unchanged.
 * @param {unknown} items
 * @param {unknown} shelfTiles
 */
export function withShelfLabels(items, shelfTiles) {
  if (!Array.isArray(items)) return [];
  /** @type {Map<string, { shelf: string, category: string }>} */
  const byCode = new Map();
  if (Array.isArray(shelfTiles)) {
    for (const tile of shelfTiles) {
      if (!tile || typeof tile !== "object") continue;
      const record = /** @type {Record<string, unknown>} */ (tile);
      const code = textOf(record.defaultCode || record.default_code);
      const shelf = textOf(record.shelf);
      const category = textOf(record.category);
      if (!code || !SHELF_KINDS.includes(shelf)) continue;
      byCode.set(code, { shelf, category: category || SHELF_CATEGORY_LABEL[shelf] });
    }
  }
  return items.map((item) => {
    if (!item || typeof item !== "object") return item;
    const record = /** @type {Record<string, unknown>} */ (item);
    const code = textOf(record.defaultCode || record.default_code);
    const shelf = byCode.get(code);
    if (!shelf) return item;
    return { ...record, shelf: shelf.shelf, category: shelf.category };
  });
}

/**
 * One quote line for a shelf card. The code does not have to be a static seed.
 * Qty stays 1. No checkout payload.
 * @param {unknown} raw
 * @returns {{ name: string, code: string, qty: 1 } | null}
 */
export function canonicalShelfQuoteLine(raw) {
  if (!Array.isArray(raw) || raw.length !== 1) return null;
  const line = raw[0];
  if (!line || typeof line !== "object") return null;
  const record = /** @type {Record<string, unknown>} */ (line);
  const code = textOf(record.code || record.default_code || record.sku);
  const name = textOf(record.name);
  if (!code || !name || code.length > 80 || name.length > 180) return null;
  if (/[\r\n]/.test(code) || /[\r\n]/.test(name)) return null;
  if (blocked(code) || blocked(name)) return null;
  return { name, code, qty: 1 };
}
