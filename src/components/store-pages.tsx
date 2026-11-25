import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { HouseNewsletter, ResponsiveImg } from "@/components/house-blocks";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import {
  CartSoonButton,
  NoResults,
  NotOnShelf,
  ProductPhoto,
  ProductSlider,
  Quantity,
  ShelfLinks,
  StoreCrumbs,
  StoreFilterBar,
  StoreHeading,
  StoreQuote,
  useStorePreview,
  WhatsAppButton,
  type StoreFilterState,
} from "@/components/store-blocks";
import {
  brandShelfLine,
  filterStoreProducts,
  groupByBrand,
  groupByShelf,
  newInLast30Days,
  relatedStoreProducts,
  shelfIntro,
  shelfLabel,
  STORE_SHELVES,
  storeBrands,
  storePriceView,
  storeShelfPath,
  type StoreProduct,
  type StoreSettings,
  type StoreShelf,
} from "@/lib/store";

const NO_FILTER: StoreFilterState = { query: "", brand: "", shelf: "", sort: "featured" };

function activeFilterCount(state: StoreFilterState, lockedShelf?: string) {
  return [state.query.trim(), state.brand, lockedShelf ?? state.shelf].filter(Boolean).length;
}

/** Store hero (Figma 634:181): a lifestyle shot set in Operations → Store, never a product photo. */
function StoreHero({ settings }: { settings: StoreSettings }) {
  const preview = useStorePreview();
  return (
    <section className={`st-hero${settings.heroImage ? " has-photo" : ""}`} aria-labelledby="st-hero-heading">
      {settings.heroImage ? (
        <ResponsiveImg className="st-hero-photo" src={settings.heroImage} alt={settings.heroAlt} eager sizes="100vw" />
      ) : null}
      <div className="st-hero-scrim" aria-hidden="true" />
      {!settings.heroImage && preview ? (
        <p className="st-hero-label">
          <strong>HERO PHOTO — STAFF NOTE</strong>
          <span>Add a field or lifestyle shot in Operations → Store. Not a product photo, not used on any other page.</span>
        </p>
      ) : null}
      <div className="st-hero-copy">
        <p className="st-hero-eyebrow">THE CUSTOM NATION STORE</p>
        <h1 id="st-hero-heading">
          Everything
          <br /> we carry.
        </h1>
        <p className="st-hero-intro">{settings.intro}</p>
        <a className="st-btn st-btn-red st-hero-cta" href="#st-results">
          Browse the shelves <span aria-hidden="true">→</span>
        </a>
      </div>
      <div className="st-hero-foot">
        <span>OPEN COUNTRY / SOUTH AFRICA</span>
        <span>Rooted in South Africa. Connected to the world.</span>
      </div>
    </section>
  );
}

/** Orientation strip (Figma 634:198): the shelves that have products, and how buying works. */
function OrientationStrip({ shelves }: { shelves: readonly string[] }) {
  return (
    <div className="st-strip">
      <nav aria-label="Store shelves">
        <ol>
          <li>
            <span aria-current="page">Store</span>
          </li>
          {shelves.map((slug) => (
            <li key={slug}>
              <Link href={storeShelfPath(slug)}>{shelfLabel(slug)}</Link>
            </li>
          ))}
        </ol>
      </nav>
      <p>Add to cart · Submit · Pay by EFT from your invoice</p>
    </div>
  );
}

/** The store before staff add the first product. Deliberate, not broken. */
function EmptyStore() {
  return (
    <section className="st-empty" aria-labelledby="st-empty-heading">
      <div className="st-empty-copy">
        <StoreHeading id="st-empty-heading">The shelves are being filled</StoreHeading>
        <p>
          We are putting the first products on the shelves. In the meantime, search the live US catalogue on SA–USA, or ask us on WhatsApp for
          anything you need.
        </p>
        <div className="st-actions">
          <Link href="/usa" className="st-btn st-btn-red">
            Search SA–USA <span aria-hidden="true">→</span>
          </Link>
          <WhatsAppButton />
        </div>
      </div>
      <aside className="st-browse" aria-labelledby="st-empty-shelves">
        <StoreHeading as="h2" id="st-empty-shelves">
          Coming to the store
        </StoreHeading>
        <ul className="st-shelf-list is-static">
          {STORE_SHELVES.map((shelf) => (
            <li key={shelf.slug}>{shelf.label}</li>
          ))}
        </ul>
      </aside>
    </section>
  );
}

