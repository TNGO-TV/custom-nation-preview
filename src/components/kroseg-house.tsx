import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { KrosegStockBlock } from "@/components/kroseg-stock-block";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import { krosegColours, krosegHero, krosegIntro, krosegModels } from "@/lib/kroseg-house";
import type { Brand } from "@/lib/catalogue";

export function KrosegHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, krosegHero);
  const cta = sales?.cta ?? { label: "Build on a Kroseg", href: "/customise?lock=kroseg-precision" };

  return (
    <main id="main" className={`brand-house house-kroseg fit-${brandHouseFit(brand.slug)}`}>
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
          <h1>Kroseg Precision</h1>
          <p>{sales?.headline ?? "Premium carbon-fibre rifle stocks from New Zealand."}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <KrosegStockBlock />
        <section className="brand-story">
          <h2>Carbon stocks. Hardy’s sister shop.</h2>
          <div>
            {krosegIntro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section id="the-stocks" className="house-rifles">
          <h2>The stocks.</h2>
          {krosegModels.map((model, index) => (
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
                  Kroseg Precision
                </p>
                <h3>{model.name}</h3>
                <p>{model.copy}</p>
              </div>
            </article>
          ))}
        </section>

        <section className="house-rifles" id="colours">
          <h2>Colours.</h2>
          <div className="house-deals-actions" style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
            {krosegColours.map((colour) => (
              <figure key={colour.id} className={`house-still house-frame fit-${photoHouseFit(colour.image)}`} style={{ width: 160 }}>
                <img src={colour.image} alt={colour.name} />
                <figcaption>{colour.name}</figcaption>
              </figure>
            ))}
          </div>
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
