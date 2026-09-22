import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { Link } from "@/components/site-chrome";
import { youtubeId } from "@/lib/brand-editorial";
import {
  mdtChassisChooser,
  mdtHero,
  mdtProducts,
  type MdtFeatureTile,
  type MdtProduct,
} from "@/lib/mdt-house";
import type { Brand } from "@/lib/catalogue";

const PRODUCT_TABS = [
  { id: "spec", label: "Specification" },
  { id: "included", label: "What's Included" },
  { id: "order", label: "ORDER NOW" },
] as const;

type ProductTab = (typeof PRODUCT_TABS)[number]["id"];

function uniquePhotos<T extends { src?: string; image?: string }>(rows: T[], seen: Set<string>) {
  return rows.filter((row) => {
    const src = String(row.src || row.image || "");
    if (!src || seen.has(src)) return false;
    seen.add(src);
    return true;
  });
}

function QuoteCart({ product }: { product: MdtProduct }) {
  return (
    <aside className="mdt-quote-cart" aria-label={`${product.name} quote`}>
      <figure className="mdt-quote-cart-visual">
        <img src={product.cartImage} alt={product.heroAlt} />
      </figure>
      <div className="mdt-quote-cart-body">
        <p className="eyebrow">
          <span className="red-line" />
          MDT TAC
        </p>
        <h3>{product.name}</h3>
        <Link className="button red" href={product.quoteHref}>
          ORDER NOW <ArrowUpRight size={18} />
        </Link>
        <Link className="button outline" href="/customise?lock=mdt">
          Talk to us about MDT
        </Link>
      </div>
    </aside>
  );
}

