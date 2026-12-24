import "../styles/store.css";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { ResponsiveImg } from "@/components/house-blocks";
import { QuoteGateLink, useClientSession } from "@/components/client-auth";
import { Link, WHATSAPP_SA_HREF } from "@/components/site-chrome";
import { isStaffPreviewOnlyPath } from "@/lib/coming-soon-gate";
import {
  shelfLabel,
  STORE_SORTS,
  storePriceView,
  storeProductPath,
  storeShelfPath,
  type StoreProduct,
  type StoreSort,
} from "@/lib/store";

/**
 * Store building blocks. Layout and parts follow the group's store standard, the TNGO store (tngo.tv/shop;
 * Jonathan, 23 Dec 2026), in Custom Nation's own type, red and photos.
 */

const ICON = "/images/store/icons";

/** True while the store is staff preview only and this visitor is signed-in staff. */
export function useStorePreview(): boolean {
  const context = useRouteContext({ from: "__root__" }) as { staffPreview?: boolean };
  return Boolean(context?.staffPreview) && isStaffPreviewOnlyPath("/store");
}

/** True whenever cart actions are active: in staff preview today AND for all shoppers once /store launches. */
export function useStoreCartEnabled(): boolean {
  const context = useRouteContext({ from: "__root__" }) as { staffPreview?: boolean };
  return !isStaffPreviewOnlyPath("/store") || Boolean(context?.staffPreview);
}

/** "| HEADING": only the pipe is red (Jonathan's rule). */
export function StoreHeading({
  children,
  as: Tag = "h2",
  id,
  className,
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3";
  id?: string;
  className?: string;
}) {
  return (
    <Tag className={className ? `st-heading ${className}` : "st-heading"} id={id}>
      <span className="st-pipe" aria-hidden="true">
        |
      </span>{" "}
      {children}
    </Tag>
  );
}

export function whatsappHref(product?: Pick<StoreProduct, "title" | "brand" | "shelf" | "slug">) {
  if (!product) return WHATSAPP_SA_HREF;
  const text = `Hi Custom Nation, I'm asking about ${product.brand} ${product.title} (https://customnation.co.za${storeProductPath(product)}).`;
  return `${WHATSAPP_SA_HREF}?text=${encodeURIComponent(text)}`;
}

export function WhatsAppButton({ product, className = "" }: { product?: StoreProduct; className?: string }) {
  return (
    <a className={`st-btn st-btn-outline ${className}`} href={whatsappHref(product)} target="_blank" rel="noreferrer">
      <img src={`${ICON}/whatsapp.svg`} alt="" width={18} height={18} />
      Ask on WhatsApp
      <span className="sr-only"> (opens WhatsApp)</span>
    </a>
  );
}

/** A product photo on a full white panel, or a neutral panel when staff have not added one yet. */
export function ProductPhoto({
  product,
  index = 0,
  eager = false,
  sizes,
  className = "",
}: {
  product: StoreProduct;
  index?: number;
  eager?: boolean;
  sizes: string;
  className?: string;
}) {
  const photo = product.images[index];
  if (!photo) {
    return (
      <span className={`st-photo is-empty ${className}`} role="img" aria-label={`${product.title}: photo to follow`}>
        <span aria-hidden="true">{shelfLabel(product.shelf)}</span>
      </span>
    );
  }
  return (
    <span className={`st-photo ${className}`}>
      <ResponsiveImg src={photo.src} alt={photo.alt || `${product.brand} ${product.title}`} eager={eager} sizes={sizes} />
    </span>
  );
}

