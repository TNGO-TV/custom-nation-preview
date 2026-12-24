import { createIsomorphicFn } from "@tanstack/react-start";
import type { StoreProduct, StoreSettings } from "./store";

export type StoreCatalogue = { products: StoreProduct[]; settings: StoreSettings };

/** Loaded on demand: this module is only reached through the /store loaders' dynamic imports. */
async function defaults(): Promise<StoreSettings> {
  const { STORE_DEFAULT_SETTINGS } = await import("./store");
  return { ...STORE_DEFAULT_SETTINGS };
}

async function empty(): Promise<StoreCatalogue> {
  return { products: [], settings: await defaults() };
}

async function viaApi(path: string, init?: RequestInit): Promise<Record<string, unknown> | null> {
  try {
    const response = await fetch(path, { ...init, headers: { accept: "application/json", ...(init?.headers || {}) } });
    if (!response.ok) return null;
    return (await response.json()) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function asCatalogue(body: Record<string, unknown> | null): Promise<StoreCatalogue> {
  if (!body) return empty();
  return {
    products: Array.isArray(body.products) ? (body.products as StoreProduct[]) : [],
    settings: { ...(await defaults()), ...((body.settings as StoreSettings) || {}) },
  };
}

/** Vite dev SSR has no D1 binding: ask the dev API mirror on the same server, as the signed-in staff member. */
async function devServerFetch(path: string) {
  const { getRequest } = await import("@tanstack/react-start/server");
  const request = getRequest();
  return viaApi(new URL(path, request.url).toString(), { headers: { cookie: request.headers.get("cookie") || "" } });
}

/**
 * Live products and the store settings for the /store pages. Server-rendered from D1 on the Worker;
 * in the browser, GET /api/store/products. The root route has already 404'd the public while hidden.
 */
export const loadStoreCatalogue = createIsomorphicFn()
  .server(async (): Promise<StoreCatalogue> => {
    try {
      const { storeCatalogue } = await import("../../server/store-data");
      return await storeCatalogue();
    } catch (error) {
      if (import.meta.env.DEV) return asCatalogue(await devServerFetch("/api/store/products"));
      console.error("[store] catalogue unavailable", error instanceof Error ? error.message : "unknown");
      return empty();
    }
  })
  .client(async (): Promise<StoreCatalogue> => asCatalogue(await viaApi("/api/store/products")));

/** Staff preview of a draft (Operations → Store → Preview). Null for everyone else. */
export const loadStoreDraft = createIsomorphicFn()
  .server(async (slug: string): Promise<StoreProduct | null> => {
    const { loadStaffPreview } = await import("./staff-preview");
    if (!(await loadStaffPreview())) return null;
    try {
      const { storeDraftBySlug } = await import("../../server/store-data");
      return await storeDraftBySlug(slug);
    } catch {
      if (!import.meta.env.DEV) return null;
      const body = await devServerFetch(`/api/store/products/${encodeURIComponent(slug)}?preview=1`);
      return (body?.product as StoreProduct) ?? null;
    }
  })
  .client(async (slug: string): Promise<StoreProduct | null> => {
    const body = await viaApi(`/api/store/products/${encodeURIComponent(slug)}?preview=1`);
    return (body?.product as StoreProduct) ?? null;
  });

/** One live product with its options and the products offered with it. The list of products leaves those out. */
export const loadStoreProduct = createIsomorphicFn()
  .server(async (slug: string): Promise<StoreProduct | null> => {
    try {
      const { storeProductBySlug } = await import("../../server/store-data");
      return await storeProductBySlug(slug);
    } catch (error) {
      if (import.meta.env.DEV) return ((await devServerFetch(`/api/store/products/${encodeURIComponent(slug)}`))?.product as StoreProduct) ?? null;
      console.error("[store] product unavailable", error instanceof Error ? error.message : "unknown");
      return null;
    }
  })
  .client(async (slug: string): Promise<StoreProduct | null> => ((await viaApi(`/api/store/products/${encodeURIComponent(slug)}`))?.product as StoreProduct) ?? null);
