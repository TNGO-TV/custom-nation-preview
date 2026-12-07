import { createFileRoute } from "@tanstack/react-router";
import { StoreLanding } from "@/components/store-pages";

/**
 * /store — staff preview only while it is built (STAFF_PREVIEW_ONLY in coming-soon-gate.ts).
 * Loaders and heads stay in the main route bundle, so every store module is imported dynamically
 * here: nothing about the store is in the source of a public page.
 */
export const Route = createFileRoute("/store")({
  loader: async () => {
    const [{ loadStoreCatalogue }, { storeLandingHead }] = await Promise.all([import("@/lib/store-loader"), import("@/lib/store-seo")]);
    const catalogue = await loadStoreCatalogue();
    return { ...catalogue, head: storeLandingHead(catalogue.settings) };
  },
  head: ({ loaderData }) => loaderData?.head ?? { meta: [{ name: "robots", content: "noindex, nofollow" }] },
  component: StorePage,
});

function StorePage() {
  const { products, settings } = Route.useLoaderData();
  return <StoreLanding products={products} settings={settings} />;
}
