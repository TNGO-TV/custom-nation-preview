import { useEffect, useState } from "react";
import { useClientSession } from "@/components/client-auth";
import { ArrowUpRight } from "lucide-react";
import { BrandProductLine } from "@/components/brand-product-line";
import { MdtChassisBlock } from "@/components/mdt-chassis-block";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { Link } from "@/components/site-chrome";
import { youtubeId } from "@/lib/brand-editorial";
import {
  mdtChassisChooser,
  mdtHero,
  mdtProducts,
  type MdtProduct,
} from "@/lib/mdt-house";
import type { Brand } from "@/lib/catalogue";

const PRODUCT_TABS = [
  { id: "spec", label: "Specification" },
  { id: "included", label: "What's Included" },
  { id: "order", label: "ORDER NOW" },
] as const;

type ProductTab = (typeof PRODUCT_TABS)[number]["id"];


function OrderQuoteActions({ product }: { product: MdtProduct }) {
  const { user } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  return (
    <div className="house-deals-actions">
      {signedIn ? (
        <Link className="button red" href={product.quoteHref}>
          Request a quote <ArrowUpRight size={18} />
        </Link>
      ) : (
        <>
          <button type="button" className="button red" disabled title="Register and sign in to request a quote">
            Request a quote <ArrowUpRight size={18} />
          </button>
          <p className="field-help">Prices stay visible. <Link href="/account">Sign in</Link> to request a quote.</p>
        </>
      )}
      <Link className="button outline" href="/customise?lock=mdt">
        Open the builder
      </Link>
    </div>
  );
}

function QuoteCart({ product }: { product: MdtProduct }) {
  const { user } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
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
        {signedIn ? (
          <Link className="button red" href={product.quoteHref}>
            ORDER NOW <ArrowUpRight size={18} />
          </Link>
        ) : (
          <>
            <button type="button" className="button red" disabled title="Register and sign in to request a quote">
              ORDER NOW <ArrowUpRight size={18} />
            </button>
            <p className="field-help">Prices stay visible. <Link href="/account">Sign in</Link> to request a quote.</p>
          </>
        )}
        <Link className="button outline" href="/customise?lock=mdt">
          Talk to us about MDT
        </Link>
      </div>
    </aside>
  );
}

function FeatureTiles({ product }: { product: MdtProduct }) {
  return (
    <div className="mdt-feature-scroller" role="region" aria-label={`${product.name} features`}>
      <div className="mdt-feature-track">
        {product.features.map((tile) => (
          <figure className="mdt-feature-tile" key={tile.caption}>
            <div className="mdt-feature-photo">
              <img src={tile.src} alt={tile.caption} loading="lazy" decoding="async" />
            </div>
            <figcaption>{tile.caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

function IncludedPanel({ product }: { product: MdtProduct }) {
  const withPhotos = product.included.filter((item) => item.image);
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

function ProductTabs({ product }: { product: MdtProduct }) {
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
          {product.dimensionsImage ? (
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
          <h3>What's Included</h3>
          <IncludedPanel product={product} />
        </div>
      ) : null}

      {tab === "order" ? (
        <div
          className="house-tab-panel mdt-order-panel"
          role="tabpanel"
          id={`panel-${product.id}-order`}
          aria-labelledby={`tab-${product.id}-order`}
        >
          <h3>ORDER NOW</h3>
          <OrderQuoteActions product={product} />
        </div>
      ) : null}
    </section>
  );
}

/** Real YouTube embeds — never empty black rectangles. */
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

function MdtProductBlock({ product }: { product: MdtProduct }) {
  return (
    <section id={product.id} className="mdt-product">
      {/* short product name only — ALL THE COPY GONE on photo/story bands */}
      <div className="mdt-product-intro">
        <h2>{product.name}</h2>
      </div>

      {product.lifestyle?.length ? (
        <HousePhotoScroller
          label={`${product.name} lifestyle`}
          photos={product.lifestyle.map((photo) => ({ src: photo.src, caption: photo.caption }))}
        />
      ) : null}

      <div className="mdt-product-stage">
        <QuoteCart product={product} />
        <FeatureTiles product={product} />
      </div>

      <ProductTabs product={product} />
      <MdtFilms product={product} />
    </section>
  );
}

export function MdtHouse({ brand }: { brand: Brand }) {
  return (
    <main id="main" className="brand-house house-mdt fit-cover">
      {/* Tight Hero One — logo + copy on photography; no white mile */}
      {/* Jonathan HARD: photography-only hero — mark + short CTA; no heading/copy on photo */}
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
          <HousePhotoScroller
            label="MDT chassis lifestyle"
            photos={mdtChassisChooser.map((item) => ({
              src: item.src,
              caption: item.caption,
              href: item.href,
            }))}
          />
        </nav>

        <MdtChassisBlock />

        {mdtProducts.map((product) => (
          <MdtProductBlock product={product} key={product.id} />
        ))}
        <BrandProductLine brandSlug={brand.slug} />
      </div>

      <BrandHouseClose href="/customise?lock=mdt" label="Talk to us about MDT." />
    </main>
  );
}
