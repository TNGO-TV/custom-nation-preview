import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import type { Brand } from "@/lib/catalogue";

/** Selling page. One hero, short story, one photo + name + line per action, one build button. */
export function HstHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, brand.heroImage);
  const cta = sales?.cta ?? { label: "Build with an HST action", href: "/customise" };
  const models = sales?.models ?? [];

  return (
    <main id="main" className={`brand-house house-hst-mechanik fit-${brandHouseFit(brand.slug)}`}>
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
          <p>{sales?.headline ?? "We don\u2019t just talk about precision \u2014 we deliver it."}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <div className="wrap brand-house-body">
        {sales?.story?.length ? (
          <section className="brand-story">
            <h2>{sales.headline || "The actions."}</h2>
            <div>
              {sales.story.slice(0, 2).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ) : null}
        {models.length ? (
          <section id="the-rifles" className="house-rifles">
            <h2>{sales?.collectionTitle || "The actions."}</h2>
            {models.map((model, index) => (
              <article key={model.slug} id={model.slug} className={`house-rifle-row${index % 2 ? " house-rifle-row-flip" : ""}`}>
                {model.image ? (
                  <figure className={`house-still house-frame fit-${photoHouseFit(model.image)}`}>
                    <img src={model.image} alt={model.name} />
                  </figure>
                ) : null}
                <div>
                  <p className="eyebrow">
                    <span className="red-line" />
                    HST Mechanik
                  </p>
                  <h3>{model.name}</h3>
                  {model.line ? <p>{model.line}</p> : null}
                </div>
              </article>
            ))}
          </section>
        ) : null}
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
