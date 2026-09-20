import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose, FilmPlayer } from "@/components/brand-editorial";
import { Link } from "@/components/site-chrome";
import { mdtFounded, mdtHero, mdtMindset, mdtProducts, type MdtProduct } from "@/lib/mdt-house";
import type { Brand } from "@/lib/catalogue";

const PRODUCT_TABS = [
  { id: "spec", label: "Specification" },
  { id: "included", label: "What's Included" },
  { id: "order", label: "ORDER NOW" },
] as const;

type ProductTab = (typeof PRODUCT_TABS)[number]["id"];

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
        <p>{product.cartLine}</p>
        <p className="mdt-quote-note">South African selling prices are quoted here. No on-site checkout.</p>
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
          <ul className="mdt-included">
            {product.included.map((item) => (
              <li key={item.name}>
                {item.image ? (
                  <figure>
                    <img src={item.image} alt={item.name} loading="lazy" decoding="async" />
                    <figcaption>{item.name}</figcaption>
                  </figure>
                ) : (
                  <span>{item.name}</span>
                )}
              </li>
            ))}
          </ul>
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
          <p>
            Custom Nation quotes MDT in South Africa from the book we hold. Tell us the action inlet and colour —
            we build the quote. No on-site checkout.
          </p>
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

function MdtProductBlock({ product }: { product: MdtProduct }) {
  return (
    <section id={product.id} className="mdt-product">
      <div className="mdt-product-intro">
        <p className="eyebrow">
          <span className="red-line" />
          {product.kicker}
        </p>
        <h2>{product.name}</h2>
        <p className="mdt-product-headline">{product.headline}</p>
        {product.story.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      {product.lifestyle?.length ? (
        <div className="house-life mdt-lifestyle">
          {product.lifestyle.map((photo) => (
            <figure key={photo.src}>
              <img src={photo.src} alt={photo.caption} loading="lazy" decoding="async" />
            </figure>
          ))}
        </div>
      ) : null}

      <div className="mdt-product-stage">
        <QuoteCart product={product} />
        <FeatureTiles product={product} />
      </div>

      <ProductTabs product={product} />

      <section className="house-films mdt-product-films" aria-label={`${product.name} films`}>
        <p className="eyebrow">
          <span className="red-line" />
          From MDT
        </p>
        <h3>Films</h3>
        <div className="library-stage">
          {product.films.map((film) => (
            <FilmPlayer item={{ title: film.title, url: film.url, description: "" }} key={film.url + film.title} />
          ))}
        </div>
      </section>
    </section>
  );
}

export function MdtHouse({ brand }: { brand: Brand }) {
  return (
    <main id="main" className="brand-house house-mdt fit-cover">
      <section className="brand-cinematic">
        <img className="brand-cinematic-image" src={mdtHero.image} alt={mdtHero.alt} fetchPriority="high" />
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>MDT TAC</h1>
          <p>{mdtMindset}</p>
          <Link className="button red" href="/customise?lock=mdt">
            Talk to us about MDT <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <section className="house-open">
        <div className="wrap house-open-grid">
          <div>
            <p className="eyebrow">
              <span className="red-line" />
              Modular Driven Technologies
            </p>
            <h2>Founded on a passion for precision &amp; Innovation</h2>
            {mdtFounded.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <figure className="house-open-mark">
            <img src={mdtHero.logo} alt="MDT" />
          </figure>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <nav className="mdt-range-nav" aria-label="MDT chassis">
          <h2>The chassis.</h2>
          <div className="mdt-range-cards">
            {mdtProducts.map((product) => (
              <a className="mdt-range-card" href={`#${product.id}`} key={product.id}>
                <figure>
                  <img src={product.heroImage} alt={product.heroAlt} loading="lazy" decoding="async" />
                </figure>
                <strong>{product.name}</strong>
                <span>{product.kicker}</span>
              </a>
            ))}
          </div>
        </nav>

        {mdtProducts.map((product) => (
          <MdtProductBlock product={product} key={product.id} />
        ))}
      </div>

      <BrandHouseClose href="/customise?lock=mdt" label="Talk to us about MDT." />
    </main>
  );
}
