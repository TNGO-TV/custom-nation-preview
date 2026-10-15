import { createFileRoute } from "@tanstack/react-router";
import { SalesHotspotSlots } from "@/components/hotspot-banner";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CpqShell } from "@/components/cpq-shell";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

export const Route = createFileRoute("/sale")({
  head: () =>
    pageHead(
      "Configure the rifle | Custom Nation",
      "Configure the rifle. The price is in rand. Request a quote from Custom Nation.",
      "/sale",
      { index: !COMING_SOON_ONLY },
    ),
  component: SalePage,
});

function SalePage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="sale-page">
        <div className="wrap sale-intro">
          <p className="eyebrow">
            <EyebrowPipe />
            Sale
          </p>
          <h1>Configure the rifle.</h1>
          <p className="sale-lead">Stock, action, barrel, glass. The price is in rand. Request the quote when you are ready.</p>
        </div>
        <SalesHotspotSlots />
        <div className="wrap">
          <CpqShell />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
