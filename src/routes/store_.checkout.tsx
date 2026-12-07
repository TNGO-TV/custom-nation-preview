import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";

const StoreCheckoutPageView = lazy(() =>
  import("@/components/store-cart").then((m) => ({ default: m.StoreCheckoutPageView })),
);

export const Route = createFileRoute("/store_/checkout")({
  head: () => ({
    meta: [
      { title: "Confirm Order | Custom Nation Store" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: function StoreCheckoutRoute() {
    return (
      <Suspense fallback={<div className="loading-panel">Loading checkout…</div>}>
        <StoreCheckoutPageView />
      </Suspense>
    );
  },
});
