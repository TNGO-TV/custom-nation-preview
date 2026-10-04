import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HouseQuote } from "@/components/house-quote";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import type { Brand } from "@/lib/catalogue";

/** Photography-first HST house. Models from brand-sales. No SKU dump. */
export function HstHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, brand.heroImage);
  const cta = sales?.cta ?? { label: "Build with an HST action", href: "/customise" };
  const models = sales?.models ?? [];
  const stills = models
    .filter((model) => model.image)
    .map((model) => ({ src: model.image as string, caption: model.name }));
  const galleryStills = (sales?.gallery ?? [])
    .filter((photo) => photo.src && !stills.some((still) => still.src === photo.src))
    .map((photo) => ({ src: photo.src, caption: photo.caption || "" }));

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
          <p>{sales?.headline ?? "We don’t just talk about precision — we deliver it."}</p>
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
              {sales.story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ) : null}
        {stills.length || galleryStills.length ? (
          <HousePhotoScroller photos={[...stills, ...galleryStills]} label="HST Mechanik" />
        ) : null}
        {models.length ? (
          <section id="the-rifles" className="house-rifles">
            <h2>{sales?.collectionTitle || "The actions."}</h2>
            {models.map((model, index) => {
              const image = model.image;
              if (!image) return null;
              return (
                <article key={model.slug} id={model.slug} className={`house-rifle-row${index % 2 ? " house-rifle-row-flip" : ""}`}>
                  <figure className={`house-still house-frame fit-${photoHouseFit(image)}`}>
                    <img src={image} alt={model.name} />
                  </figure>
                  <div>
                    <p className="eyebrow">
                      <span className="red-line" />
                      HST Mechanik
                    </p>
                    <h3>{model.name}</h3>
                    {model.line ? <p>{model.line}</p> : null}
                  </div>
                </article>
              );
            })}
          </section>
        ) : null}
        <HouseQuote
          brandSlug={brand.slug}
          source="hst-house"
          specFamily="hst-mechanik"
          models={models.map((model) => model.name)}
          builderHref={cta.href}
          builderLabel="Build your rifle"
        />
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
