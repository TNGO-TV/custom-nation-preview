/** SSR reads for the /store pages on the Worker (env.DB). The pages never call /_serverFn. */
import { env } from "cloudflare:workers";
import { listStoreProducts, readStoreSettings, storeProductPage } from "./store-api";

export async function storeCatalogue() {
  const [products, settings] = await Promise.all([listStoreProducts(env.DB), readStoreSettings(env.DB)]);
  return { products, settings };
}

/** Staff "Preview" from Operations → Store: one product, draft or live. */
export async function storeDraftBySlug(slug: string) {
  return storeProductPage(env.DB, slug, true);
}

/** One live product with its options and the products offered with it. */
export async function storeProductBySlug(slug: string) {
  return storeProductPage(env.DB, slug);
}
