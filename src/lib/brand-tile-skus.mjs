/**
 * Company-2 sellable tiles for exclusive brand pages.
 * Codes are the 2026-09-26 Price List seed. Do not invent default_codes.
 * VOERE has no company-2 product — the tile stays non-Books.
 * Shared by the Worker quote API and the Vite dev quote handler.
 */

export const BRAND_TILE_SKUS = [
  {
    brandSlug: "american-rifle-company",
    label: "Xylo Chassis Rem 700 SA",
    name: "Xylo Chassis — Right Hand, Short Action Rem 700 footprint",
    defaultCode: "M12-R700SR",
    productId: 1153,
    image: "/images/brand-photography/american-rifle-company/american-rifle-company-xylo-chassis-custom-nation.jpg",
  },
  {
    brandSlug: "hardy",
    label: "Hardy Stainless Carbon Wrapped Blank",
    name: "Hardy Stainless Carbon Wrapped Blank",
    defaultCode: "HARDY-SS-CARBON-BLANK",
    productId: 1168,
  },
  {
    brandSlug: "grayboe",
    label: "Grayboe Flagstaff UMC Black",
    name: "Grayboe Flagstaff — Right Hand Universal - fits Proof Research Sendero and smaller contours Black",
    defaultCode: "FS1-UMC-BLK",
    productId: 1240,
    image: "/images/brand-photography/grayboe/flagstaff-hero.jpg",
  },
  {
    brandSlug: "international-barrels",
    label: "Ultimatum Deadline Gen 2 SA Right .223",
    name: "Ultimatum Deadline Gen 2 — Short Action - Right - .223/.308/Reg Mag - Repeater",
    defaultCode: "CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223",
    productId: 963,
  },
  {
    brandSlug: "hst-mechanik",
    label: "HST A30s Receiver DLC grey",
    name: "HST A30s Receiver (suitable for all bolt face sizes) — DLC(grey)",
    defaultCode: "CN-HST-HSTA30SRECEIVERSUITABLEFORALLBOLTFACESIZ",
    productId: 1208,
    image: "/images/brand-photography/hst-mechanik/hst-a30s-custom-nation.jpg",
  },
  {
    brandSlug: "falcon-optics",
    label: "Falcon X40i Ultra ELR 5-40x56",
    name: "Falcon X40i Ultra ELR 5-40x56 (X40iA)",
    defaultCode: "X40iA",
    productId: 2809,
  },
  {
    brandSlug: "mdt",
    label: "MDT DRT Chassis Rem 700 SA RH BLK",
    name: "MDT Chassis - DRT System - Rem 700 - SA - RH - BLK",
    defaultCode: "115750-BLK",
    productId: 2381,
    image: "/images/brands/mdt/drt/DRT-Hero-One.jpg",
  },
  {
    brandSlug: "voere",
    label: "VOERE",
    name: "",
    defaultCode: null,
    productId: null,
    status: "NO_ODOO_SKU",
  },
];

const SELLABLE = BRAND_TILE_SKUS.filter((tile) => tile.defaultCode && tile.name);
const BY_SLUG = new Map(BRAND_TILE_SKUS.map((tile) => [tile.brandSlug, tile]));
const BY_CODE = new Map(SELLABLE.map((tile) => [tile.defaultCode, tile]));

/** @param {any} slug */
export function brandTileForSlug(slug) {
  return BY_SLUG.get(slug) ?? null;
}

/** Prefer `code`, then `default_code`, then `sku`. Blank strings are ignored.
 * @param {any} row */
export function quoteLineCode(row) {
  if (!row || typeof row !== "object") return undefined;
  for (const value of [row.code, row.default_code, row.sku]) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return undefined;
}

/**
 * Keep only company-2 seed lines. Client-supplied names are replaced with the
 * Odoo product name so an invented label cannot ride on a real default_code.
 * @param {any} raw
 */
export function canonicalBrandTileLines(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const lines = [];
  for (const line of raw) {
    if (!line || typeof line !== "object") continue;
    const code = quoteLineCode(line);
    if (!code || seen.has(code)) continue;
    const tile = BY_CODE.get(code);
    if (!tile) continue;
    seen.add(code);
    const qtyRaw = line.qty;
    const qty =
      typeof qtyRaw === "number" && Number.isFinite(qtyRaw) && qtyRaw >= 1 && qtyRaw <= 99
        ? Math.round(qtyRaw)
        : 1;
    lines.push({ name: tile.name, code: tile.defaultCode, qty });
  }
  return lines;
}

/** @param {any} code */
export function brandSlugForTileCode(code) {
  return BY_CODE.get(code)?.brandSlug ?? null;
}
