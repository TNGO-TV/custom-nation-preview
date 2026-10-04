import { ArrowUpRight } from "lucide-react";
import { HomeHotspotBanners } from "@/components/hotspot-banner";
import { JourneyStrip } from "@/components/journey-strip";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import { homeMediaFit } from "@/lib/home-media";
import { ibiHero, ibiMindset } from "@/lib/ibi-house";
import { KROSEG_BRAND } from "@/lib/kroseg-brand";
import { krosegHero } from "@/lib/kroseg-house";
import { mdtHero } from "@/lib/mdt-house";

export const PUBLIC_HEADLINE = "Custom Nation. Precision rifles. South Africa.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, HST, Falcon.";

/** House heroes already on each brand page. Falcon uses the X40i front on that page. */
const TILES = [
  {
    slug: "hardy",
    name: "Hardy",
    line: salesFor("hardy")?.headline ?? "",
    photo: salesFor("hardy")?.heroImage ?? "",
  },
  {
    slug: "grayboe",
    name: "Grayboe",
    line: "The people's riflestock.",
    photo: salesFor("grayboe")?.heroImage ?? "",
  },
  {
    slug: "kroseg",
    name: "Kroseg",
    line: KROSEG_BRAND.headline,
    photo: krosegHero,
  },
  {
    slug: "mdt",
    name: "MDT",
    line: "DRT, ACC Elite, ACC Premier GEN2, HNT26, and TIMBR CORE.",
    photo: mdtHero.image,
  },
  {
    slug: "american-rifle-company",
    name: "ARC",
    line: salesFor("american-rifle-company")?.headline ?? "",
    photo: salesFor("american-rifle-company")?.heroImage ?? "",
  },
  {
    slug: "international-barrels",
    name: "IBI",
    line: ibiMindset,
    photo: ibiHero,
  },
  {
    slug: "hst-mechanik",
    name: "HST",
    line: salesFor("hst-mechanik")?.headline ?? "",
    photo: salesFor("hst-mechanik")?.heroImage ?? "",
  },
  {
    slug: "falcon-optics",
    name: "Falcon",
    line: salesFor("falcon-optics")?.headline ?? "",
    photo: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg",
  },
].filter((tile) => tile.photo && tile.line);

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

        <HomeHotspotBanners />

        <section className="public-brands" aria-label="Brands">
          <div className="wrap">
            <div className="public-brands-grid">
              {TILES.map((tile) => (
                <Link key={tile.slug} className="public-brand" href={`/brands/${tile.slug}`}>
                  <span className={`public-brand-photo fit-${homeMediaFit(tile.photo)}`}>
                    <img src={tile.photo} alt="" width={640} height={400} />
                  </span>
                  <h2>{tile.name}</h2>
                  <p>{tile.line}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
        <JourneyStrip />
      </main>
      <SiteFooter />
    </div>
  );
}
