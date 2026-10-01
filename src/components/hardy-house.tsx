import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HardyStockBlock } from "@/components/hardy-stock-block";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import { hardyHybrid, hardyIntro, hardyModels } from "@/lib/hardy-house";
import type { Brand } from "@/lib/catalogue";

const rifles = [
  {
    id: "hybrid",
    name: "Hybrid",
    copy: hardyHybrid.copy[0],
    image: hardyHybrid.photos[0]?.src ?? "",
  },
  ...hardyModels,
];

export function HardyHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, brand.heroImage);
  const cta = sales?.cta ?? { label: "Build a Hardy rifle", href: "/customise?lock=hardy" };

  return (
    <main id="main" className={`brand-house house-hardy fit-${brandHouseFit(brand.slug)}`}>
      <section className="brand-cinematic">
        {heroSrc ? (
          <img className="brand-cinematic-image" src={heroSrc} alt={brand.heroAlt || brand.name} fetchPriority="high" />
        ) : null}
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>Hardy Rifles</h1>
          <p>{sales?.headline ?? "Precision-crafted hunting rifles."}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <HardyStockBlock />
        <section className="brand-story">
          <h2>Precision-crafted hunting rifles.</h2>
          <div>
            {hardyIntro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section id="the-rifles" className="house-rifles">
          <h2>The rifles.</h2>
          {rifles.map((model, index) => (
            <article
              key={model.id}
              id={model.id}
              className={`house-rifle-row${index % 2 ? " house-rifle-row-flip" : ""}`}
            >
              {model.image ? (
                <figure className={`house-still house-frame fit-${photoHouseFit(model.image)}`}>
                  <img src={model.image} alt={model.name} />
                </figure>
              ) : null}
              <div>
                <p className="eyebrow">
                  <span className="red-line" />
                  Hardy Rifle
                </p>
                <h3>{model.name}</h3>
                <p>{model.copy}</p>
              </div>
            </article>
          ))}
        </section>

        <div className="house-deals-actions">
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
