import { createFileRoute } from "@tanstack/react-router";
import { IbiQuoteBuilder } from "@/components/ibi-quote-builder";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/brands_/international-barrels_/quote")({
  head: () =>
    pageHead(
      "IBI quote request | Custom Nation",
      "Request a quote for an IBI barrel, HMB action or Deuce rimfire. Custom Nation replies from sales@customnation.co.za. No public price.",
      "/brands/international-barrels/quote",
      {
        index: false,
        crumbs: [
          { name: "Home", path: "/" },
          { name: "Brands", path: "/brands" },
          { name: "IBI Precision Systems", path: "/brands/international-barrels" },
          { name: "Quote", path: "/brands/international-barrels/quote" },
        ],
      },
    ),
  component: QuotePage,
});

function QuotePage() {
  return (
    <>
      <SiteHeader overlay />
      <IbiQuoteBuilder />
      <SiteFooter />
    </>
  );
}
