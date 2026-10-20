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

/** RIG /v1/rig/search body → results. Keeps ZAR amounts only. */
/** @param {any} body */
export function normaliseRigResults(body) {
  const items = body && Array.isArray(body.results) ? body.results : [];
  /** @type {UsaSearchResult[]} */
  const results = [];
  for (const item of items) {
    const id = text(item && item.id);
    const name = text(item && item.name);
    if (!id || !name) continue;
    const price = item && item.price ? item.price : null;
    const amount = Number(price && price.amount);
    const zar = text(price && price.currency).toUpperCase() === "ZAR" && Number.isFinite(amount) && amount > 0;
    results.push({
      id: `rig:${id}`,
      source: "rig",
      name,
      brand: text(item.brand),
      category: text(item.category),
      image: publicImage(item.image),
      priceZar: zar ? Math.round(amount) : null,
      indicative: zar ? price.indicative !== false : true,
      code: id,
    });
  }
  return {
    results,
    exact: body && typeof body.exact_match === "boolean" ? body.exact_match : null,
    message: text(body && body.message),
  };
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
