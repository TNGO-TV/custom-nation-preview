import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandDirectory } from "@/components/brand-directory";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HOUSE_HERO } from "@/lib/brand-house";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

export const Route = createFileRoute("/brands")({
  head: () =>
    pageHead(
      "Brands | Custom Nation",
      "Exclusive manufacturers represented in South Africa. Associated brands sit on the same build.",
      "/brands",
      { index: !COMING_SOON_ONLY },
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
              <span className="red-line" />
              South Africa
            </p>
            <h1>The line.</h1>
            <p>Exclusive manufacturers. Associated names sit on the same Custom Nation build.</p>
            <div className="actions">
              <Link className="button red" href="/customise">
                Build a rifle <ArrowUpRight size={18} />
              </Link>
              <Link className="text-link light-link" href="/brands/associated">
                Associated brands <ArrowUpRight size={16} />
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
