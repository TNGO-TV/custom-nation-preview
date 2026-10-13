import { ArrowRight } from "lucide-react";
import { GO_CUSTOM_HERO, GoCustomShowcase } from "@/components/go-custom-page";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { SalesIndex } from "@/components/sales-template";
import { Link } from "@/components/site-chrome";
import { asPublishedHotspotBanners, staticHotspotBanners, withSeedPins } from "@/lib/hotspot-banner";
import { salesPage } from "@/lib/sales-page";
import { usePublishedContent } from "@/lib/use-published-content";

/** Where each full-rifle-build hotspot leads. */
const BUILD_LINKS: Record<string, { brand: string; href: string }> = {
  "american-rifle-company-hotspot": { brand: "American Rifle Company", href: "/brands/american-rifle-company" },
  "grayboe-hotspot": { brand: "Grayboe", href: "/brands/grayboe" },
  "mdt-hnt26-hotspot": { brand: "MDT HNT26", href: "/brands/mdt" },
  "mdt-acc-elite-hotspot": { brand: "MDT ACC Elite", href: "/brands/mdt" },
  "mdt-acc-premier-hotspot": { brand: "MDT ACC Premier", href: "/brands/mdt" },
};

/**
 * All full-rifle-build hotspots: published CMS banners first, seed artwork for any not yet published.
 * Rendered edge to edge on dark, exactly like the homepage feature hotspots (never inside a padded grid).
 */
function FullRifleBuilds() {
  const { hotspotBanners } = usePublishedContent();
  const published = withSeedPins(asPublishedHotspotBanners(hotspotBanners ?? []));
  const banners = [...published, ...staticHotspotBanners().filter((seed) => !published.some((b) => b.slug === seed.slug))];
  if (!banners.length) return null;
  return (
    <>
      <section className="gc-intro sp-builds" aria-labelledby="sp-builds-heading">
        <BarHeading id="sp-builds-heading">FULL RIFLE BUILDS</BarHeading>
        <p>Complete rifles built around our partner chassis and stocks. Tap a hot spot on any build to see the parts.</p>
      </section>
      <div className="sp-hotspots" aria-label="Full rifle builds">
        {banners.map((banner) => {
          const link = BUILD_LINKS[banner.slug] ?? { brand: banner.name, href: "/brands" };
          return (
            <div key={banner.slug} className="home-feature-hotspot">
              <HotspotBannerView banner={banner} />
              <div className="wrap home-feature-hotspot-foot">
                <span>Full build · {link.brand}</span>
                <Link href={link.href}>
                  Explore {link.brand} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          );
        })}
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
        cta={{ label: "See the specials", href: "#specials" }}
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
        <GoCustomShowcase kind="specials" withHow={false} />
      </div>
      {offers.length ? <SalesIndex offers={offers} layout={layout} /> : null}
      <HouseNewsletter />
    </main>
  );
}
