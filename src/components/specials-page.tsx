import { GO_CUSTOM_HERO, GoCustomShowcase } from "@/components/go-custom-page";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { HouseQuote } from "@/components/house-quote";
import { BuildHotspot } from "@/components/build-hotspot";
import { SalesIndex } from "@/components/sales-template";
import { asPublishedHotspotBanners, staticHotspotBanners } from "@/lib/hotspot-banner";
import { salesPage } from "@/lib/sales-page";
import { usePublishedContent } from "@/lib/use-published-content";

/**
 * All full-rifle-build hotspots: published CMS banners first, seed artwork for any not yet published.
 * Rendered edge to edge on dark, exactly like the homepage feature hotspots (never inside a padded grid).
 */
function FullRifleBuilds() {
  const { hotspotBanners } = usePublishedContent();
  const published = asPublishedHotspotBanners(hotspotBanners ?? []);
  const banners = [...published, ...staticHotspotBanners().filter((seed) => !published.some((b) => b.slug === seed.slug))];
  if (!banners.length) return null;
  return (
    <>
      <section className="gc-intro sp-builds" aria-labelledby="sp-builds-heading">
        <BarHeading id="sp-builds-heading">FULL RIFLE BUILDS</BarHeading>
        <p>Complete rifles built around our partner chassis and stocks. Tap a hot spot on any build to see the parts.</p>
      </section>
      <div className="sp-hotspots" aria-label="Full rifle builds">
        {banners.map((banner) => (
          <BuildHotspot key={banner.slug} banner={banner} />
        ))}
      </div>
    </>
  );
}

/** Specials (Figma 443:476): full rifle builds, barreled action specials, then any CMS offers. */
export function SpecialsPageBody() {
  useHashScroll();
  const published = usePublishedContent();
  const layout = published.sales ?? salesPage;
  const offers = (published.specials ?? []).filter((item) => item.active !== false);
  return (
    <main id="main" className="hb-page gc-page specials-page">
      <HouseHero
        country="SALES"
        title="Specials"
        tagline="Full rifle builds and barreled actions on special"
        cta={{ label: "Request a quote", href: "#quote" }}
        image={GO_CUSTOM_HERO.specials}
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
        <GoCustomShowcase kind="specials" withHow={false} withIndex={false} />
      </div>
      {offers.length ? <SalesIndex offers={offers} layout={layout} /> : null}
      <div className="hb-quote-wrap">
        <HouseQuote
          brandSlug="specials"
          source="specials"
          specFamily="specials"
          models={["ARC", "Grayboe", "ACC Elite", "Premier Gen 2", "HNT26"]}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
      </div>
      <HouseNewsletter />
    </main>
  );
}
