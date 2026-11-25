import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { StoreProductView } from "@/components/store-pages";
import { STORE_ROBOTS_HIDDEN, storeProductSeo } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
import { isStoreSlug, storeShelf } from "@/lib/store";
import { loadStoreCatalogue, loadStoreDraft } from "@/lib/store-loader";

/**
 * /store/<shelf>/<slug>. Unknown shelf or product: 404. A product moved to another shelf: 301 to
 * its address. Staff can open a draft with ?preview=1 (Operations → Store → Preview).
 * No Product or Offer structured data (owner rule): BreadcrumbList only.
 */
export const Route = createFileRoute("/store_/$shelf_/$slug")({
  validateSearch: (search: Record<string, unknown>) => (search.preview === "1" || search.preview === 1 ? { preview: "1" as const } : {}),
  loaderDeps: ({ search }) => ({ preview: "preview" in search && search.preview === "1" }),
  loader: async ({ params, deps }) => {
    if (!storeShelf(params.shelf) || !isStoreSlug(params.slug)) throw notFound();
    const { products } = await loadStoreCatalogue();
    let product = products.find((item) => item.slug === params.slug) ?? null;
    if (!product && deps.preview) product = await loadStoreDraft(params.slug);
    if (!product) throw notFound();
    if (product.shelf !== params.shelf) {
      throw redirect({
        to: "/store/$shelf/$slug",
        params: { shelf: product.shelf, slug: product.slug },
        search: deps.preview ? { preview: "1" } : {},
        statusCode: 301,
      });
    }
    return { product, products, shelf: storeShelf(product.shelf)! };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: "robots", content: STORE_ROBOTS_HIDDEN }] };
    const { product, shelf } = loaderData;
    const seo = storeProductSeo(product, shelf);
    const path = `/store/${shelf.slug}/${product.slug}`;
    const image = product.images[0];
    return pageHead(seo.title, seo.description, path, {
      robots: STORE_ROBOTS_HIDDEN,
      ...(image ? { image: image.src, imageAlt: image.alt || product.title, lcp: image.src } : {}),
      crumbs: [
        { name: "Home", path: "/" },
        { name: "Store", path: "/store" },
        { name: shelf.label, path: `/store/${shelf.slug}` },
        { name: product.title, path },
      ],
    });
  },
  component: ProductPage,
});

function ProductPage() {
  const { product, products } = Route.useLoaderData();
  return <StoreProductView key={product.id} product={product} products={products} />;
}
