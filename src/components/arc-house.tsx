import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HouseQuote } from "@/components/house-quote";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import type { Brand } from "@/lib/catalogue";

/** Photography-first ARC house. Models from brand-sales. No SKU dump. */
export function ArcHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, brand.heroImage);
  const cta = sales?.cta ?? { label: "Build with ARC", href: "/customise" };
  const models = sales?.models ?? [];
  const stills = models.filter((model) => model.image).map((model) => ({ src: model.image as string, caption: model.name }));
  const galleryStills = (sales?.gallery ?? [])
    .filter((photo) => photo.src && !stills.some((still) => still.src === photo.src))
    .map((photo) => ({ src: photo.src, caption: photo.caption || "" }));

  return (
    <main id="main" className={`brand-house house-american-rifle-company fit-${brandHouseFit(brand.slug)}`}>
      <section className="arc-hero-band" aria-label="American Rifle Company">
        {heroSrc ? <img className="arc-hero-image" src={heroSrc} alt="American Rifle Company" fetchPriority="high" /> : null}
        <div className="arc-hero-shade" aria-hidden="true" />
        <div className="wrap arc-hero-copy">
          <img className="arc-hero-mark" src="/images/brands/american-rifle-company.png" alt={brand.name} />
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>{brand.name}</h1>
          <p>{sales?.headline || brand.description}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
      <div className="wrap brand-house-body">
        {sales?.story?.length ? (
          <section className="brand-story">
            <h2>{sales.headline || "The action and the chassis."}</h2>
            <div>
              {sales.story.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ) : null}
        {stills.length || galleryStills.length ? (
          <HousePhotoScroller photos={[...stills, ...galleryStills]} label="American Rifle Company" />
        ) : null}
        {models.length ? (
          <section id="the-rifles" className="house-rifles">
            <h2>{sales?.collectionTitle || "The action and the chassis."}</h2>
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
                      American Rifle Company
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
          source="arc-house"
          specFamily="american-rifle-company"
          models={[...models.map((model) => model.name), "Coup de Grâce"]}
          builderHref={cta.href}
          builderLabel="Build your rifle"
        />
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
