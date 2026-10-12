import { createFileRoute } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { GoCustomShowcase } from "@/components/go-custom-page";
import { SalesIndex } from "@/components/sales-template";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { asPublishedHotspotBanners, staticHotspotBanners } from "@/lib/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { salesPage } from "@/lib/sales-page";

export const Route = createFileRoute("/specials")({
  head: () =>
    pageHead(
      "Current specials | Custom Nation",
      salesPage.description,
      "/specials",
      { index: !COMING_SOON_ONLY },
    ),
  component: SpecialsPage,
});

/** All full-rifle-build hotspots: published CMS banners first, seed artwork for any not yet published. */
function FullRifleBuilds() {
  const { hotspotBanners } = usePublishedContent();
  const published = asPublishedHotspotBanners(hotspotBanners ?? []);
  const banners = [...published, ...staticHotspotBanners().filter((seed) => !published.some((b) => b.slug === seed.slug))];
  if (!banners.length) return null;
  return (
    <section className="gc-intro sp-builds" aria-labelledby="sp-builds-heading">
      <BarHeading id="sp-builds-heading">FULL RIFLE BUILDS</BarHeading>
      <p>Complete rifles built around our partner chassis and stocks. Tap a hot spot on any build to see the parts.</p>
      <div className="sp-hotspots">
        {banners.map((banner) => (
          <HotspotBannerView key={banner.slug} banner={banner} />
        ))}
      </div>
    </section>
  );
}

/** Specials (Figma 443:476): full rifle builds, barreled action specials, then any CMS offers. */
function SpecialsPage() {
  useHashScroll();
  const published = usePublishedContent();
  const layout = published.sales ?? salesPage;
  const offers = (published.specials ?? []).filter((item) => item.active !== false);

  return (
    <>
      <SiteHeader overlay />
      <main id="main" className="hb-page gc-page specials-page">
        <HouseHero
          country="SALES"
          title="Specials"
          tagline="Full rifle builds and barreled actions on special"
          cta={{ label: "See the specials", href: "#specials" }}
          image={{ src: "/images/brands/heroes/IBI Precision Systems.jpeg", alt: "Custom Nation specials" }}
        />
        <nav className="hb-index gc-tabs" aria-label="Specials">
          <p>CUSTOM NATION / SPECIALS</p>
          <ul>
            <li>
              <a href="#sp-builds-heading">Full Rifle Builds</a>
            </li>
            <li>
              <a href="#specials">Barreled Action Specials</a>
            </li>
          </ul>
        </nav>
        <FullRifleBuilds />
        <div id="specials">
          <GoCustomShowcase kind="specials" withHow={false} />
        </div>
        {offers.length ? <SalesIndex offers={offers} layout={layout} /> : null}
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
