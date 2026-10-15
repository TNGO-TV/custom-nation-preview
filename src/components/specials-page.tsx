import { ArrowRight } from "lucide-react";
import { GO_CUSTOM_HERO, GoCustomCardBand, GoCustomShowcase, useGoCustomPrices } from "@/components/go-custom-page";
import { BarHeading, HouseHero, HouseNewsletter, useHashScroll } from "@/components/house-blocks";
import { HouseQuote } from "@/components/house-quote";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { SalesIndex } from "@/components/sales-template";
import { Link } from "@/components/site-chrome";
import { GO_CUSTOM_CARDS } from "@/lib/go-custom-cards";
import { asPublishedHotspotBanners, staticHotspotBanners } from "@/lib/hotspot-banner";
import { salesPage } from "@/lib/sales-page";
import { usePublishedContent } from "@/lib/use-published-content";

/** Where each full-rifle-build hotspot leads, and the quote form (Go Custom "builds" card) under it. */
const BUILD_LINKS: Record<string, { brand: string; href: string; card: string }> = {
  "american-rifle-company-hotspot": { brand: "American Rifle Company", href: "/brands/american-rifle-company", card: "build-arc" },
  "grayboe-hotspot": { brand: "Grayboe", href: "/brands/grayboe", card: "build-grayboe" },
  "mdt-hnt26-hotspot": { brand: "MDT HNT26", href: "/brands/mdt", card: "build-mdt-hnt26" },
  "mdt-acc-elite-hotspot": { brand: "MDT ACC Elite", href: "/brands/mdt", card: "build-mdt-acc-elite" },
  "mdt-acc-premier-hotspot": { brand: "MDT ACC Premier", href: "/brands/mdt", card: "build-mdt-acc-premier" },
};

/**
 * All full-rifle-build hotspots: published CMS banners first, seed artwork for any not yet published.
 * Rendered edge to edge on dark, exactly like the homepage feature hotspots (never inside a padded grid).
 */
function FullRifleBuilds() {
  const { hotspotBanners } = usePublishedContent();
  const prices = useGoCustomPrices();
  const published = asPublishedHotspotBanners(hotspotBanners ?? []);
  const banners = [...published, ...staticHotspotBanners().filter((seed) => !published.some((b) => b.slug === seed.slug))];
  if (!banners.length) return null;
  return (
    <>
      <section className="gc-intro sp-builds" aria-labelledby="sp-builds-heading">
        <BarHeading id="sp-builds-heading">FULL RIFLE BUILDS</BarHeading>
        <p>Complete rifles built around our partner chassis and stocks. Tap a hot spot on any build to see the parts, then choose your options under the build and request a quote.</p>
      </section>
      <div className="sp-hotspots" aria-label="Full rifle builds">
        {banners.map((banner) => {
          const link = BUILD_LINKS[banner.slug] ?? { brand: banner.name, href: "/brands", card: "" };
          const card = GO_CUSTOM_CARDS.find((item) => item.id === link.card);
          return (
            <div key={banner.slug} className="home-feature-hotspot">
              <HotspotBannerView banner={banner} />
              <div className="wrap home-feature-hotspot-foot">
                <span>Full build · {link.brand}</span>
                <Link href={link.href}>
                  Explore {link.brand} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
              {card ? <GoCustomCardBand card={card} index={0} price={prices ? (prices[card.id] ?? null) : undefined} /> : null}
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
      <HouseQuote
        brandSlug="specials"
        source="specials"
        specFamily="specials"
        models={["ARC", "Grayboe", "ACC Elite", "Premier Gen 2", "HNT26"]}
        builderHref="/specials#quote"
        builderLabel="Request a quote"
      />
      <HouseNewsletter />
    </main>
  );
}