/** Live Add to cart button (adds priced component to D1 cart and opens the Cart Drawer). */
export function CartSoonButton({
  className = "",
  label = "Add to cart",
  productId,
  quantity = 1,
  name,
}: {
  className?: string;
  label?: string;
  /** Said to screen readers, so one button in a grid can be told from the next. */
  name?: string;
  productId?: string;
  quantity?: number;
}) {
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [failed, setFailed] = useState("");

  async function onAdd() {
    if (!productId || busy) return;
    setBusy(true);
    setFailed("");
    try {
      const { mutateStoreCart, openCartDrawer } = await import("@/components/store-cart");
      await mutateStoreCart({ action: "add", productId, quantity });
      setAdded(true);
      openCartDrawer();
      setTimeout(() => setAdded(false), 1800);
    } catch (error) {
      setFailed(error instanceof Error ? error.message : "Could not add this to your cart. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className={`st-soon ${className}`}>
      <button
        type="button"
        className="st-btn st-btn-ink"
        disabled={busy || !productId}
        onClick={() => void onAdd()}
      >
        {busy ? "Adding…" : added ? "Added" : label}
        {name ? <span className="sr-only">: {name}</span> : null}
      </button>
      {failed ? (
        <span className="st-soon-err" role="alert">
          {failed}
        </span>
      ) : null}
    </span>
  );
}

/** A product in the grid. The photo panel has a fixed ratio, so nothing moves while photos load. */
export function ProductCard({ product, eager = false }: { product: StoreProduct; eager?: boolean }) {
  const cartEnabled = useStoreCartEnabled();
  const price = storePriceView(product);
  const href = storeProductPath(product);
  return (
    <article className="st-card">
      <ProductPhoto product={product} eager={eager} sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 25vw" className="st-card-photo" />
      <div className="st-card-body">
        <div>
          <p className="st-card-meta">{product.brand}</p>
          <h3 className="st-card-name">
            <Link href={href} className="st-card-link">
              {product.title}
            </Link>
          </h3>
        </div>
        <div className="st-card-action">
          <p className="st-card-price">
            {price.kind === "price" && product.from ? <small>From </small> : null}
            {price.kind === "price" ? price.text : null}
          </p>
          {price.kind === "quote" ? (
            <Link href={`${href}#quote`} className="st-btn st-btn-outline">
              Get Quote<span className="sr-only">: {product.title}</span>
            </Link>
          ) : product.choose ? (
            <Link href={href} className="st-btn st-btn-outline">
              Choose options<span className="sr-only">: {product.title}</span>
            </Link>
          ) : cartEnabled ? (
            <CartSoonButton productId={product.id} name={product.title} />
          ) : (
            <Link href={href} className="st-btn st-btn-ink">
              View item<span className="sr-only">: {product.title}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

const PAGE = 24;

/** Products four across. A long list opens a page at a time, so the rest of the page stays within reach. */
export function ProductGrid({ products, eager = false }: { products: readonly StoreProduct[]; eager?: boolean }) {
  const [shown, setShown] = useState(PAGE);
  return (
    <>
      <ul className="st-grid">
        {products.slice(0, shown).map((product, index) => (
          <li key={product.id}>
            <ProductCard product={product} eager={eager && index < 4} />
          </li>
        ))}
      </ul>
      {products.length > shown ? (
        <p className="st-more">
          <button type="button" className="st-btn st-btn-outline" onClick={() => setShown(shown + PAGE)}>
            Show {Math.min(PAGE, products.length - shown)} more
          </button>
        </p>
      ) : null}
    </>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** The strip and the store's own bar, under the site header on every store page. */
export function StoreBar({ shelves, current, cart }: { shelves: readonly { slug: string; label: string }[]; current?: string; cart?: ReactNode }) {
  return (
    <>
      <p className="st-strip">Order online and pay by EFT from your invoice</p>
      <div className="st-storebar">
        <Link href="/store" className="st-storebar-name">
          Store
        </Link>
        <nav aria-label="Store shelves">
          <Link href="/store#st-shelves-heading" data-phone>
            Shelves
          </Link>
          {shelves.map((shelf) => (
            <Link key={shelf.slug} href={storeShelfPath(shelf.slug)} data-shelf data-current={shelf.slug === current || undefined}>
              {shelf.label}
            </Link>
          ))}
          <Link href="/store#how-buying-works">How buying works</Link>
        </nav>
        {cart}
      </div>
    </>
  );
}

export type StoreFilterState = { query: string; brand: string; shelf: string; sort: StoreSort };

function FilterSelect({
  label,
  value,
  onChange,
  options,
  active,
  name,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  active?: boolean;
  name: string;
}) {
  const current = options.find((option) => option.value === value)?.label ?? options[0]?.label;
  return (
    <label className={`st-filter${active ? " is-active" : ""}`}>
      <span className="st-filter-face" aria-hidden="true">
        <span className="st-filter-key">
          {label}
          <span className="st-filter-colon">:</span>
        </span>{" "}
        <span className="st-filter-value">{current}</span>
        <img src={`${ICON}/chevron-down.svg`} alt="" width={14} height={14} />
      </span>
      <select name={name} value={value} aria-label={label} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value || "all"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Search and filters: the results change as you type. Brand, shelf, sort.
 * Brand, shelf and sort only (owner rule: no availability or licensing filters).
 */
export function StoreFilterBar({
  state,
  onChange,
  brands,
  resultCount,
  countNoun = "items",
  placeholder = "Search by brand, product or part",
  shelfLocked,
  onShelfChange,
  shelves,
}: {
  state: StoreFilterState;
  onChange: (next: StoreFilterState) => void;
  brands: string[];
  resultCount: number;
  countNoun?: string;
  placeholder?: string;
  /** Shelf view: the shelf filter shows the current shelf; choosing another navigates. */
  shelfLocked?: string;
  onShelfChange?: (shelf: string) => void;
  /** Only the shelves that have live products (stockedShelves): an empty shelf is never offered. */
  shelves: readonly { slug: string; label: string }[];
}) {
  const input = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const shelfValue = shelfLocked ?? state.shelf;
  const active: Array<{ key: "brand" | "shelf" | "query"; label: string }> = [];
  if (state.query.trim()) active.push({ key: "query", label: `Search: ${state.query.trim()}` });
  if (state.brand) active.push({ key: "brand", label: `Brand: ${state.brand}` });
  if (shelfValue) active.push({ key: "shelf", label: `Shelf: ${shelfLabel(shelfValue)}` });
  function submit(event: FormEvent) {
    event.preventDefault();
    input.current?.blur();
    document.getElementById("st-results")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }
  function clear(key: "brand" | "shelf" | "query") {
    if (key === "shelf") {
      if (shelfLocked) onShelfChange?.("");
      else onChange({ ...state, shelf: "" });
      return;
    }
    onChange({ ...state, [key]: "" });
  }
  function clearAll() {
    if (shelfLocked) onShelfChange?.("");
    onChange({ ...state, query: "", brand: "", shelf: "" });
  }
  return (
    <div className="st-bar">
      <form role="search" className="st-search" onSubmit={submit} aria-label="Search the store">
        <img className="st-search-icon" src={`${ICON}/search.svg`} alt="" width={18} height={18} />
        <label htmlFor={searchId} className="sr-only">
          Search the store
        </label>
        <input
          ref={input}
          id={searchId}
          type="search"
          name="q"
          value={state.query}
          placeholder={placeholder}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={120}
          onChange={(event) => onChange({ ...state, query: event.target.value })}
        />
        {state.query ? (
          <button type="button" className="st-search-clear" aria-label="Clear the search" onClick={() => onChange({ ...state, query: "" })}>
            <img src={`${ICON}/close.svg`} alt="" width={18} height={18} />
          </button>
        ) : null}
      </form>
      <div className="st-filters">
        <FilterSelect
          name="brand"
          label="Brand"
          value={state.brand}
          active={Boolean(state.brand)}
          onChange={(brand) => onChange({ ...state, brand })}
          options={[{ value: "", label: "All brands" }, ...brands.map((brand) => ({ value: brand, label: brand }))]}
        />
        <FilterSelect
          name="shelf"
          label="Shelf"
          value={shelfValue}
          active={Boolean(shelfValue)}
          onChange={(shelf) => (shelfLocked !== undefined ? onShelfChange?.(shelf) : onChange({ ...state, shelf }))}
          options={[{ value: "", label: "All shelves" }, ...shelves.map((shelf) => ({ value: shelf.slug, label: shelf.label }))]}
        />
        <span className="st-filters-gap" />
        <p className="st-result-count" aria-live="polite">
          {resultCount} {countNoun}
        </p>
        <FilterSelect
          name="sort"
          label="Sort"
          value={state.sort}
          onChange={(sort) => onChange({ ...state, sort: sort as StoreSort })}
          options={STORE_SORTS.map((sort) => ({ value: sort.value, label: sort.label }))}
        />
      </div>
      {active.length ? (
        <div className="st-active">
          <span>Showing:</span>
          {active.map((item) => (
            <button key={item.key} type="button" className="st-chip" onClick={() => clear(item.key)} aria-label={`Remove ${item.label}`}>
              {item.label}
              <img src={`${ICON}/close.svg`} alt="" width={14} height={14} />
            </button>
          ))}
          <button type="button" className="st-clear-all" onClick={clearAll}>
            Clear all
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** "Browse the shelves" (Figma 643:2892). */
export function ShelfLinks({ shelves }: { shelves: readonly string[] }) {
  return (
    <ul className="st-shelf-links">
      {shelves.map((slug) => (
        <li key={slug}>
          <Link href={storeShelfPath(slug)}>{shelfLabel(slug)}</Link>
        </li>
      ))}
    </ul>
  );
}

/** Search with nothing to show (Figma 643:2862). */
export function NoResults({
  query,
  activeFilters,
  onClear,
  shelves,
}: {
  query: string;
  activeFilters: number;
  onClear: () => void;
  shelves: readonly string[];
}) {
  const term = query.trim();
  return (
    <section className="st-noresults" aria-labelledby="st-noresults-heading" role="status">
      <div className="st-noresults-copy">
        <span className="st-noresults-icon" aria-hidden="true">
          <img src={`${ICON}/search.svg`} alt="" width={32} height={32} />
        </span>
        <h2 id="st-noresults-heading">{term ? `No results for “${term}”` : "Nothing matches these filters"}</h2>
        <p>Nothing on our shelves matches your search with these filters. Try one of these:</p>
        <ul className="st-tips">
          <li>Check the spelling, or search by brand name</li>
          {activeFilters ? (
            <li>
              Clear the filters: {activeFilters} {activeFilters === 1 ? "is" : "are"} on
            </li>
          ) : null}
          <li>Search the live US catalogue on SA–USA, and we can bring it in</li>
          <li>Ask us on WhatsApp: we may have it on order</li>
        </ul>
        <div className="st-actions">
          <button type="button" className="st-btn st-btn-ink" onClick={onClear}>
            Clear filters
          </button>
          <Link href={term ? `/usa?q=${encodeURIComponent(term)}#search` : "/usa"} className="st-btn st-btn-outline">
            Search SA–USA
          </Link>
          <WhatsAppButton />
        </div>
      </div>
      <aside className="st-browse" aria-labelledby="st-browse-heading">
        <StoreHeading as="h2" id="st-browse-heading">
          Browse the shelves
        </StoreHeading>
        <ShelfLinks shelves={shelves} />
      </aside>
    </section>
  );
}

/** "Not on the shelf?" band (Figma 636:1685). */
export function NotOnShelf() {
  return (
    <section className="st-notonshelf" aria-labelledby="st-notonshelf-heading">
      <div>
        <StoreHeading id="st-notonshelf-heading">Not on the shelf?</StoreHeading>
        <p>Search the live US catalogue on SA–USA, or ask us on WhatsApp.</p>
      </div>
      <div className="st-actions">
        <Link href="/usa" className="st-btn st-btn-ink">
          Search SA–USA
        </Link>
        <WhatsAppButton />
      </div>
    </section>
  );
}

/** Store breadcrumbs ("Store / Optics / Sample product"). The last crumb is the current page. */
export function StoreCrumbs({ crumbs, tone = "light" }: { crumbs: Array<{ name: string; href?: string }>; tone?: "light" | "dark" }) {
  return (
    <nav className={`st-crumbs is-${tone}`} aria-label="Breadcrumb">
      <ol>
        {crumbs.map((crumb, index) => (
          <li key={`${crumb.name}-${index}`}>
            {crumb.href && index < crumbs.length - 1 ? <Link href={crumb.href}>{crumb.name}</Link> : <span aria-current="page">{crumb.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Get Quote for an item with no price: the existing quote request (/api/quote), signed-in clients
 * only, exactly like the brand-house quote forms. Opens in place under the button.
 */
export function StoreQuote({ product, choices = [], open, onClose }: { product: StoreProduct; /** The options the client chose, as [name, answer]. */ choices?: [string, string][]; open: boolean; onClose: () => void }) {
  const { user, loading } = useClientSession();
  const ready = Boolean(user?.phone_verified);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  if (!open) return null;
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          source: "store",
          brandSlug: "store",
          specFamily: `store:${product.shelf}`,
          lines: [{ name: [`${product.brand} ${product.title}`, ...choices.map(([name, answer]) => `${name}: ${answer}`)].join(" · "), code: `store:${product.slug}`, qty }],
          message: [
            `Store item: ${product.brand} ${product.title}`,
            `Shelf: ${shelfLabel(product.shelf)}`,
            ...choices.map(([name, answer]) => `${name}: ${answer}`),
            `Quantity: ${qty}`,
            `Link: https://customnation.co.za${storeProductPath(product)}`,
            note.trim() ? `Note: ${note.trim()}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
          acceptTerms: true,
          website: "",
        }),
      });
      const data = (await response.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="st-quote" id="quote-panel" ref={panel} tabIndex={-1} role="region" aria-labelledby="st-quote-heading">
      <div className="st-quote-head">
        <h2 id="st-quote-heading">Request a quote</h2>
        <button type="button" className="st-quote-close" onClick={onClose} aria-label="Close the quote request">
          <img src={`${ICON}/close.svg`} alt="" width={18} height={18} />
        </button>
      </div>
      {doneId ? (
        <p className="st-quote-status" role="status">
          Quote request received ({doneId.slice(0, 8).toUpperCase()}). We reply in your <Link href="/account">client space</Link>.
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          <p className="st-quote-item">
            {product.brand} {product.title}
          </p>
          <div className="st-quote-row">
            <span className="st-quote-label" id="st-quote-qty">
              Quantity
            </span>
            <Quantity value={qty} onChange={setQty} labelledBy="st-quote-qty" />
          </div>
          <label className="st-quote-field">
            Note (optional)
            <textarea value={note} rows={3} maxLength={2000} onChange={(event) => setNote(event.target.value)} />
          </label>
          {ready || loading ? null : (
            <p className="st-quote-help">
              <QuoteGateLink user={user} />
            </p>
          )}
          {error ? (
            <p className="st-quote-status is-error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="st-btn st-btn-ink st-btn-block" disabled={!ready || loading || busy}>
            {busy ? "Sending…" : "Send quote request"}
          </button>
        </form>
      )}
    </div>
  );
}

/** − 1 + stepper (Figma 637:2003). */
export function Quantity({ value, onChange, labelledBy, max = 99 }: { value: number; onChange: (value: number) => void; labelledBy?: string; max?: number }) {
  return (
    <div className="st-qty" role="group" aria-labelledby={labelledBy} aria-label={labelledBy ? undefined : "Quantity"}>
      <button type="button" aria-label="One less" disabled={value <= 1} onClick={() => onChange(Math.max(1, value - 1))}>
        −
      </button>
      <output aria-live="polite">{value}</output>
      <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}>
        +
      </button>
    </div>
  );
}
