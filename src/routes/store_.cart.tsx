import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";

const StoreCartPageView = lazy(() =>
  import("@/components/store-cart").then((m) => ({ default: m.StoreCartPageView })),
);

export const Route = createFileRoute("/store_/cart")({
  loader: async () => {
    const { storeCartHead } = await import("@/lib/store-seo");
    return { head: storeCartHead() };
  },
  head: ({ loaderData }) => loaderData?.head ?? { meta: [{ name: "robots", content: "noindex, nofollow" }] },
  component: function StoreCartRoute() {
    return (
      <Suspense fallback={<div className="loading-panel">Loading…</div>}>
        <StoreCartPageView />
      </Suspense>
    );
  },
});
