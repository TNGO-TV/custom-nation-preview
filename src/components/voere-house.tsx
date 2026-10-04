import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HouseQuote } from "@/components/house-quote";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import { collection, type Brand } from "@/lib/catalogue";

/** Photography-first VOERE house. Published catalogue rifles when the house has no model list. */
export function VoereHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, brand.heroImage);
  const cta = sales?.cta ?? { label: "Talk to us about a VOERE", href: "/customise" };
  const models = sales?.models ?? [];
  const published = models.length
    ? []
    : collection.filter((item) => item.brandSlug === "voere" && item.name && item.image);
  const stills = models
    .filter((model) => model.image)
    .map((model) => ({ src: model.image as string, caption: model.name }));
  const galleryStills = (sales?.gallery ?? [])
    .filter((photo) => photo.src && !stills.some((still) => still.src === photo.src))
    .map((photo) => ({ src: photo.src, caption: photo.caption || "" }));

  return (
    <main id="main" className={`brand-house house-voere fit-${brandHouseFit(brand.slug)}`}>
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
          <p>{sales?.headline ?? "Tradition. Technology."}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <div className="wrap brand-house-body">
        {sales?.story?.length ? (
          <section className="brand-story">
            <h2>{sales.headline || "The rifles."}</h2>
            <div>
              {sales.story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ) : null}
        {stills.length || galleryStills.length ? (
          <HousePhotoScroller photos={[...stills, ...galleryStills]} label="VOERE" />
        ) : null}
        {models.length ? (
          <section id="the-rifles" className="house-rifles">
            <h2>{sales?.collectionTitle || "The rifles."}</h2>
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
                      VOERE
                    </p>
                    <h3>{model.name}</h3>
                    {model.line ? <p>{model.line}</p> : null}
                  </div>
                </article>
              );
            })}
          </section>
        ) : published.length ? (
          <section id="the-rifles" className="house-rifles">
            <h2>The rifles.</h2>
            {published.map((item, index) => (
              <article key={item.slug} id={item.slug} className={`house-rifle-row${index % 2 ? " house-rifle-row-flip" : ""}`}>
                <figure className={`house-still house-frame fit-${photoHouseFit(item.image)}`}>
                  <img src={item.image} alt={item.imageAlt || item.name} width={item.width} height={item.height} loading="lazy" decoding="async" />
                </figure>
                <div>
                  <p className="eyebrow">
                    <span className="red-line" />
                    VOERE
                  </p>
                  <h3>{item.name}</h3>
                  {item.description ? <p>{item.description}</p> : null}
                </div>
              </article>
            ))}
          </section>
        ) : null}
        <HouseQuote
          brandSlug={brand.slug}
          source="voere-house"
          specFamily="voere"
          models={models.length ? models.map((model) => model.name) : published.map((item) => item.name)}
          builderHref={cta.href}
          builderLabel="Build your rifle"
        />
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
