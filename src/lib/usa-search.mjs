/**
 * SA–USA search helpers shared by the Worker (server/usa-search-api.ts) and the dev API plugin.
 * Pure functions only: no fetch, no secrets. One rand figure at most per result; never a formula.
 */

/** @typedef {{ id: string, source: "rig"|"cn", name: string, brand: string, category: string, image: string|null, priceZar: number|null, indicative: boolean, code?: string }} UsaSearchResult */

/** @param {unknown} value */
export function text(value) {
  return typeof value === "string" ? value.trim() : "";
}

/** @param {string} q */
export function tokens(q) {
  return q
    .toLowerCase()
    .split(/[^a-z0-9.+-]+/)
    .filter((/** @type {string} */ t) => t.length > 0);
}

/** Only keep real, fetchable images. RIG's demo rows point at a placeholder host. */
/** @param {unknown} value */
export function publicImage(value) {
  const src = text(value);
  if (src.startsWith("/images/")) return src;
  if (!src.startsWith("https://")) return null;
  try {
    const host = new URL(src).hostname;
    if (host.endsWith(".local") || host === "localhost") return null;
  } catch {
    return null;
  }
  return src;
}

/** @type {Record<string, string>} */
const BRAND_NAMES = {
  mdt: "MDT",
  ibi: "IBI Precision Systems",
  hst: "HST Mechanik",
  "hst-mechanik": "HST Mechanik",
  arc: "American Rifle Company",
  "american-rifle-company": "American Rifle Company",
  grayboe: "Grayboe",
  hardy: "Hardy Rifles",
  kroseg: "Kroseg Precision",
  falcon: "Falcon Optical Systems",
  "falcon-optics": "Falcon Optical Systems",
  terminus: "Terminus Actions",
  "lone-peak": "Lone Peak Arms",
  "proof-research": "Proof Research",
  triggertech: "TriggerTech",
  "lothar-walther": "Lothar Walther",
};

/** @param {string} slug */
export function brandName(slug) {
  if (!slug) return "";
  return BRAND_NAMES[slug] || slug.replace(/-/g, " ").replace(/\b\w/g, (/** @type {string} */ c) => c.toUpperCase());
}

/** @param {unknown} value */
function titleCase(value) {
  return text(value).replace(/-/g, " ").replace(/\b\w/g, (/** @type {string} */ c) => c.toUpperCase());
}

/** @typedef {{ inStock: boolean|null, totalQuantity: number|null, distributors: number|null }} UsaStock */

/**
 * Categories Custom Nation will not price on the public site (import rules). Jonathan owns this list.
 * Matched case-insensitively against category, name and attributes. Matching rows show "Priced in your quote".
 */
export const USA_NO_PRICE_PATTERNS = [
  /\bnfa\b/i,
  /machine ?gun|select[- ]?fire|full[- ]?auto/i,
  /destructive device|grenade|explosive/i,
  /\bsbr\b|short[- ]barrel(ed)? rifle/i,
];

/** @param {string} haystack */
export function usaPriceBlocked(haystack) {
  return USA_NO_PRICE_PATTERNS.some((re) => re.test(haystack));
}

/**
 * RIG /v1/rig/search body → results.
 * ZAR amounts are kept as the figure (curated demo data). USD amounts (FD catalogue rows) are carried as
 * priceUsd and converted on the Worker with the landed-cost card — never here, never in the browser.
 * @param {any} body
 */
export function normaliseRigResults(body) {
  const items = body && Array.isArray(body.results) ? body.results : [];
  /** @type {any[]} */
  const results = [];
  for (const item of items) {
    const id = text(item && item.id);
    const name = text(item && item.name);
    if (!id || !name) continue;
    const price = item && item.price ? item.price : null;
    const amount = Number(price && price.amount);
    const currency = text(price && price.currency).toUpperCase();
    const hasAmount = Number.isFinite(amount) && amount > 0;
    const attrs = item && item.attributes && typeof item.attributes === "object" ? item.attributes : {};
    /** @type {Record<string,string>} */
    const attributes = {};
    for (const k of ["caliber", "action_type", "barrel_length", "capacity", "mpn", "upc", "gauge", "size"]) {
      const v = attrs[k];
      if (v != null && v !== "") attributes[k] = String(v);
    }
    const st = item && item.stock && typeof item.stock === "object" ? item.stock : null;
    /** @type {any} */
    const result = {
      id: `rig:${id}`,
      source: "rig",
      name,
      brand: text(item.brand),
      category: text(item.category),
      image: publicImage(item.image),
      priceZar: currency === "ZAR" && hasAmount ? Math.round(amount) : null,
      priceUsd: currency === "USD" && hasAmount ? amount : null,
      indicative: !(currency === "ZAR" && hasAmount && price.indicative === false),
      code: id,
      attributes,
    };
    if (st) {
      result.stock = {
        inStock: typeof st.in_stock === "boolean" ? st.in_stock : null,
        totalQuantity: Number.isFinite(Number(st.total_quantity)) ? Number(st.total_quantity) : null,
        distributors: Number.isFinite(Number(st.distributors)) ? Number(st.distributors) : null,
      };
    }
    if (attrs.ffl_required === true || attrs.ffl_required === "true") result.fflRequired = true;
    if (attrs.is_hazmat === true || attrs.is_hazmat === "true") result.hazmat = true;
    results.push(result);
  }
  return {
    results,
    exact: body && typeof body.exact_match === "boolean" ? body.exact_match : null,
    message: text(body && body.message),
  };
}

