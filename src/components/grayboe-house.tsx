import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { GrayboeStockBlock } from "@/components/grayboe-stock-block";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import { grayboeHero, grayboeIntro, grayboeModels, grayboeUmc } from "@/lib/grayboe-house";
import type { Brand } from "@/lib/catalogue";

const stocks = [
  {
    id: "umc",
    name: grayboeUmc.title,
    copy: "Mini chassis. Fits the common actions.",
    image: grayboeUmc.image,
  },
  ...grayboeModels.map((model) => ({
    id: model.id,
    name: model.name,
    copy: model.intro,
    image: model.stills[0]?.src ?? "",
  })),
];

export function GrayboeHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, grayboeHero);
  const cta = sales?.cta ?? { label: "Build on a Grayboe", href: "/customise?lock=grayboe" };

  return (
    <main id="main" className={`brand-house house-grayboe fit-${brandHouseFit(brand.slug)}`}>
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
          <h1>{brand.name}</h1>
          <p>The people's riflestock.</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="brand-story">
          <h2>The people's riflestock.</h2>
          <div>
            {grayboeIntro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <GrayboeStockBlock />

        <section id="the-rifles" className="house-rifles">
          <h2>The stocks.</h2>
          {stocks.map((model, index) => (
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
                  Grayboe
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
