import { createFileRoute } from "@tanstack/react-router";
import { IbiQuoteBuilder } from "@/components/ibi-quote-builder";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BRANDS_LIVE } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/brands_/international-barrels_/quote")({
  head: () =>
    pageHead(
      "IBI Quote: Barreled Actions, Actions and Barrels | Custom Nation",
      "Build a quote for an IBI barreled action, HMB Tactical or Deuce 2.0 action, or an IBI prefit or drop in barrel, chosen option by option.",
      "/brands/international-barrels/quote",
      { index: BRANDS_LIVE },
    ),
  component: Page,
});

function Page() {
  return (
    <>
      <SiteHeader />
      <IbiQuoteBuilder />
      <SiteFooter />
    </>
  );
}
