import { ArrowUpRight } from "lucide-react";
import { BrandProductLine } from "@/components/brand-product-line";
import { HardyStockBlock } from "@/components/hardy-stock-block";
import { BrandHouseClose, FilmPlayer } from "@/components/brand-editorial";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import {
  hardyClassFilms,
  hardyFactoryFilms,
  hardyHybrid,
  hardyIntro,
  hardyModels,
} from "@/lib/hardy-house";
import type { Brand } from "@/lib/catalogue";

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

        <section id="hybrid" className="house-hybrid">
          <div className="house-hybrid-copy">
            <p className="eyebrow">
              <span className="red-line" />
              {hardyHybrid.kicker}
            </p>
            <h2>{hardyHybrid.title}</h2>
            {hardyHybrid.copy.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="house-life house-hybrid-photos">
            {hardyHybrid.photos.map((photo) => (
              <figure key={photo.src}>
                <img src={photo.src} alt={photo.caption} />
                <figcaption>{photo.caption}</figcaption>
              </figure>
            ))}
          </div>
          <ul className="house-features">
            {hardyHybrid.features.map((feature) => (
              <li key={feature.title}>
                <p className="eyebrow">
                  <span className="red-line" />
                  Feature
                </p>
                <h3>{feature.title}</h3>
                <p>{feature.line}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="the-rifles" className="house-rifles">
          <h2>The rifles.</h2>
          {hardyModels.map((model, index) => (
            <article
              key={model.id}
              id={model.id}
              className={`house-rifle-row${index % 2 ? " house-rifle-row-flip" : ""}`}
            >
              <figure className={`house-still house-frame fit-${photoHouseFit(model.image)}`}>
                <img src={model.image} alt={model.name} />
              </figure>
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

        <section id="factory" className="house-films">
          <p className="eyebrow">
            <span className="red-line" />
            Palmerston North
          </p>
          <h2>Inside the factory</h2>
          <div className="library-stage">
            {hardyFactoryFilms.map((film) => (
              <FilmPlayer item={film} key={film.url} />
            ))}
          </div>
        </section>

        <section id="class-hardy" className="house-films">
          <p className="eyebrow">
            <span className="red-line" />
            With Ian Hughes
          </p>
          <h2>Class Hardy</h2>
          <div className="library-stage">
            {hardyClassFilms.map((film) => (
              <FilmPlayer item={film} key={film.url} />
            ))}
          </div>
          <div className="house-deals-actions">
            <Link className="button red" href={cta.href}>
              {cta.label} <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>
        <BrandProductLine brandSlug={brand.slug} />
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
