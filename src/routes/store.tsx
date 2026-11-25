import { createFileRoute } from "@tanstack/react-router";
import { StoreLanding } from "@/components/store-pages";
import { STORE_ROBOTS_HIDDEN, STORE_SEO } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";
import { loadStoreCatalogue } from "@/lib/store-loader";

/** /store — staff preview only while it is built (STAFF_PREVIEW_ONLY in coming-soon-gate.ts). */
export const Route = createFileRoute("/store")({
  loader: () => loadStoreCatalogue(),
  head: ({ loaderData }) => {
    const hero = loaderData?.settings.heroImage;
    return pageHead(STORE_SEO.title, STORE_SEO.description, "/store", {
      robots: STORE_ROBOTS_HIDDEN,
      ...(hero ? { image: hero, imageAlt: loaderData?.settings.heroAlt, lcp: hero } : {}),
      crumbs: [
        { name: "Home", path: "/" },
        { name: "Store", path: "/store" },
      ],
    });
  },
  component: StorePage,
});

function StorePage() {
  const { products, settings } = Route.useLoaderData();
  return <StoreLanding products={products} settings={settings} />;
}
