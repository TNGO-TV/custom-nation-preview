/**
 * The Custom Nation store (Figma "Store — DESIGN v1", 25 Nov 2026).
 * Shared by the Worker API (server/store-api.ts), Operations → Store and the /store pages.
 * Nothing here talks to a database or the network.
 *
 * Owner rules (Jonathan): one price per product in rand, or "Get Quote" when there is none.
 * No VAT note, no price build-up, no stock counts or labels, no licence labels, no delivery choice.
 */

import { checkBannedCopy } from "./banned-copy.ts";

/** The shelves, in Jonathan's order. The ONE list every part of the store reads. */
export const STORE_SHELVES = [
  { slug: "chassis-stocks", label: "Chassis and stocks" },
  { slug: "actions", label: "Actions" },
  { slug: "barrels", label: "Barrels" },
  { slug: "barreled-actions", label: "Barreled actions" },
  { slug: "rifles", label: "Full rifles" },
  { slug: "optics", label: "Optics" },
  { slug: "suppressors", label: "Suppressors" },
  { slug: "accessories", label: "Accessories" },
] as const;

export type StoreShelfSlug = (typeof STORE_SHELVES)[number]["slug"];
export type StoreShelf = (typeof STORE_SHELVES)[number];

const SHELF_BY_SLUG = new Map<string, StoreShelf>(STORE_SHELVES.map((shelf) => [shelf.slug, shelf]));

export function isStoreShelf(value: unknown): value is StoreShelfSlug {
  return typeof value === "string" && SHELF_BY_SLUG.has(value);
}

/** The shelf for a URL segment, or null (the route answers 404). */
export function storeShelf(slug: string | undefined | null): StoreShelf | null {
  return slug ? SHELF_BY_SLUG.get(slug) ?? null : null;
}

export function shelfLabel(slug: string): string {
  return SHELF_BY_SLUG.get(slug)?.label ?? slug;
}

/** One line under the shelf title. Plain and true: no claims about stock or licensing. */
export function shelfIntro(shelf: StoreShelf): string {
  return `${shelf.label} from the brands we carry.`;
}

export type StoreSpec = { label: string; value: string };
export type StoreImage = { src: string; alt: string };

export type StoreProduct = {
  id: string;
  slug: string;
  title: string;
  brand: string;
  shelf: StoreShelfSlug;
  /** Whole cents, ZAR. null = no fixed price: the product shows "Get Quote". */
  priceCents: number | null;
  summary: string;
  description: string;
  specs: StoreSpec[];
  images: StoreImage[];
  active: boolean;
  /** Shown in the Featured section at the top of its shelf and of /store. */
  featured: boolean;
  sort: number;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
  /** Staff only: units the store may still sell, or null when it isn't counted. Never sent to shoppers. */
  stockQty?: number | null;
  /** Staff only: true/false set on the product, null = decided by the shelf. */
  needsApproval?: boolean | null;
};

/** Shelves whose orders the team checks (licence papers) before an invoice is raised. */
const APPROVAL_SHELVES: readonly string[] = ["actions", "barrels", "barreled-actions", "rifles"];

export function storeNeedsApproval(product: { shelf: string; needsApproval?: boolean | null }): boolean {
  return product.needsApproval ?? APPROVAL_SHELVES.includes(product.shelf);
}

export type StoreSettings = {
  heroImage: string;
  heroAlt: string;
  intro: string;
  updatedAt?: string;
  updatedBy?: string;
};

export const STORE_DEFAULT_INTRO =
  "Chassis, actions, barrels, rifles, optics and parts from the brands we carry. Add to cart, submit your order and pay by EFT from your invoice.";

export const STORE_DEFAULT_SETTINGS: StoreSettings = { heroImage: "", heroAlt: "", intro: STORE_DEFAULT_INTRO };

export const STORE_LIMITS = {
  slug: 80,
  title: 120,
  brand: 60,
  summary: 280,
  description: 6000,
  specs: 30,
  specLabel: 60,
  specValue: 200,
  images: 12,
  alt: 160,
  intro: 400,
  maxStock: 100_000,
  /** R 100 000 000 */
  maxPriceCents: 10_000_000_000,
} as const;

export const STORE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isStoreSlug(value: unknown): value is string {
  return typeof value === "string" && value.length >= 2 && value.length <= STORE_LIMITS.slug && STORE_SLUG.test(value);
}

