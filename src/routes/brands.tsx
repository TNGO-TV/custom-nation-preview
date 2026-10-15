import { createFileRoute } from "@tanstack/react-router";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandDirectory } from "@/components/brand-directory";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HOUSE_HERO } from "@/lib/brand-house";
import { pageHead } from "@/lib/seo";
import { BRANDS_LIVE } from "@/lib/coming-soon-gate";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

export const Route = createFileRoute("/brands")({
  head: () =>
    pageHead(
      "Brands | Custom Nation",
      "Exclusive manufacturers represented in South Africa.",
      "/brands",
      { index: BRANDS_LIVE },
    ),
  component: BrandsPage,
});

function BrandsPage() {
  return (
    <>
      <SiteHeader overlay />
      <main id="main" className="brand-house brand-index">
        <section className="hero house-hero brand-index-hero" aria-label="Exclusive manufacturers">
          <img
            className="hero-image"
            src={HOUSE_HERO}
            alt="Grayboe Halo in country"
            fetchPriority="high"
            width="1600"
            height="1067"
          />
          <div className="hero-shade" />
          <div className="hero-content wrap">
            <p className="eyebrow">
              <EyebrowPipe />
              South Africa
            </p>
            <h1>The line.</h1>
            <p>Exclusive manufacturers represented in South Africa.</p>
            <div className="actions">
              <Link className="button red" href="/customise">
                Build a rifle
              </Link>
            </div>
          </div>
        </section>
        <BrandDirectory relationship="exclusive" />
        <BrandHouseClose />
      </main>
      <SiteFooter />
    </>
  );
}
