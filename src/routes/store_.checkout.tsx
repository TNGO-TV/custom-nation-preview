import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";

const StoreCheckoutPageView = lazy(() =>
  import("@/components/store-cart").then((m) => ({ default: m.StoreCheckoutPageView })),
);

export const Route = createFileRoute("/store_/checkout")({
  loader: async () => {
    const { storeCheckoutHead } = await import("@/lib/store-seo");
    return { head: storeCheckoutHead() };
  },
  head: ({ loaderData }) => loaderData?.head ?? { meta: [{ name: "robots", content: "noindex, nofollow" }] },
  component: function StoreCheckoutRoute() {
    return (
      <Suspense fallback={<div className="loading-panel">Loading…</div>}>
        <StoreCheckoutPageView />
      </Suspense>
    );
  },
});
