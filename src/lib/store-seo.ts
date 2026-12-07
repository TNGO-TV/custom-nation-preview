/**
 * Store SEO (milestone 1, 25 Nov 2026): titles, descriptions, canonical, OG and BreadcrumbList for
 * /store pages, built with the same pageHead() as every public page (src/lib/seo.ts).
 *
 * Kept out of src/lib/public-seo.ts on purpose: that module is in every public page's bundle, and
 * the store must not appear in public page source while it is hidden. The /store routes load this
 * module with a dynamic import inside their loaders.
 *
 * Hidden while /store is in STAFF_PREVIEW_ONLY, so every store page says noindex, nofollow.
 * No Product or Offer schema, ever: firearms are a restricted Google category and the owner forbids
 * prices in structured data. BreadcrumbList only.
 */
import { pageHead, type Crumb } from "./seo";
import type { StoreProduct, StoreSettings, StoreShelf } from "./store";

export const STORE_ROBOTS_HIDDEN = "noindex, nofollow";

export type PageSeo = { title: string; description: string };

export const STORE_SEO: PageSeo = {
  title: "Store | Custom Nation",
  description:
    "Chassis, stocks, actions, barrels, full rifles, optics, suppressors and accessories from the brands Custom Nation carries in South Africa.",
};

export function storeShelfSeo(shelf: { label: string }): PageSeo {
  return {
    title: `${shelf.label} | Custom Nation Store`.slice(0, 60),
    description: `${shelf.label} from the brands Custom Nation carries in South Africa. One rand price per item, or ask for a quote.`.slice(0, 155),
  };
}

export function storeProductSeo(product: { title: string; brand: string; summary?: string }, shelf: { label: string }): PageSeo {
  const title = `${product.title} | Custom Nation`;
  const fallback = `${product.brand} ${product.title} on the ${shelf.label.toLowerCase()} shelf at Custom Nation, South Africa.`;
  const description = (product.summary || fallback).replace(/\s+/g, " ").trim();
  return {
    title: title.length <= 60 ? title : `${product.title.slice(0, 57).trimEnd()}…`,
    description: description.length <= 155 ? description : `${description.slice(0, 154).trimEnd()}…`,
  };
}

const HOME: Crumb = { name: "Home", path: "/" };
const STORE: Crumb = { name: "Store", path: "/store" };

/** Route head for /store. */
export function storeLandingHead(settings: StoreSettings) {
  const hero = settings.heroImage;
  return pageHead(STORE_SEO.title, STORE_SEO.description, "/store", {
    robots: STORE_ROBOTS_HIDDEN,
    ...(hero ? { image: hero, imageAlt: settings.heroAlt, lcp: hero } : {}),
    crumbs: [HOME, STORE],
  });
}

/** Route head for /store/<shelf>. */
export function storeShelfHead(shelf: StoreShelf) {
  const seo = storeShelfSeo(shelf);
  const path = `/store/${shelf.slug}`;
  return pageHead(seo.title, seo.description, path, {
    robots: STORE_ROBOTS_HIDDEN,
    crumbs: [HOME, STORE, { name: shelf.label, path }],
  });
}

/** Route head for /store/<shelf>/<slug>. BreadcrumbList only: no Product or Offer schema. */
export function storeProductHead(product: StoreProduct, shelf: StoreShelf) {
  const seo = storeProductSeo(product, shelf);
  const path = `/store/${shelf.slug}/${product.slug}`;
  const image = product.images[0];
  return pageHead(seo.title, seo.description, path, {
    robots: STORE_ROBOTS_HIDDEN,
    ...(image ? { image: image.src, imageAlt: image.alt || product.title, lcp: image.src } : {}),
    crumbs: [HOME, STORE, { name: shelf.label, path: `/store/${shelf.slug}` }, { name: product.title, path }],
  });
}

/** Head for a store 404 (unknown shelf or product): still noindex. */
export const STORE_HIDDEN_HEAD = { meta: [{ name: "robots", content: STORE_ROBOTS_HIDDEN }] };

/** Route head for /store/cart (loaded dynamically so no store strings enter the main public bundle). */
export function storeCartHead() {
  return {
    meta: [
      { title: "Cart | Custom Nation Store" },
      { name: "robots", content: STORE_ROBOTS_HIDDEN },
    ],
  };
}

/** Route head for /store/checkout (loaded dynamically so no store strings enter the main public bundle). */
export function storeCheckoutHead() {
  return {
    meta: [
      { title: "Confirm Order | Custom Nation Store" },
      { name: "robots", content: STORE_ROBOTS_HIDDEN },
    ],
  };
}
