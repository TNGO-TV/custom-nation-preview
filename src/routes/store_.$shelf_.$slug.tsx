import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { StoreProductView } from "@/components/store-pages";

/**
 * /store/<shelf>/<slug>. Unknown shelf or product: 404. A product moved to another shelf: 301 to
 * its address. Staff can open a draft with ?preview=1 (Operations → Store → Preview).
 * No Product or Offer structured data (owner rule): BreadcrumbList only.
 *
 * The search is passed through unchanged, so the router never rewrites the address: a public
 * request with ?preview=… gets the same plain 404 as any other store address (no redirect hop).
 * Store modules load dynamically (see store.tsx).
 */
export const Route = createFileRoute("/store_/$shelf_/$slug")({
  validateSearch: (search: Record<string, unknown>): { preview?: unknown } => search,
  loaderDeps: ({ search }) => ({ preview: search.preview === 1 || search.preview === "1" }),
  loader: async ({ params, deps }) => {
    const { isStoreSlug, storeShelf } = await import("@/lib/store");
    if (!storeShelf(params.shelf) || !isStoreSlug(params.slug)) throw notFound();
    const [{ loadStoreCatalogue, loadStoreDraft, loadStoreProduct }, { storeProductHead }] = await Promise.all([import("@/lib/store-loader"), import("@/lib/store-seo")]);
    const [{ products }, live] = await Promise.all([loadStoreCatalogue(), loadStoreProduct(params.slug)]);
    let product = live;
    if (!product && deps.preview) product = await loadStoreDraft(params.slug);
    if (!product) throw notFound();
    const shelf = storeShelf(product.shelf);
    if (!shelf) throw notFound();
    if (product.shelf !== params.shelf) {
      throw redirect({
        to: "/store/$shelf/$slug",
        params: { shelf: product.shelf, slug: product.slug },
        search: deps.preview ? { preview: 1 } : {},
        statusCode: 301,
      });
    }
    return { product, products, shelf, head: storeProductHead(product, shelf) };
  },
  head: ({ loaderData }) => loaderData?.head ?? { meta: [{ name: "robots", content: "noindex, nofollow" }] },
  component: ProductPage,
});

function ProductPage() {
  const { product, products } = Route.useLoaderData();
  return <StoreProductView key={product.id} product={product} products={products} />;
}
