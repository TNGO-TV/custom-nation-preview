import { createFileRoute, notFound } from "@tanstack/react-router";
import { StoreShelfView } from "@/components/store-pages";

/**
 * /store/<shelf>. Only the shelves in STORE_SHELVES exist; anything else is a 404.
 * Store modules load dynamically (see store.tsx): none of them is in a public page's bundle.
 */
export const Route = createFileRoute("/store_/$shelf")({
  loader: async ({ params }) => {
    const { storeShelf } = await import("@/lib/store");
    const shelf = storeShelf(params.shelf);
    if (!shelf) throw notFound();
    const [{ loadStoreCatalogue }, { storeShelfHead }] = await Promise.all([import("@/lib/store-loader"), import("@/lib/store-seo")]);
    const { products } = await loadStoreCatalogue();
    return { shelf, products, head: storeShelfHead(shelf) };
  },
  head: ({ loaderData }) => loaderData?.head ?? { meta: [{ name: "robots", content: "noindex, nofollow" }] },
  component: ShelfPage,
});

function ShelfPage() {
  const { shelf, products } = Route.useLoaderData();
  return <StoreShelfView key={shelf.slug} shelf={shelf} products={products} />;
}
