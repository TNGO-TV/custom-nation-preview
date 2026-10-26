import { ArrowRight } from "lucide-react";
import { GoCustomCardBand } from "@/components/go-custom-page";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { Link } from "@/components/site-chrome";
import { GO_CUSTOM_CARDS } from "@/lib/go-custom-cards";
import { asPublishedHotspotBanners, hotspotBannersFor, type HotspotBanner } from "@/lib/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";

/** Where each full-rifle-build hotspot leads, and the quote form (Go Custom "builds" card) under it. */
export const BUILD_LINKS: Record<string, { brand: string; href: string; card: string }> = {
  "american-rifle-company-hotspot": { brand: "American Rifle Company", href: "/brands/american-rifle-company", card: "build-arc" },
  "grayboe-hotspot": { brand: "Grayboe", href: "/brands/grayboe", card: "build-grayboe" },
  "mdt-hnt26-hotspot": { brand: "MDT HNT26", href: "/brands/mdt", card: "build-mdt-hnt26" },
  "mdt-acc-elite-hotspot": { brand: "MDT ACC Elite", href: "/brands/mdt", card: "build-mdt-acc-elite" },
  "mdt-acc-premier-hotspot": { brand: "MDT ACC Premier", href: "/brands/mdt", card: "build-mdt-acc-premier" },
};

/**
 * One hotspot banner with the full build quote form directly under it (Jonathan, 26 Oct 2026:
 * every banner gets the comprehensive quote form). Same block on Specials, the homepage and brand pages.
 */
export function BuildHotspot({
  banner,
  label = "Full build",
  brand,
  href,
  explore = true,
}: {
  banner: HotspotBanner;
  label?: string;
  brand?: string;
  href?: string;
  /** Hide "Explore …" when the banner already sits on that brand's own page. */
  explore?: boolean;
}) {
  const link = BUILD_LINKS[banner.slug] ?? { brand: banner.name, href: "/brands", card: "" };
  const card = GO_CUSTOM_CARDS.find((item) => item.id === link.card);
  const name = brand ?? link.brand;
  return (
    <div className="home-feature-hotspot">
      <HotspotBannerView banner={banner} />
      <div className="wrap home-feature-hotspot-foot">
        <span>
          {label} · {name}
        </span>
        {explore ? (
          <Link href={href ?? link.href}>
            Explore {name} <ArrowRight size={16} aria-hidden="true" />
          </Link>
        ) : null}
      </div>
      {card ? <GoCustomCardBand card={card} index={0} /> : null}
    </div>
  );
}

/** Brand pages (ARC, Grayboe, MDT): their build banners, each with the quote form under it. */
export function BrandBuildHotspots({ slugs }: { slugs: readonly string[] }) {
  const { hotspotBanners } = usePublishedContent();
  const banners = hotspotBannersFor(slugs, asPublishedHotspotBanners(hotspotBanners ?? []));
  if (!banners.length) return null;
  return (
    <section className="sp-hotspots" aria-label="Full builds">
      {banners.map((banner) => (
        <BuildHotspot key={banner.slug} banner={banner} explore={false} />
      ))}
    </section>
  );
}