/** Lower-case, hyphenated, ASCII only. */
export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, STORE_LIMITS.slug)
    .replace(/-+$/g, "");
}

/** Uploaded photos (Operations → media) and files already in /images. Same site only. */
const UPLOAD_IMAGE = /^\/images\/uploads\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/;
const STATIC_IMAGE = /^\/images\/(?:[A-Za-z0-9_-][A-Za-z0-9 ._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9 ._-]*\.(?:jpe?g|png|webp|avif)$/;

export function isSafeStoreImage(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 300) return false;
  if (value.includes("..") || value.includes("//") || value.includes("\\")) return false;
  return UPLOAD_IMAGE.test(value) || STATIC_IMAGE.test(value);
}

/** "R 12 500". Only the one sales price, never a build-up. */
export function formatStorePrice(cents: number): string {
  const rands = Math.floor(cents / 100);
  const rest = Math.round(cents % 100);
  const whole = rands.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return rest ? `R ${whole},${String(rest).padStart(2, "0")}` : `R ${whole}`;
}

export type StorePriceView = { kind: "price"; text: string } | { kind: "quote"; text: "Get Quote" };

/** One price, or Get Quote. The only two things a shopper ever sees. */
export function storePriceView(product: Pick<StoreProduct, "priceCents">): StorePriceView {
  const cents = product.priceCents;
  if (typeof cents === "number" && Number.isFinite(cents) && cents >= 0) return { kind: "price", text: formatStorePrice(cents) };
  return { kind: "quote", text: "Get Quote" };
}

export function storeProductPath(product: { shelf: string; slug: string }): string {
  return `/store/${product.shelf}/${product.slug}`;
}

export function storeShelfPath(shelf: string): string {
  return `/store/${shelf}`;
}

export const STORE_SORTS = [
  { value: "featured", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
] as const;
export type StoreSort = (typeof STORE_SORTS)[number]["value"];

export function isStoreSort(value: unknown): value is StoreSort {
  return STORE_SORTS.some((sort) => sort.value === value);
}

/** Staff order first (Operations → Store), then newest. */
export function byFeatured(a: StoreProduct, b: StoreProduct) {
  return a.sort - b.sort || b.createdAt.localeCompare(a.createdAt) || a.title.localeCompare(b.title);
}

export function sortStoreProducts(products: readonly StoreProduct[], sort: StoreSort = "featured"): StoreProduct[] {
  const list = [...products];
  switch (sort) {
    case "newest":
      return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || byFeatured(a, b));
    case "name":
      return list.sort((a, b) => a.title.localeCompare(b.title, "en") || byFeatured(a, b));
    case "price-asc":
    case "price-desc": {
      const dir = sort === "price-asc" ? 1 : -1;
      // Get Quote items have no figure to compare, so they follow the priced ones.
      return list.sort((a, b) => {
        if (a.priceCents === null && b.priceCents === null) return byFeatured(a, b);
        if (a.priceCents === null) return 1;
        if (b.priceCents === null) return -1;
        return (a.priceCents - b.priceCents) * dir || byFeatured(a, b);
      });
    }
    default:
      return list.sort(byFeatured);
  }
}

