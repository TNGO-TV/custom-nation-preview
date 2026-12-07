import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";

const StoreCartPageView = lazy(() =>
  import("@/components/store-cart").then((m) => ({ default: m.StoreCartPageView })),
);

export const Route = createFileRoute("/store_/cart")({
  head: () => ({
    meta: [
      { title: "Cart | Custom Nation Store" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: function StoreCartRoute() {
    return (
      <Suspense fallback={<div className="loading-panel">Loading cart…</div>}>
        <StoreCartPageView />
      </Suspense>
    );
  },
});
