import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { HouseNewsletter, ResponsiveImg } from "@/components/house-blocks";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { StoreCartDrawer } from "@/components/store-cart";
import { StoreJourney } from "@/components/store-journey";
import {
  CartSoonButton,
  NoResults,
  NotOnShelf,
  ProductGrid,
  ProductPhoto,
  Quantity,
  StoreBar,
  StoreCrumbs,
  StoreFilterBar,
  StoreHeading,
  StoreQuote,
  useStoreCartEnabled,
  useStorePreview,
  WhatsAppButton,
  type StoreFilterState,
} from "@/components/store-blocks";
import {
  featuredProducts,
  filterStoreProducts,
  relatedStoreProducts,
  shelfIntro,
  shelfLabel,
  stockedShelves,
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

/** The top of the store. The photo is a lifestyle shot set in Operations → Store, never a product photo. */
function StoreHero({ settings }: { settings: StoreSettings }) {
  const preview = useStorePreview();
  return (
    <section className="st-hero" data-photo={Boolean(settings.heroImage)} aria-labelledby="st-hero-heading">
      <div className="st-hero-copy">
        <h1 id="st-hero-heading">Everything we carry.</h1>
        <div>
          <p>{settings.intro}</p>
          <div className="st-actions">
            <a className="st-btn st-btn-red" href="#st-results">
              Browse the shelves
            </a>
            <a className="st-btn st-btn-outline" href="#how-buying-works">
              How buying works
            </a>
          </div>
          {!settings.heroImage && preview ? <p className="st-staff-note">Only staff see this: add a field or lifestyle photo for this space in Operations → Store.</p> : null}
        </div>
      </div>
      {settings.heroImage ? <ResponsiveImg className="st-hero-photo" src={settings.heroImage} alt={settings.heroAlt} eager sizes="(max-width: 960px) 100vw, 45vw" /> : null}
    </section>
  );
}

/** The shelves as tiles. Each shows one of its own products; without enough photos the tiles are words only. */
function ShelfTiles({ shelves, products }: { shelves: readonly StoreShelf[]; products: readonly StoreProduct[] }) {
  if (shelves.length < 2) return null;
  const tiles = shelves.map((shelf) => {
    const items = products.filter((product) => product.shelf === shelf.slug);
    return { shelf, count: items.length, face: items.find((product) => product.images.length) };
  });
  const photos = tiles.every((tile) => tile.face);
  return (
    <section className="st-section" aria-labelledby="st-shelves-heading">
      <StoreHeading id="st-shelves-heading">Shelves</StoreHeading>
      <ul className="st-tiles" data-count={tiles.length}>
        {tiles.map(({ shelf, count, face }) => (
          <li key={shelf.slug}>
            <Link href={storeShelfPath(shelf.slug)}>
              {photos && face ? (
                <span className="st-tile-photo">
                  <ResponsiveImg src={face.images[0].src} alt="" decorative sizes="(max-width: 768px) 50vw, 17vw" />
                </span>
              ) : null}
              <strong>{shelf.label}</strong>
              <span>{count === 1 ? "1 item" : `${count} items`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The Cart button and drawer on shelf and product pages. "Add to cart" opens this drawer. */
function CartOnPage() {
  return useStoreCartEnabled() ? <StoreCartDrawer /> : null;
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
            Search SA–USA
          </Link>
          <WhatsAppButton />
        </div>
      </div>
    </section>
  );
}

/** /store: the shelves, the products staff marked as Featured, then everything with search and filters. */
export function StoreLanding({ products, settings }: { products: StoreProduct[]; settings: StoreSettings }) {
  const [filter, setFilter] = useState<StoreFilterState>(NO_FILTER);
  const brands = useMemo(() => storeBrands(products), [products]);
  const results = useMemo(() => filterStoreProducts(products, filter), [products, filter]);
  const stocked = useMemo(() => stockedShelves(products), [products]);
  const featured = useMemo(() => featuredProducts(products), [products]);
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <StoreBar shelves={stocked} cart={<CartOnPage />} />
        <StoreHero settings={settings} />
        {products.length ? (
          <>
            <ShelfTiles shelves={stocked} products={products} />
            {/* Featured products are only worth a row of their own when there is more to see below it. */}
            {featured.length && featured.length < products.length ? (
              <section className="st-section" aria-labelledby="st-featured-heading">
                <StoreHeading id="st-featured-heading">Featured</StoreHeading>
                <ProductGrid products={featured} eager />
              </section>
            ) : null}
            <section id="st-results" className="st-section" tabIndex={-1} aria-labelledby="st-all-heading">
              <StoreHeading id="st-all-heading">All products</StoreHeading>
              <StoreFilterBar state={filter} onChange={setFilter} brands={brands} resultCount={results.length} shelves={stocked} />
              {results.length ? (
                <ProductGrid key={JSON.stringify(filter)} products={results} />
              ) : (
                <NoResults query={filter.query} activeFilters={activeFilterCount(filter)} onClear={() => setFilter(NO_FILTER)} shelves={stocked.map((shelf) => shelf.slug)} />
              )}
            </section>
          </>
        ) : (
          <div id="st-results" tabIndex={-1}>
            <EmptyStore />
          </div>
        )}
        <StoreJourney />
        <NotOnShelf />
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

/** /store/<shelf>: one shelf, with search and a brand filter. */
export function StoreShelfView({ shelf, products }: { shelf: StoreShelf; products: StoreProduct[] }) {
  const navigate = useNavigate();
  const onShelf = useMemo(() => products.filter((product) => product.shelf === shelf.slug), [products, shelf.slug]);
  const [filter, setFilter] = useState<StoreFilterState>(NO_FILTER);
  const brands = useMemo(() => storeBrands(onShelf), [onShelf]);
  const results = useMemo(() => filterStoreProducts(onShelf, filter), [onShelf, filter]);
  const stocked = useMemo(() => stockedShelves(products), [products]);
  const noun = shelf.label.toLowerCase();
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <StoreBar shelves={stocked} current={shelf.slug} cart={<CartOnPage />} />
        <section id="st-results" className="st-section st-shelf" tabIndex={-1} aria-labelledby="st-shelf-heading">
          <StoreCrumbs crumbs={[{ name: "Store", href: "/store" }, { name: shelf.label }]} />
          <StoreHeading as="h1" id="st-shelf-heading">
            {shelf.label}
          </StoreHeading>
          <p className="st-lede">{shelfIntro(shelf)}</p>
          <StoreFilterBar
            state={filter}
            onChange={setFilter}
            brands={brands}
            resultCount={results.length}
            countNoun={noun}
            placeholder={`Search ${noun}`}
            shelfLocked={shelf.slug}
            onShelfChange={(slug) => void navigate({ to: slug ? `/store/${slug}` : "/store" })}
            shelves={stocked}
          />
          {results.length ? (
            <ProductGrid key={JSON.stringify(filter)} products={results} eager />
          ) : (
            <NoResults query={filter.query} activeFilters={activeFilterCount(filter)} onClear={() => setFilter(NO_FILTER)} shelves={stocked.map((item) => item.slug)} />
          )}
        </section>
        <NotOnShelf />
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}

/** The product's photos: one large, the others as small ones under it. */
function Gallery({ product }: { product: StoreProduct }) {
  const [at, setAt] = useState(0);
  const count = product.images.length;
  return (
    <div className="st-gallery">
      <ProductPhoto key={at} product={product} index={at} eager sizes="(max-width: 960px) 100vw, 55vw" className="st-stage" />
      {count > 1 ? (
        <div className="st-thumbs" role="group" aria-label={`${product.title} photos`}>
          {product.images.map((image, index) => (
            <button key={`${image.src}-${index}`} type="button" aria-pressed={index === at} aria-label={`Photo ${index + 1} of ${count}`} onClick={() => setAt(index)}>
              <ResponsiveImg src={image.src} alt="" decorative sizes="80px" />
            </button>
          ))}
        </div>
      ) : null}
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

/** /store/<shelf>/<slug>, with a price or with Get Quote. */
export function StoreProductView({ product, products }: { product: StoreProduct; products: StoreProduct[] }) {
  const cartEnabled = useStoreCartEnabled();
  const price = storePriceView(product);
  const [qty, setQty] = useState(1);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const related = useMemo(() => relatedStoreProducts(product, products, 4), [product, products]);
  // Too few of the same kind: the rest of the row comes from the other shelves.
  const more = useMemo(() => [...related, ...products.filter((item) => item.id !== product.id && !related.includes(item))].slice(0, 4), [product.id, products, related]);
  useEffect(() => {
    if (price.kind === "quote" && window.location.hash === "#quote") setQuoteOpen(true);
  }, [price.kind, product.id]);
  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <StoreBar shelves={stockedShelves(products)} current={product.shelf} cart={<CartOnPage />} />
        <div className="st-crumbbar">
          <StoreCrumbs crumbs={[{ name: "Store", href: "/store" }, { name: shelfLabel(product.shelf), href: storeShelfPath(product.shelf) }, { name: product.title }]} />
        </div>
        {!product.active ? (
          <p className="st-draft-note" role="note">
            Draft: only signed-in staff can see this. Publish it in Operations → Store.
          </p>
        ) : null}
        <section className="st-product" aria-labelledby="st-product-heading">
          <Gallery product={product} />
          <div className="st-buybox">
            <p className="st-buy-meta">{product.brand}</p>
            <h1 id="st-product-heading">{product.title}</h1>
            {price.kind === "price" ? (
              <>
                <p className="st-buy-price">{price.text}</p>
                {product.summary ? <p className="st-buy-summary">{product.summary}</p> : null}
                {cartEnabled ? (
                  <div className="st-buy-row">
                    <Quantity value={qty} onChange={setQty} />
                    <CartSoonButton className="st-buy-add" productId={product.id} quantity={qty} />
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
                  className="st-btn st-btn-ink st-btn-block"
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
              <StoreHeading as="h2" id="st-specs-heading">Key specs</StoreHeading>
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
          <section className="st-section st-about" aria-labelledby="st-about-heading">
            <StoreHeading id="st-about-heading">About this item</StoreHeading>
            <Paragraphs text={product.description} />
          </section>
        ) : null}
        {more.length ? (
          <section className="st-section st-related" aria-labelledby="st-related-heading">
            <StoreHeading id="st-related-heading">{related.length === more.length ? "Related items" : "More from the store"}</StoreHeading>
            <ProductGrid products={more} />
          </section>
        ) : null}
        <HouseNewsletter />
      </main>
      <SiteFooter />
    </>
  );
}