/** Mobile "All shelves" list (Figma 635:1043). */
function AllShelves() {
  return (
    <section className="st-allshelves" aria-labelledby="st-allshelves-heading">
      <StoreHeading id="st-allshelves-heading">All shelves</StoreHeading>
      <ul className="st-shelf-list">
        {STORE_SHELVES.map((shelf) => (
          <li key={shelf.slug}>
            <Link href={storeShelfPath(shelf.slug)}>
              {shelf.label}
              <span className="st-chev" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function stockedShelves(products: readonly StoreProduct[]) {
  return groupByShelf(products).map((group) => group.shelf.slug);
}

/** /store (Figma 634:156 desktop, 635:1043 mobile). */
export function StoreLanding({ products, settings }: { products: StoreProduct[]; settings: StoreSettings }) {
  const [filter, setFilter] = useState<StoreFilterState>(NO_FILTER);
  const brands = useMemo(() => storeBrands(products), [products]);
  const results = useMemo(() => filterStoreProducts(products, filter), [products, filter]);
  const groups = useMemo(() => groupByShelf(results), [results]);
  const shelves = useMemo(() => stockedShelves(products), [products]);
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <StoreHero settings={settings} />
        <OrientationStrip shelves={shelves} />
        <div className="st-sticky">
          <StoreFilterBar state={filter} onChange={setFilter} brands={brands} resultCount={results.length} />
        </div>
        <div id="st-results" className="st-results" tabIndex={-1}>
          {!products.length ? (
            <EmptyStore />
          ) : !results.length ? (
            <NoResults query={filter.query} activeFilters={activeFilterCount(filter)} onClear={() => setFilter(NO_FILTER)} shelves={shelves} />
          ) : (
            groups.map((group, index) => (
              <ProductSlider
                key={group.shelf.slug}
                id={`shelf-${group.shelf.slug}`}
                title={group.shelf.label}
                products={group.products}
                eagerFirst={index === 0}
                viewAll={{ href: storeShelfPath(group.shelf.slug), label: `View all ${group.shelf.label.toLowerCase()}` }}
              />
            ))
          )}
        </div>
        <AllShelves />
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

/** An empty shelf: says so plainly, and points somewhere useful. */
function EmptyShelf({ shelf, stocked }: { shelf: StoreShelf; stocked: readonly string[] }) {
  const others = stocked.filter((slug) => slug !== shelf.slug);
  return (
    <section className="st-empty" aria-labelledby="st-emptyshelf-heading">
      <div className="st-empty-copy">
        <StoreHeading id="st-emptyshelf-heading">Nothing on this shelf yet</StoreHeading>
        <p>
          We are still adding {shelf.label.toLowerCase()} to the store. Search the live US catalogue on SA–USA, or ask us on WhatsApp and we will find it for
          you.
        </p>
        <div className="st-actions">
          <Link href="/usa" className="st-btn st-btn-red">
            Search SA–USA <span aria-hidden="true">→</span>
          </Link>
          <WhatsAppButton />
        </div>
      </div>
      <aside className="st-browse" aria-labelledby="st-emptyshelf-browse">
        <StoreHeading as="h2" id="st-emptyshelf-browse">
          {others.length ? "Browse the shelves" : "Back to the store"}
        </StoreHeading>
        {others.length ? (
          <ShelfLinks shelves={others} />
        ) : (
          <ul className="st-shelf-links">
            <li>
              <Link href="/store">Store</Link>
            </li>
          </ul>
        )}
      </aside>
    </section>
  );
}

/** /store/<shelf> (Figma 636:1362 desktop, 637:1683 mobile): one slider per brand. */
export function StoreShelfView({ shelf, products }: { shelf: StoreShelf; products: StoreProduct[] }) {
  const navigate = useNavigate();
  const onShelf = useMemo(() => products.filter((product) => product.shelf === shelf.slug), [products, shelf.slug]);
  const [filter, setFilter] = useState<StoreFilterState>(NO_FILTER);
  const brands = useMemo(() => storeBrands(onShelf), [onShelf]);
  const results = useMemo(() => filterStoreProducts(onShelf, filter), [onShelf, filter]);
  const byBrand = useMemo(() => groupByBrand(results), [results]);
  const filtered = activeFilterCount(filter, "") > 0;
  const fresh = useMemo(() => (filtered ? [] : newInLast30Days(results)), [filtered, results]);
  const stocked = useMemo(() => stockedShelves(products), [products]);
  const noun = shelf.label.toLowerCase();
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <section className="st-shelfband" aria-labelledby="st-shelf-heading">
          <StoreCrumbs tone="dark" crumbs={[{ name: "Store", href: "/store" }, { name: shelf.label }]} />
          <StoreHeading as="h1" id="st-shelf-heading">
            {shelf.label}
          </StoreHeading>
          <p>{shelfIntro(shelf)}</p>
        </section>
        <div className="st-sticky">
          <StoreFilterBar
            state={filter}
            onChange={setFilter}
            brands={brands}
            resultCount={results.length}
            countNoun={noun}
            placeholder={`Search ${noun} — brand, model or part`}
            shelfLocked={shelf.slug}
            onShelfChange={(slug) => void navigate({ to: slug ? `/store/${slug}` : "/store" })}
          />
        </div>
        <div id="st-results" className="st-results" tabIndex={-1}>
          {!onShelf.length ? (
            <EmptyShelf shelf={shelf} stocked={stocked} />
          ) : !results.length ? (
            <NoResults query={filter.query} activeFilters={activeFilterCount(filter)} onClear={() => setFilter(NO_FILTER)} shelves={stocked} />
          ) : (
            <>
              {byBrand.map((group, index) => (
                <ProductSlider
                  key={group.brand}
                  id={`brand-${index}`}
                  title={group.brand}
                  note={`${group.products.length} item${group.products.length === 1 ? "" : "s"} · grouped by brand`}
                  products={group.products}
                  eagerFirst={index === 0}
                />
              ))}
              {fresh.length ? <ProductSlider id="new-in" title={`New in ${noun}`} note="Added in the last 30 days" products={fresh} /> : null}
            </>
          )}
        </div>
        <NotOnShelf />
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

/** Gallery slider (Figma 637:1968): full white panels, arrows, "1 / 5" and position dashes. */
function Gallery({ product }: { product: StoreProduct }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const count = Math.max(1, product.images.length);
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const onScroll = () => setIndex(Math.min(count - 1, Math.max(0, Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))));
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [count]);
  const go = (next: number) => {
    const el = track.current;
    if (!el) return;
    const target = (next + count) % count;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: target * el.clientWidth, behavior: reduce ? "auto" : "smooth" });
    setIndex(target);
  };
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (count < 2) return;
    if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      go(event.key === "Home" ? 0 : count - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      go(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      go(index - 1);
    }
  }
  return (
    <div className="st-gallery">
      <div className="st-gallery-frame">
        <div
          className="st-gallery-track"
          ref={track}
          tabIndex={count > 1 ? 0 : -1}
          role="region"
          aria-roledescription="carousel"
          aria-label={`${product.title} photos`}
          onKeyDown={onKeyDown}
        >
          {product.images.length ? (
            product.images.map((image, i) => (
              <div className="st-gallery-slide" key={`${image.src}-${i}`} role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`}>
                <ProductPhoto product={product} index={i} eager={i === 0} sizes="(max-width: 900px) 100vw, 720px" />
              </div>
            ))
          ) : (
            <div className="st-gallery-slide">
              <ProductPhoto product={product} sizes="(max-width: 900px) 100vw, 720px" />
            </div>
          )}
        </div>
        {count > 1 ? (
          <>
            <button type="button" className="st-arrow st-gallery-prev" aria-label="Previous photo" onClick={() => go(index - 1)}>
              <img src="/images/store/icons/slider-prev.svg" alt="" width={16} height={16} />
            </button>
            <button type="button" className="st-arrow st-gallery-next" aria-label="Next photo" onClick={() => go(index + 1)}>
              <img src="/images/store/icons/slider-next.svg" alt="" width={16} height={16} />
            </button>
          </>
        ) : null}
      </div>
      <div className="st-gallery-count">
        <span aria-live="polite">
          {index + 1} / {count}
        </span>
        {count > 1 ? (
          <span className="st-dashes" aria-hidden="true">
            {Array.from({ length: count }, (_, i) => (
              <i key={i} className={i === index ? "is-on" : ""} />
            ))}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text
        .split(/\n\s*\n/)
        .map((block) => block.trim())
        .filter(Boolean)
        .map((block, i) => (
          <p key={i}>
            {block.split("\n").map((line, k) => (
              <span key={k}>
                {k ? <br /> : null}
                {line}
              </span>
            ))}
          </p>
        ))}
    </>
  );
}

/** /store/<shelf>/<slug> (Figma 637:1940 standard, 643:3082 Get Quote; mobile 638:2038 / 643:3293). */
export function StoreProductView({ product, products }: { product: StoreProduct; products: StoreProduct[] }) {
  const preview = useStorePreview();
  const price = storePriceView(product);
  const [qty, setQty] = useState(1);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const about = useRef<HTMLDetailsElement>(null);
  // Phones start with "About this item" folded (Figma 638:2038); desktop shows it open.
  useEffect(() => {
    if (about.current && window.matchMedia?.("(max-width: 700px)").matches) about.current.open = false;
  }, [product.id]);
  const related = useMemo(() => relatedStoreProducts(product, products), [product, products]);
  useEffect(() => {
    if (price.kind === "quote" && window.location.hash === "#quote") setQuoteOpen(true);
  }, [price.kind, product.id]);
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <div className="st-crumbbar">
          <StoreCrumbs
            crumbs={[{ name: "Store", href: "/store" }, { name: shelfLabel(product.shelf), href: storeShelfPath(product.shelf) }, { name: product.title }]}
          />
        </div>
        {!product.active ? (
          <p className="st-draft-note" role="note">
            Draft preview — only signed-in staff can see this. Publish it in Operations → Store.
          </p>
        ) : null}
        <section className="st-product" aria-labelledby="st-product-heading">
          <Gallery product={product} />
          <div className="st-buybox">
            <p className="st-buy-meta">{brandShelfLine(product)}</p>
            <h1 id="st-product-heading">{product.title}</h1>
            {price.kind === "price" ? (
              <>
                <p className="st-buy-price">{price.text}</p>
                {product.summary ? <p className="st-buy-summary">{product.summary}</p> : null}
                <hr className="st-rule" />
                {preview ? (
                  <div className="st-buy-row">
                    <Quantity value={qty} onChange={setQty} />
                    <CartSoonButton className="st-buy-add" />
                  </div>
                ) : null}
                <WhatsAppButton product={product} className="st-btn-block" />
              </>
            ) : (
              <>
                <p className="st-buy-note">This item has no fixed price. Request a quote and we reply in your client space.</p>
                {product.summary ? <p className="st-buy-summary">{product.summary}</p> : null}
                <button
                  id="quote"
                  type="button"
                  className="st-btn st-btn-red st-btn-block"
                  aria-expanded={quoteOpen}
                  aria-controls="quote-panel"
                  onClick={() => setQuoteOpen((open) => !open)}
                >
                  Get Quote
                </button>
                <StoreQuote product={product} open={quoteOpen} onClose={() => setQuoteOpen(false)} />
                <WhatsAppButton product={product} className="st-btn-block" />
              </>
            )}
            <section className="st-specs" aria-labelledby="st-specs-heading">
              <StoreHeading id="st-specs-heading">Key specs</StoreHeading>
              <dl>
                <div>
                  <dt>Brand</dt>
                  <dd>{product.brand}</dd>
                </div>
                <div>
                  <dt>Shelf</dt>
                  <dd>{shelfLabel(product.shelf)}</dd>
                </div>
                {product.specs.map((spec, i) => (
                  <div key={`${spec.label}-${i}`}>
                    <dt>{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </section>
        {product.description ? (
          <details className="st-about" open ref={about}>
            <summary>
              <StoreHeading>About this item</StoreHeading>
            </summary>
            <div className="st-about-body">
              <Paragraphs text={product.description} />
            </div>
          </details>
        ) : null}
        {related.length ? (
          <div className="st-related">
            <ProductSlider id="related" title="Related items" note="" products={related} />
          </div>
        ) : null}
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
