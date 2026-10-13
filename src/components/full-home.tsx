import { HomeArcBand } from "@/components/home-arc-band";
import { HomeBrandsBand } from "@/components/home-brands-band";
import { HomeConfiguratorBand, HomeFeatureHotspots, HomeGoCustomBand, HomeSaUsaBand, HomeVisionBand, HomeWhyUsBand } from "@/components/home-story-bands";
import { JourneyStrip } from "@/components/journey-strip";
import { NewsSidebar } from "@/components/news-sidebar";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { Link, SiteHeader, SiteFooter } from "@/components/site-chrome";
import { usePublishedContent } from "@/lib/use-published-content";
import { HOUSE_HERO } from "@/lib/brand-house";

export function FullHome() {
  const { homepage: copy } = usePublishedContent();
  if (!copy)
    return (
      <>
        <SiteHeader />
        <main className="wrap">
          <h1>Page unavailable</h1>
        </main>
        <SiteFooter />
      </>
    );
  const heroLines = copy.heroBody.split("\n").filter((line) => line.length);
  return (
    <>
      <SiteHeader overlay />
      <main id="main">
        <section className="hero house-hero">
          <img
            className="hero-image"
            src={HOUSE_HERO}
            alt="Rifle in country"
            fetchPriority="high"
            width="1600"
            height="1067"
          />
          <div className="hero-shade" />
          <div className="hero-content wrap">
            <div className="eyebrow">
              <span className="red-line" />
              {copy.heroEyebrow}
            </div>
            <h1>
              {copy.heroTitleLine1}
              {copy.heroTitleLine2 ? (
                <>
                  <br />
                  {copy.heroTitleLine2}
                </>
              ) : null}
            </h1>
            {heroLines.length ? (
              <p>
                {heroLines.map((line, index) => (
                  <span key={`${index}-${line.slice(0, 12)}`}>
                    {index > 0 ? <br /> : null}
                    {line}
                  </span>
                ))}
              </p>
            ) : null}
            <div className="actions">
              <Link className="button red" href="/customise">
                Build a rifle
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
        <HomeConfiguratorBand />
        <HomeGoCustomBand />
        <HomeFeatureHotspots />

        <section className="section wrap news-home">
          <NewsSidebar />
          <NewsletterSignup />
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
