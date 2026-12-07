import { lazy, Suspense } from "react";
import { createFileRoute } from "@tanstack/react-router";

const OperationsShell = lazy(() =>
  import("@/components/operations/operations-shell").then((m) => ({ default: m.OperationsShell })),
);

export const Route = createFileRoute("/operations")({
  head: () => ({
    meta: [
      { title: "Operations | Custom Nation" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: function OperationsRoute() {
    return (
      <Suspense fallback={<div className="loading-panel">Loading Operations…</div>}>
        <OperationsShell />
      </Suspense>
    );
  },
});