function fold(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Instant client-side search over title, brand, shelf and specs. Every word must match. */
export function searchStoreProducts(products: readonly StoreProduct[], query: string): StoreProduct[] {
  const words = fold(query).split(/[^a-z0-9.]+/).filter(Boolean);
  if (!words.length) return [...products];
  return products.filter((product) => {
    const haystack = fold(
      [
        product.title,
        product.brand,
        shelfLabel(product.shelf),
        product.shelf.replace(/-/g, " "),
        ...product.specs.flatMap((spec) => [spec.label, spec.value]),
      ].join(" "),
    );
    return words.every((word) => haystack.includes(word));
  });
}

export type StoreFilter = { query?: string; brand?: string; shelf?: string; sort?: StoreSort };

export function filterStoreProducts(products: readonly StoreProduct[], filter: StoreFilter): StoreProduct[] {
  let list = searchStoreProducts(products, filter.query ?? "");
  if (filter.brand) list = list.filter((product) => product.brand === filter.brand);
  if (filter.shelf) list = list.filter((product) => product.shelf === filter.shelf);
  return sortStoreProducts(list, filter.sort ?? "featured");
}

export function storeBrands(products: readonly StoreProduct[]): string[] {
  return [...new Set(products.map((product) => product.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b, "en"));
}

/** Shelves in Jonathan's order, each with its products. Empty shelves are left out. */
export function groupByShelf(products: readonly StoreProduct[]) {
  return STORE_SHELVES.map((shelf) => ({ shelf, products: products.filter((product) => product.shelf === shelf.slug) })).filter(
    (group) => group.products.length > 0,
  );
}

/**
 * The shelves the public sees: only those with at least one live product, in Jonathan's order.
 * An empty shelf is not shown anywhere (strip, filter, lists) and its address is a 404.
 */
export function stockedShelves(products: readonly Pick<StoreProduct, "shelf">[]): StoreShelf[] {
  const used = new Set(products.map((product) => product.shelf));
  return STORE_SHELVES.filter((shelf) => used.has(shelf.slug));
}

/**
 * Featured products for the Featured section at the top: shelf by shelf in Jonathan's order,
 * and in the staff order inside each shelf (sort restarts on every shelf, so never sort across shelves).
 */
export function featuredProducts(products: readonly StoreProduct[]): StoreProduct[] {
  return groupByShelf(products).flatMap((group) => group.products.filter((product) => product.featured));
}

/** The shelf view: one slider per brand (Figma 636:1362). Keeps the incoming order inside each brand. */
export function groupByBrand(products: readonly StoreProduct[]) {
  const groups = new Map<string, StoreProduct[]>();
  for (const product of products) {
    const key = product.brand || "Other";
    groups.set(key, [...(groups.get(key) ?? []), product]);
  }
  return [...groups.entries()].map(([brand, items]) => ({ brand, products: items }));
}

const DAY = 24 * 60 * 60 * 1000;

/** "New in <shelf>" row: added in the last 30 days. */
export function newInLast30Days(products: readonly StoreProduct[], now = Date.now()): StoreProduct[] {
  return products.filter((product) => {
    const at = Date.parse(product.createdAt);
    return Number.isFinite(at) && now - at <= 30 * DAY;
  });
}

/** Same shelf first, then the same brand on other shelves. Never the product itself. */
export function relatedStoreProducts(product: StoreProduct, products: readonly StoreProduct[], limit = 12): StoreProduct[] {
  const others = products.filter((item) => item.id !== product.id);
  const sameShelf = sortStoreProducts(others.filter((item) => item.shelf === product.shelf));
  const sameBrand = sortStoreProducts(others.filter((item) => item.shelf !== product.shelf && item.brand === product.brand));
  return [...sameShelf, ...sameBrand].slice(0, limit);
}

/** "BRAND · SHELF" line on cards and the buy box. */
export function brandShelfLine(product: Pick<StoreProduct, "brand" | "shelf">): string {
  return [product.brand, shelfLabel(product.shelf)].filter(Boolean).join(" · ");
}

/** Copy that must never appear on a store page (owner rules + banned words). */
export const STORE_BANNED_COPY = [
  /\bby hand\b/i,
  /\bmakers\b/i,
  /price on request/i,
  /\bgrayboe\s+eagle\b/i,
  /\bVAT\b/i,
  /\bin stock\b/i,
  /\bout of stock\b/i,
  /\bstock count\b/i,
  /\blicen[cs]e required\b/i,
  /\bincl(?:uding|\.)? (?:vat|tax)\b/i,
  /\bdelivery option/i,
  // No delivery choice (owner rule): "Choose delivery or collection", "collect or deliver", "delivery / collection"…
  /\bchoose (?:a |your )?(?:delivery|collection|shipping)\b/i,
  /\b(?:deliver(?:y|ies|ed)?|ship(?:ping)?|collect(?:ion)?|pick[- ]?up|courier)\s*(?:or|\/|&|and|,)\s*(?:deliver(?:y|ies|ed)?|ship(?:ping)?|collect(?:ion)?|pick[- ]?up|courier)\b/i,
  /\b(?:delivery|shipping|collection|pick[- ]?up|courier) (?:options?|choices?|methods?)\b/i,
  /\bpay on (?:collection|delivery)\b/i,
  /\bstock\s*:?\s*\d/i,
  /\b(?:only\s+)?\d+\s+(?:left|remaining)(?![-\w])/i,
] as const;

export function bannedStoreCopy(text: string): string[] {
  return checkBannedCopy(text, "store");
}