function FeatureCarousel({ slides, name }: { slides: MdtFeatureTile[]; name: string }) {
  const [index, setIndex] = useState(0);
  if (!slides.length) return null;
  const slide = slides[index] || slides[0];
  return (
    <div className="mdt-feature-carousel" role="region" aria-label={`${name} features`}>
      <figure className="mdt-feature-slide">
        <img src={slide.src} alt={slide.caption} />
        <figcaption>{slide.caption}</figcaption>
      </figure>
      {slides.length > 1 ? (
        <div className="mdt-feature-nav">
          <button type="button" onClick={() => setIndex((index + slides.length - 1) % slides.length)}>
            <ArrowLeft size={16} /> Prev
          </button>
          <span>
            {index + 1} / {slides.length}
          </span>
          <button type="button" onClick={() => setIndex((index + 1) % slides.length)}>
            Next <ArrowRight size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function IncludedPanel({ product, seen }: { product: MdtProduct; seen: Set<string> }) {
  const withPhotos = uniquePhotos(
    product.included.filter((item) => item.image),
    seen,
  );
  const textOnly = product.included.filter((item) => !item.image);
  return (
    <>
      {withPhotos.length ? (
        <HousePhotoScroller
          label={`${product.name} what's included`}
          photos={withPhotos.map((item) => ({ src: item.image!, caption: item.name }))}
        />
      ) : null}
      {textOnly.length ? (
        <ul className="mdt-included-text">
          {textOnly.map((item) => (
            <li key={item.name}>{item.name}</li>
          ))}
        </ul>
      ) : null}
    </>
  );
}

function ProductTabs({ product, seen }: { product: MdtProduct; seen: Set<string> }) {
  const [tab, setTab] = useState<ProductTab>("spec");

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    const prefix = `${product.id}-`;
    if (hash.startsWith(prefix)) {
      const id = hash.slice(prefix.length);
      if (id === "spec" || id === "included" || id === "order") setTab(id);
    }
  }, [product.id]);

  function selectTab(id: ProductTab) {
    setTab(id);
    window.history.replaceState(null, "", `#${product.id}-${id}`);
  }

  return (
    <section className="house-tabs mdt-product-tabs" aria-label={`${product.name} details`}>
      <div className="house-tablist" role="tablist">
        {PRODUCT_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`tab-${product.id}-${item.id}`}
            aria-selected={tab === item.id}
            aria-controls={`panel-${product.id}-${item.id}`}
            className={tab === item.id ? "selected" : undefined}
            onClick={() => selectTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "spec" ? (
        <div
          className="house-tab-panel"
          role="tabpanel"
          id={`panel-${product.id}-spec`}
          aria-labelledby={`tab-${product.id}-spec`}
        >
          <p className="eyebrow">
            <span className="red-line" />
            Spec
          </p>
          <h3>Specifications</h3>
          <div className="mdt-spec-grid">
            {product.specs.map((group) => (
              <article key={group.title}>
                <h4>{group.title}</h4>
                <ul>
                  {group.lines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          {product.dimensionsImage && !seen.has(product.dimensionsImage) ? (
            <figure className="mdt-dimensions">
              <img src={product.dimensionsImage} alt={product.dimensionsLabel || product.name} />
              {product.dimensionsLabel ? <figcaption>{product.dimensionsLabel}</figcaption> : null}
            </figure>
          ) : null}
        </div>
      ) : null}

      {tab === "included" ? (
        <div
          className="house-tab-panel"
          role="tabpanel"
          id={`panel-${product.id}-included`}
          aria-labelledby={`tab-${product.id}-included`}
        >
          <p className="eyebrow">
            <span className="red-line" />
            Kit
          </p>
          <h3>What's Included</h3>
          <IncludedPanel product={product} seen={seen} />
        </div>
      ) : null}

      {tab === "order" ? (
        <div
          className="house-tab-panel mdt-order-panel"
          role="tabpanel"
          id={`panel-${product.id}-order`}
          aria-labelledby={`tab-${product.id}-order`}
        >
          <p className="eyebrow">
            <span className="red-line" />
            Quote
          </p>
          <h3>ORDER NOW</h3>
          <div className="house-deals-actions">
            <Link className="button red" href={product.quoteHref}>
              Request a quote <ArrowUpRight size={18} />
            </Link>
            <Link className="button outline" href="/customise?lock=mdt">
              Open the builder
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function MdtFilms({ product }: { product: MdtProduct }) {
  const embeds = product.films.flatMap((film) => {
    const id = youtubeId(film.url);
    if (!id) return [];
    return [{ ...film, id, embed: `https://www.youtube-nocookie.com/embed/${id}` }];
  });
  if (!embeds.length) return null;
  return (
    <section className="house-films mdt-product-films" aria-label={`${product.name} films`}>
      <p className="eyebrow">
        <span className="red-line" />
        From MDT
      </p>
      <h3>Films</h3>
      <div className="mdt-film-grid">
        {embeds.map((film) => (
          <article className="mdt-film" key={film.id + film.title}>
            <div className="mdt-film-frame">
              <iframe
                src={film.embed}
                title={film.title || "MDT film"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
            {film.title ? <h4>{film.title}</h4> : null}
          </article>
        ))}
      </div>
    </section>
  );
}

function MdtProductBlock({ product, seen }: { product: MdtProduct; seen: Set<string> }) {
  const lifestyle = uniquePhotos(product.lifestyle || [], seen);
  const features = uniquePhotos(product.features, seen);
  return (
    <section id={product.id} className="mdt-product">
      <div className="mdt-product-intro">
        <p className="eyebrow">
          <span className="red-line" />
          Chassis
        </p>
        <h2>{product.name}</h2>
      </div>

      {lifestyle.length ? (
        <HousePhotoScroller
          label={`${product.name} lifestyle`}
          photos={lifestyle.map((photo) => ({ src: photo.src, caption: photo.caption }))}
        />
      ) : null}

      <div className="mdt-product-stage">
        <QuoteCart product={product} />
        <FeatureCarousel slides={features} name={product.name} />
      </div>

      <ProductTabs product={product} seen={seen} />
      <MdtFilms product={product} />
    </section>
  );
}

export function MdtHouse({ brand }: { brand: Brand }) {
  const seen = useMemo(() => {
    const set = new Set<string>([mdtHero.image, mdtHero.logo]);
    for (const item of mdtChassisChooser) set.add(item.src);
    for (const product of mdtProducts) {
      set.add(product.cartImage);
      set.add(product.heroImage);
    }
    return set;
  }, []);

  return (
    <main id="main" className="brand-house house-mdt fit-cover">
      <section className="mdt-hero-band" aria-label={brand.name}>
        <img className="mdt-hero-image" src={mdtHero.image} alt="" fetchPriority="high" />
        <div className="mdt-hero-shade" aria-hidden="true" />
        <div className="wrap mdt-hero-copy">
          <img className="mdt-hero-logo" src={mdtHero.logo} alt="MDT" />
          <Link className="button red" href="/customise?lock=mdt">
            Talk to us about MDT <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <nav className="mdt-range-nav" aria-label="MDT chassis">
          <p className="eyebrow">
            <span className="red-line" />
            The chassis
          </p>
          <HousePhotoScroller
            label="MDT chassis lifestyle"
            photos={mdtChassisChooser.map((item) => ({
              src: item.src,
              caption: item.caption,
              href: item.href,
            }))}
          />
        </nav>

        {mdtProducts.map((product) => (
          <MdtProductBlock product={product} seen={seen} key={product.id} />
        ))}
      </div>

      <BrandHouseClose href="/customise?lock=mdt" label="Talk to us about MDT." />
    </main>
  );
}