/**
 * Turn USD figures into the one public rand figure with the landed-cost card, and apply the import rules.
 * Mutates and returns the list. `toZar` is the Worker's rounded landed-cost conversion.
 * @param {any[]} results
 * @param {(usd: number) => number|null} toZar
 */
export function applyLandedPricing(results, toZar) {
  for (const r of results) {
    if (!r) continue;
    const hay = `${r.category || ""} ${r.name || ""} ${Object.values(r.attributes || {}).join(" ")}`;
    if (usaPriceBlocked(hay)) {
      r.priceZar = null;
      r.priceBlocked = true;
    } else if (r.priceZar == null && Number.isFinite(r.priceUsd) && r.priceUsd > 0) {
      r.priceZar = toZar(r.priceUsd);
    }
    delete r.priceUsd;
  }
  return results;
}

/** Custom Nation /api/usa/prices items → results matching every search term. */
/**
 * @param {string} q
 * @param {any[]} items
 */
export function searchCnCatalogue(q, items) {
  const terms = tokens(q);
  if (terms.length === 0 || !Array.isArray(items)) return [];
  /** @type {UsaSearchResult[]} */
  const out = [];
  for (const item of items) {
    const code = text(item && item.defaultCode);
    const name = text(item && item.label) || text(item && item.name);
    if (!name) continue;
    const brand = brandName(text(item.brandSlug));
    const hay = `${name} ${text(item.name)} ${brand} ${text(item.brandSlug)} ${code} ${text(item.category)} ${text(item.shelf)}`.toLowerCase();
    if (!terms.every((/** @type {string} */ t) => hay.includes(t))) continue;
    const price = Number(item.listPriceZar);
    out.push({
      id: `cn:${code || name}`,
      source: "cn",
      name,
      brand,
      category: text(item.category) || titleCase(item.shelf),
      image: publicImage(item.image),
      priceZar: Number.isFinite(price) && price > 0 ? Math.round(price) : null,
      indicative: true,
      code: code || undefined,
    });
    if (out.length >= 12) break;
  }
  return out;
}

/** Our own catalogue first, then the partner engine, no duplicate names. */
/**
 * @param {UsaSearchResult[]} cn
 * @param {UsaSearchResult[]} rig
 * @param {number} [limit]
 */
export function mergeUsaSearch(cn, rig, limit = 18) {
  const seen = new Set();
  /** @type {UsaSearchResult[]} */
  const results = [];
  for (const item of [...cn, ...rig]) {
    const key = `${item.brand} ${item.name}`.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    results.push(item);
    if (results.length >= limit) break;
  }
  return results;
}

/**
 * RIG /v1/rig/graph/{id} body → one centre product and its "parts that fit", grouped by role.
 * @param {any} body
 */
export function normaliseRigGraph(body) {
  const centre = body && body.centre ? normaliseRigResults({ results: [body.centre] }).results[0] || null : null;
  const branches = body && Array.isArray(body.branches) ? body.branches : [];
  /** @type {{ role: string, products: UsaSearchResult[] }[]} */
  const groups = [];
  for (const branch of branches) {
    const role = text(branch && branch.role) || text(branch && branch.category);
    const products = normaliseRigResults({ results: branch && branch.products }).results;
    if (!role || products.length === 0) continue;
    groups.push({ role, products });
  }
  return { centre, groups };
}

/**
 * RIG /v1/rig/setups body → the ids RIG picks by default, one per role.
 * @param {any} body
 */
export function rigDefaultPicks(body) {
  const setups = body && Array.isArray(body.setups) ? body.setups : [];
  const first = setups[0];
  const parts = first && Array.isArray(first.parts) ? first.parts : [];
  /** @type {Record<string, string>} */
  const picks = {};
  for (const part of parts) {
    const role = text(part && part.role);
    const id = text(part && part.product && part.product.id);
    if (role && id) picks[role] = `rig:${id}`;
  }
  return picks;
}
