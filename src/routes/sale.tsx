import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { CpqShell } from "@/components/cpq-shell";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/sale")({
  head: () =>
    pageHead(
      "Sale | Custom Nation",
      "Sale configurator shell. Photography and descriptions follow.",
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
            <span className="red-line" />
            Custom Nation / Sale
          </p>
          <h1>Sale.</h1>
        </div>
        <div className="wrap">
          <CpqShell />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
