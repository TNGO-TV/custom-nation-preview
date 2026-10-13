import { createFileRoute, redirect } from "@tanstack/react-router";

/** The IBI quote now lives on the IBI page itself (build-outs at #quote). Old links land there. */
export const Route = createFileRoute("/brands_/international-barrels_/quote")({
  beforeLoad: () => {
    throw redirect({ to: "/brands/$slug", params: { slug: "international-barrels" }, hash: "quote" });
  },
});
