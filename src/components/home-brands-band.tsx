import { Link } from "@/components/site-chrome";
import { homeMediaFit } from "@/lib/home-media";
import { ibiHero } from "@/lib/ibi-house";
import { KROSEG_BRAND } from "@/lib/kroseg-brand";
import { krosegHero } from "@/lib/kroseg-house";
import { mdtHero } from "@/lib/mdt-house";
import { salesFor } from "@/lib/brand-sales";

/** Public + FullHome brand tiles — 3 per line. House photos only. */
export const HOME_BRAND_TILES = [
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
    line: salesFor("international-barrels")?.headline ?? "",
    photo: ibiHero,
  },
  {
    slug: "voere",
    name: "VOERE",
    line: salesFor("voere")?.headline ?? "Tradition. Technology.",
    photo: salesFor("voere")?.heroImage ?? "/images/brands/heroes/Voere Rifles.jpeg",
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
    photo: salesFor("falcon-optics")?.heroImage ?? "",
  },
].filter((tile) => tile.photo && tile.line);

export function HomeBrandsBand() {
  return (
    <section className="home-brands-band" aria-label="Our brands">
      <div className="wrap">
        <header className="home-band-head">
          <div className="eyebrow">
            <span className="red-line" />
            OUR BRANDS
          </div>
          <h2>Our brands.</h2>
        </header>
        <div className="home-brands-grid">
          {HOME_BRAND_TILES.map((tile, index) => (
            <Link
              key={tile.slug}
              className={`home-brand-tile tile-${index}`}
              href={`/brands/${tile.slug}`}
            >
              <span className={`home-brand-photo fit-${homeMediaFit(tile.photo)}`}>
                <img src={tile.photo} alt="" width={640} height={400} loading="lazy" />
              </span>
              <h3>{tile.name}</h3>
              <p>{tile.line}</p>
            </Link>
          ))}
        </div>
        <div className="home-brands-after" aria-hidden="true" />
      </div>
    </section>
  );
}
