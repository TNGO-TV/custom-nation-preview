import { HotspotBannerView } from "@/components/hotspot-banner";
import { Link } from "@/components/site-chrome";
import { ARC_HOME_BANNER } from "@/lib/home-brief";
import {
  asPublishedHotspotBanners,
  withSeedPins,
  type HotspotBanner,
} from "@/lib/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";

/** The homepage band is the ARC banner only; the other brand banners live on /specials. */
function bannersForHome(published: HotspotBanner[]): HotspotBanner[] {
  const arc = withSeedPins(asPublishedHotspotBanners(published)).filter(
    (banner) =>
      banner.artwork.includes("american-rifle-company-hotspot-banner") ||
      banner.slug.includes("american-rifle-company"),
  );
  return arc.length ? arc : withSeedPins([ARC_HOME_BANNER]);
}

/** Homepage ARC hotspot band — always shows artwork; pins when published. Specials CTA below. */
export function HomeArcBand() {
  const { hotspotBanners } = usePublishedContent();
  const banners = bannersForHome(hotspotBanners ?? []);
  return (
    <section className="hotspot-band home-arc-band" aria-label="Featured">
      <div className="wrap">
        {banners.map((banner) => (
          <HotspotBannerView key={banner.slug} banner={banner} />
        ))}
        <div className="home-arc-specials">
          <Link className="button red" href="/specials">
            See specials
          </Link>
        </div>
      </div>
    </section>
  );
}
