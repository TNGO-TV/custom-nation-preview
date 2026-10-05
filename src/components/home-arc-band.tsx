import { ArrowUpRight } from "lucide-react";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { Link } from "@/components/site-chrome";
import { ARC_HOME_BANNER } from "@/lib/home-brief";
import {
  asPublishedHotspotBanners,
  type HotspotBanner,
} from "@/lib/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";

function bannersForHome(published: HotspotBanner[]): HotspotBanner[] {
  const live = asPublishedHotspotBanners(published);
  if (!live.length) return [ARC_HOME_BANNER];
  const hasArc = live.some(
    (banner) =>
      banner.artwork.includes("american-rifle-company-hotspot-banner") ||
      banner.slug.includes("american-rifle-company"),
  );
  return hasArc ? live : [ARC_HOME_BANNER, ...live];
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
            See specials <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
