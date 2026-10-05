import { ArrowUpRight } from "lucide-react";
import { HomeArcBand } from "@/components/home-arc-band";
import { HomeBrandsBand } from "@/components/home-brands-band";
import { HomeSaUsaBand, HomeVisionBand, HomeWhyUsBand } from "@/components/home-story-bands";
import { JourneyStrip } from "@/components/journey-strip";
import { NewsSidebar } from "@/components/news-sidebar";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";

export const PUBLIC_HEADLINE = "Custom Nation. Precision rifles. South Africa.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, HST, Falcon.";

export function PublicHome() {
  return (
    <div className="public-home">
      <SiteHeader overlay />
      <main id="main">
        <section className="public-hero" aria-label="Custom Nation">
          <img
            className="public-hero-image"
            src={HOUSE_HERO}
            alt="Rifle in country"
            fetchPriority="high"
            width={1600}
            height={1067}
          />
          <div className="public-hero-shade" />
          <div className="public-hero-copy wrap">
            <h1>{PUBLIC_HEADLINE}</h1>
            <p>{PUBLIC_BRAND_LINE}</p>
            <div className="public-hero-actions">
              <Link className="button red" href="/customise">
                Build a rifle <ArrowUpRight size={18} />
              </Link>
              <Link className="button white" href="/brands">
                See the brands <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        <HomeArcBand />
        <HomeBrandsBand />
        <HomeVisionBand />
        <HomeWhyUsBand />
        <HomeSaUsaBand />
        <JourneyStrip />

        <section className="section wrap news-home">
          <NewsSidebar />
          <NewsletterSignup />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
