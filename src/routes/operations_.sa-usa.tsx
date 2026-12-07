import { useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/operations_/sa-usa")({
  head: () => ({
    meta: [
      { title: "Store & Prices | Custom Nation Operations" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: function OperationsSaUsaRedirect() {
    useEffect(() => {
      window.location.replace("/operations?tab=store&sub=sa-usa");
    }, []);
    return (
      <main className="loading-panel">
        <p>
          SA–USA settings moved to <a href="/operations?tab=store&sub=sa-usa">Operations → Store &amp; Prices</a>.
        </p>
      </main>
    );
  },
});
