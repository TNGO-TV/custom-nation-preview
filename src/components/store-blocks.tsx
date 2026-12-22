import "../styles/store.css";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { useRouteContext } from "@tanstack/react-router";
import { ResponsiveImg } from "@/components/house-blocks";
import { QuoteGateLink, useClientSession } from "@/components/client-auth";
import { Link, WHATSAPP_SA_HREF } from "@/components/site-chrome";
import { isStaffPreviewOnlyPath } from "@/lib/coming-soon-gate";
import {
  brandShelfLine,
  shelfLabel,
  STORE_SORTS,
  storePriceView,
  storeProductPath,
  storeShelfPath,
  type StoreProduct,
  type StoreSort,
} from "@/lib/store";

/**
 * Store building blocks, built to Figma "Store — DESIGN v1" (25 Nov 2026):
 * product card 633:409 (Standard 633:364 / Get Quote 633:395) and slider controls 633:356.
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
        <span aria-hidden="true">{product.brand}</span>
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
}: {
  className?: string;
  label?: string;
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
        className="st-btn st-btn-red"
        disabled={busy || !productId}
        onClick={() => void onAdd()}
      >
        {busy ? "Adding…" : added ? "Added ✓" : label}
      </button>
      {failed ? (
        <span className="st-soon-err" role="alert">
          {failed}
        </span>
      ) : null}
    </span>
  );
}

/** Figma 633:409. Every card is the same size; the photo panel has a fixed ratio (no layout shift). */
export function ProductCard({ product, eager = false }: { product: StoreProduct; eager?: boolean }) {
  const cartEnabled = useStoreCartEnabled();
  const price = storePriceView(product);
  const href = storeProductPath(product);
  return (
    <article className={`st-card${price.kind === "quote" ? " is-quote" : ""}`}>
      <ProductPhoto product={product} eager={eager} sizes="(max-width: 700px) 240px, 296px" className="st-card-photo" />
      <div className="st-card-body">
        <p className="st-card-meta">{brandShelfLine(product)}</p>
        <h3 className="st-card-name">
          <Link href={href} className="st-card-link">
            {product.title}
          </Link>
        </h3>
        {price.kind === "price" ? <p className="st-card-price">{price.text}</p> : <p className="st-card-price is-blank" aria-hidden="true" />}
        <div className="st-card-action">
          {price.kind === "quote" ? (
            <Link href={`${href}#quote`} className="st-btn st-btn-red">
              Get Quote<span className="sr-only">: {product.title}</span>
            </Link>
          ) : cartEnabled ? (
            <CartSoonButton productId={product.id} />
          ) : (
            <Link href={href} className="st-btn st-btn-red">
              View item<span className="sr-only">: {product.title}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Page count from the rendered track; before hydration assume four cards a page (desktop). */
function useSliderPages(track: RefObject<HTMLElement | null>, count: number) {
  const [state, setState] = useState({ page: 1, pages: Math.max(1, Math.ceil(count / 4)), atStart: true, atEnd: count <= 4 });
  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const first = el.firstElementChild as HTMLElement | null;
    const gap = parseFloat(getComputedStyle(el).columnGap || "0") || 0;
    const step = first ? first.getBoundingClientRect().width + gap : el.clientWidth;
    const perPage = Math.max(1, Math.floor((el.clientWidth + gap + 1) / step));
    const pages = Math.max(1, Math.ceil(count / perPage));
    const max = el.scrollWidth - el.clientWidth;
    const atStart = el.scrollLeft <= 2;
    const atEnd = el.scrollLeft >= max - 2;
    const page = atEnd ? pages : Math.min(pages, Math.floor((el.scrollLeft + 2) / (step * perPage)) + 1);
    setState((old) =>
      old.page === page && old.pages === pages && old.atStart === atStart && old.atEnd === atEnd ? old : { page, pages, atStart, atEnd },
    );
  }, [track, count]);
  useEffect(() => {
    measure();
    const el = track.current;
    if (!el) return;
    el.addEventListener("scroll", measure, { passive: true });
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      el.removeEventListener("scroll", measure);
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure, track]);
  return state;
}

/** Figma 633:356: "1 / 3", previous, next. Real buttons with labels and 44px targets. */
export function SliderControls({
  label,
  page,
  pages,
  atStart,
  atEnd,
  controls,
  onMove,
  className = "",
}: {
  label: string;
  page: number;
  pages: number;
  atStart: boolean;
  atEnd: boolean;
  controls: string;
  onMove: (direction: -1 | 1) => void;
  className?: string;
}) {
  return (
    <div className={`st-controls ${className}`}>
      <p className="st-count" aria-live="polite">
        <span className="sr-only">{label}: page </span>
        {page} / {pages}
      </p>
      <button type="button" className="st-arrow" aria-controls={controls} aria-label={`Previous ${label}`} disabled={atStart} onClick={() => onMove(-1)}>
        <img src={`${ICON}/slider-prev.svg`} alt="" width={16} height={16} />
      </button>
      <button type="button" className="st-arrow" aria-controls={controls} aria-label={`Next ${label}`} disabled={atEnd} onClick={() => onMove(1)}>
        <img src={`${ICON}/slider-next.svg`} alt="" width={16} height={16} />
      </button>
    </div>
  );
}

function Dashes({ page, pages }: { page: number; pages: number }) {
  if (pages < 2) return null;
  return (
    <span className="st-dashes" aria-hidden="true">
      {Array.from({ length: Math.min(pages, 8) }, (_, index) => (
        <i key={index} className={index + 1 === page ? "is-on" : ""} />
      ))}
    </span>
  );
}

/**
 * One horizontal shelf slider (Figma 634:232): heading row, scroll-snap track (swipe on touch,
 * arrow keys when focused), the 5th card peeks. Count + dashes under the track on mobile.
 */
export function ProductSlider({
  id,
  title,
  note,
  products,
  viewAll,
  eagerFirst = false,
  headingLevel = "h2",
}: {
  id: string;
  title: string;
  note?: string;
  products: readonly StoreProduct[];
  viewAll?: { href: string; label: string };
  eagerFirst?: boolean;
  headingLevel?: "h2" | "h3";
}) {
  const track = useRef<HTMLUListElement>(null);
  const trackId = `${id}-track`;
  const { page, pages, atStart, atEnd } = useSliderPages(track, products.length);
  const headingId = `${id}-heading`;
  const move = (direction: -1 | 1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };
  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget) return;
    const el = track.current;
    if (el && (event.key === "Home" || event.key === "End")) {
      event.preventDefault();
      el.scrollTo({ left: event.key === "Home" ? 0 : el.scrollWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    }
  }
  const count = `${products.length} item${products.length === 1 ? "" : "s"}`;
  return (
    <section className="st-slider" id={id} aria-labelledby={headingId}>
      <div className="st-slider-head">
        <div className="st-slider-title">
          <StoreHeading as={headingLevel} id={headingId}>
            {title}
          </StoreHeading>
          {(note ?? count) ? <p className="st-slider-note">{note ?? count}</p> : null}
        </div>
        <div className="st-slider-right">
          {viewAll ? (
            <Link href={viewAll.href} className="st-viewall">
              <span className="st-viewall-long">{viewAll.label}</span>
              <span className="st-viewall-short" aria-hidden="true">
                View all
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          ) : null}
          <SliderControls label={title.toLowerCase()} page={page} pages={pages} atStart={atStart} atEnd={atEnd} controls={trackId} onMove={move} className="st-controls-desk" />
        </div>
      </div>
      <ul className="st-track" id={trackId} ref={track} tabIndex={0} aria-label={`${title}: ${count}. Use the arrow keys, Home and End to scroll.`} onKeyDown={onKeyDown}>
        {products.map((product, index) => (
          <li key={product.id} className="st-track-item">
            <ProductCard product={product} eager={eagerFirst && index < 4} />
          </li>
        ))}
      </ul>
      <div className="st-slider-foot">
        <span className="st-slider-foot-count">{note === undefined ? count : `${page} / ${pages}`}</span>
        <Dashes page={page} pages={pages} />
      </div>
    </section>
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
 * Sticky search + filter bar (Figma 634:201 / 636:1391): instant search, brand, shelf, sort.
 * Brand, shelf and sort only (owner rule: no availability or licensing filters).
 */
export function StoreFilterBar({
  state,
  onChange,
  brands,
  resultCount,
  countNoun = "items",
  placeholder = "Search the store — brand, product or part",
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
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const query = window.matchMedia?.("(max-width: 700px)");
    if (!query) return;
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  const shownPlaceholder = narrow ? placeholder.split(" — ")[0] : placeholder;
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
          placeholder={shownPlaceholder}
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
        <button type="submit" className="st-btn st-btn-red st-search-go">
          Search
        </button>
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
              Clear filters — {activeFilters} {activeFilters === 1 ? "is" : "are"} active
            </li>
          ) : null}
          <li>Search the live US catalogue on SA–USA: we can bring it in</li>
          <li>Ask us on WhatsApp — we may have it on order</li>
        </ul>
        <div className="st-actions">
          <button type="button" className="st-btn st-btn-red" onClick={onClear}>
            Clear filters
          </button>
          <Link href={term ? `/usa?q=${encodeURIComponent(term)}#search` : "/usa"} className="st-btn st-btn-outline">
            Search SA–USA <span aria-hidden="true">→</span>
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
        <Link href="/usa" className="st-btn st-btn-red">
          Search SA–USA <span aria-hidden="true">→</span>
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
export function StoreQuote({ product, open, onClose }: { product: StoreProduct; open: boolean; onClose: () => void }) {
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
          lines: [{ name: `${product.brand} ${product.title}`, code: `store:${product.slug}`, qty }],
          message: [
            `Store item: ${product.brand} ${product.title}`,
            `Shelf: ${shelfLabel(product.shelf)}`,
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
          <button type="submit" className="st-btn st-btn-red st-btn-block" disabled={!ready || loading || busy}>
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
