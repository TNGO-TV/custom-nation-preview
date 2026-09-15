import { createFileRoute } from "@tanstack/react-router";
import { LandedCostCalculator } from "@/components/landed-cost-calculator";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/calculator")({
  head: () =>
    pageHead(
      "Landed cost | Custom Nation",
      "Estimate a South African landed cost. Not a quote.",
      "/calculator",
      { index: false },
    ),
  component: CalculatorPage,
});

function CalculatorPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="usa-launch">
        <section className="wrap usa-launch-block">
          <LandedCostCalculator />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
