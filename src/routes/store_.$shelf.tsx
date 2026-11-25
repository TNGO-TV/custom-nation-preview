import { createFileRoute, notFound } from "@tanstack/react-router";
import { StoreShelfView } from "@/components/store-pages";
import { STORE_ROBOTS_HIDDEN, storeShelfSeo } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
import { storeShelf } from "@/lib/store";
import { loadStoreCatalogue } from "@/lib/store-loader";

/** /store/<shelf>. Only the shelves in STORE_SHELVES exist; anything else is a 404. */
export const Route = createFileRoute("/store_/$shelf")({
  loader: async ({ params }) => {
    const shelf = storeShelf(params.shelf);
    if (!shelf) throw notFound();
    const { products } = await loadStoreCatalogue();
    return { shelf, products };
  },
  head: ({ loaderData }) => {
    const shelf = loaderData?.shelf;
    if (!shelf) return { meta: [{ name: "robots", content: STORE_ROBOTS_HIDDEN }] };
    const seo = storeShelfSeo(shelf);
    const path = `/store/${shelf.slug}`;
    return pageHead(seo.title, seo.description, path, {
      robots: STORE_ROBOTS_HIDDEN,
      crumbs: [
        { name: "Home", path: "/" },
        { name: "Store", path: "/store" },
        { name: shelf.label, path },
      ],
    });
  },
  component: ShelfPage,
});

function ShelfPage() {
  const { shelf, products } = Route.useLoaderData();
  return <StoreShelfView key={shelf.slug} shelf={shelf} products={products} />;
}
