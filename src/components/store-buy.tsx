import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ResponsiveImg } from "@/components/house-blocks";
import { Link } from "@/components/site-chrome";
import { ProductPhoto, Quantity, StoreHeading, StoreQuote, useStoreCartEnabled, WhatsAppButton } from "@/components/store-blocks";
import {
  asked,
  canChoose,
  chosenList,
  cleanPicks,
  DEFAULT_EXTRAS_HEADING,
  missing,
  NO_OPTIONS,
  openChoices,
  settle,
  standingFor,
  waitsFor,
  type StoreMenu,
  type StoreOptions,
  type StorePicks,
} from "@/lib/store-choices";
import { formatStorePrice, storeProductPath, type StoreImage, type StoreProduct } from "@/lib/store";

const NOT_AVAILABLE = "This combination is not available";

/** One spec. A list that depends on an earlier choice says so until that one is made. */
function Spec({ options, menu, picks, warn, onPick }: { options: StoreOptions; menu: StoreMenu; picks: StorePicks; warn: boolean; onPick: (value: string) => void }) {
  const id = useId();
  const ready = asked(menu, picks);
  const before = ready ? null : waitsFor(menu, options.menus, picks);
  if (!ready && !before) return null;
  const value = picks[menu.id] ?? "";
  const bad = warn && menu.required && !value.trim();
  const shared = {
    id,
    "data-menu": menu.id,
    value,
    disabled: !ready,
    "aria-invalid": bad || undefined,
    "aria-describedby": bad || menu.hint ? `${id}-help` : undefined,
    onChange: (event: { target: { value: string } }) => onPick(event.target.value),
  };
  return (
    <div className="st-spec">
      <label htmlFor={id}>
        {menu.name}
        {menu.required ? null : <span> (optional)</span>}
      </label>
      {menu.kind === "text" ? (
        <input {...shared} maxLength={80} autoComplete="off" />
      ) : (
        <select {...shared}>
          <option value="">{!ready ? `Choose ${before!.name.toLowerCase()} first` : menu.required ? "Choose" : "None"}</option>
          {ready
            ? openChoices(menu, picks).map((choice) => {
                const open = canChoose(options, menu, choice.name, picks);
                return (
                  <option key={choice.name} value={choice.name} disabled={!open}>
                    {choice.name}
                    {!open ? " (not available)" : choice.add_cents ? ` (+${formatStorePrice(choice.add_cents)})` : ""}
                  </option>
                );
              })
            : null}
        </select>
      )}
      {bad ? (
        <p id={`${id}-help`} className="st-spec-warn">
          {menu.kind === "text" ? "Fill in" : /^[aeiou]/i.test(menu.name) ? "Choose an" : "Choose a"} {menu.name.toLowerCase()}
        </p>
      ) : menu.hint ? (
        <p id={`${id}-help`} className="st-spec-hint">
          {menu.hint}
        </p>
      ) : null}
    </div>
  );
}

function Specs({ options, picks, warn, onPicks }: { options: StoreOptions; picks: StorePicks; warn: boolean; onPicks: (picks: StorePicks) => void }) {
  const groups: { title: string; menus: StoreMenu[] }[] = [];
  for (const menu of options.menus) {
    const last = groups[groups.length - 1];
    if (last && last.title === menu.group) last.menus.push(menu);
    else groups.push({ title: menu.group, menus: [menu] });
  }
  return (
    <>
      {groups
        .filter((group) => group.menus.some((menu) => asked(menu, picks) || waitsFor(menu, options.menus, picks)))
        .map((group) => (
          <fieldset key={group.menus[0].id} className="st-spec-group">
            {group.title ? <legend>{group.title}</legend> : null}
            {group.menus.map((menu) => (
              <Spec key={menu.id} options={options} menu={menu} picks={picks} warn={warn} onPick={(value) => onPicks(settle(options.menus, { ...picks, [menu.id]: value }))} />
            ))}
          </fieldset>
        ))}
    </>
  );
}

async function addLine(product: StoreProduct, picks: StorePicks, quantity: number, instead = "") {
  const { mutateStoreCart, openCartDrawer } = await import("@/components/store-cart");
  await mutateStoreCart({ action: "add", productId: product.id, picks: cleanPicks(picks), quantity, ...(instead ? { instead } : {}) });
  if (!instead) openCartDrawer();
}

/** The photos: one large, the others as small ones under it. */
export function Gallery({ product, images }: { product: StoreProduct; images: StoreImage[] }) {
  const [at, setAt] = useState(0);
  const shown = { ...product, images };
  return (
    <div className="st-gallery">
      <ProductPhoto key={at} product={shown} index={at} eager sizes="(max-width: 960px) 100vw, 55vw" className="st-stage" />
      {images.length > 1 ? (
        <div className="st-thumbs" role="group" aria-label={`${product.title} photos`}>
          {images.map((image, index) => (
            <button key={`${image.src}-${index}`} type="button" aria-pressed={index === at} aria-label={`Photo ${index + 1} of ${images.length}`} onClick={() => setAt(index)}>
              <ResponsiveImg src={image.src} alt="" decorative sizes="80px" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** Photos, price, the specs to choose, the way into the cart or to a quote, and what is offered with it. `specs` stands under them. */
export function StoreBuy({ product, specs }: { product: StoreProduct; specs: React.ReactNode }) {
  const cartEnabled = useStoreCartEnabled();
  const options = product.options ?? NO_OPTIONS;
  const extras = product.extraProducts ?? [];
  const [picks, setPicks] = useState<StorePicks>(() => settle(options.menus, {}));
  const [qty, setQty] = useState(1);
  const [warn, setWarn] = useState(false);
  const [told, setTold] = useState("");
  const [busy, setBusy] = useState(false);
  const [instead, setInstead] = useState("");
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [away, setAway] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const state = standingFor(product, picks);
  const quoted = state.priceCents === null;
  const versionImages = state.version?.images ?? [];
  const images = versionImages.length ? [...versionImages, ...product.images.filter((image) => !versionImages.some((other) => other.src === image.src))] : product.images;
  const blocked = state.complete && state.unavailable;

  useEffect(() => {
    if (quoted && !options.menus.length && window.location.hash === "#quote") setQuoteOpen(true);
  }, [quoted, options.menus.length]);
  // Coming from the cart to change a line: what was chosen is filled in, and saving replaces that line.
  useEffect(() => {
    const change = new URLSearchParams(window.location.search).get("change");
    if (!change || !options.menus.length) return;
    void import("@/components/store-cart")
      .then(({ fetchStoreCart }) => fetchStoreCart())
      .then((cart) => {
        const line = cart.items.find((item) => item.line === change && item.product.id === product.id);
        if (!line) return;
        setInstead(change);
        setPicks(settle(options.menus, line.picks));
        setQty(line.quantity);
      });
  }, [options.menus, product.id]);
  // The bar at the bottom stands in while the button itself is out of sight.
  useEffect(() => {
    const button = form.current?.querySelector("[type=submit]");
    if (!button) return;
    const watch = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    watch.observe(button);
    return () => watch.disconnect();
  }, []);

  async function go(event?: FormEvent) {
    event?.preventDefault();
    const [first] = missing(options.menus, picks);
    if (first) {
      setWarn(true);
      setTold("Choose every option first.");
      const field = form.current?.querySelector<HTMLElement>(`[data-menu="${first.id}"]:enabled`) ?? form.current?.querySelector<HTMLElement>("[data-menu]:enabled");
      field?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      field?.focus({ preventScroll: true });
      return;
    }
    if (blocked || busy) return;
    if (quoted) {
      setQuoteOpen((open) => !open || Boolean(event === undefined));
      return;
    }
    setBusy(true);
    setTold("");
    try {
      await addLine(product, picks, qty, instead);
      if (instead) window.location.assign("/store/cart");
      else setQty(1);
    } catch (error) {
      setTold(error instanceof Error ? error.message : "Could not add this to your cart. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const press = blocked ? "Not available" : quoted ? "Get Quote" : busy ? "Adding…" : instead ? "Save changes" : "Add to cart";
  const priceText = state.priceCents === null ? null : (
    <>
      {state.from ? <small>From </small> : null}
      {formatStorePrice(state.priceCents)}
    </>
  );
  const chosen = chosenList(options.menus, picks);
  const usable = quoted || cartEnabled;

  return (
    <section className="st-product" aria-labelledby="st-product-heading">
      <Gallery key={images[0]?.src ?? "none"} product={product} images={images} />
      <div className="st-buybox">
        <p className="st-buy-meta">{product.brand}</p>
        <h1 id="st-product-heading">{product.title}</h1>
        {quoted ? (
          <p className="st-buy-note">
            {options.menus.length ? "This item has no fixed price. Choose your options, request a quote and we reply in your client space." : "This item has no fixed price. Request a quote and we reply in your client space."}
          </p>
        ) : (
          <p className="st-buy-price" aria-live="polite">
            {priceText}
          </p>
        )}
        {product.summary ? <p className="st-buy-summary">{product.summary}</p> : null}
        {usable ? (
          <form ref={form} className="st-choose" onSubmit={(event) => void go(event)} noValidate>
            <Specs
              options={options}
              picks={picks}
              warn={warn}
              onPicks={(next) => {
                setPicks(next);
                setTold("");
              }}
            />
            {quoted ? (
              <button id="quote" type="submit" className="st-btn st-btn-ink st-btn-block" disabled={blocked} aria-expanded={quoteOpen} aria-controls="quote-panel">
                {press}
              </button>
            ) : (
              <div className="st-buy-row">
                <Quantity value={qty} onChange={setQty} />
                <button type="submit" className="st-btn st-btn-ink st-buy-add" disabled={blocked || busy}>
                  {press}
                </button>
              </div>
            )}
            {blocked || told ? (
              <p className="st-buy-told" role="alert">
                {blocked ? `${NOT_AVAILABLE}. Choose another.` : told}
              </p>
            ) : null}
          </form>
        ) : null}
        {quoted ? <StoreQuote product={product} choices={chosen} open={quoteOpen && state.complete} onClose={() => setQuoteOpen(false)} /> : null}
        <WhatsAppButton product={product} className="st-btn-block" />
        {extras.length ? (
          <section className="st-extras" aria-labelledby="st-extras-heading">
            <StoreHeading id="st-extras-heading">{options.heading || DEFAULT_EXTRAS_HEADING}</StoreHeading>
            <ul>
              {extras.map((extra) => (
                <Extra key={extra.id} product={extra} />
              ))}
            </ul>
          </section>
        ) : null}
        {specs}
      </div>
      {usable ? (
        <div className="st-bar" data-shown={away || undefined} inert={!away}>
          <span className="st-bar-photo">{images[0] ? <ResponsiveImg src={images[0].src} alt="" decorative sizes="58px" /> : null}</span>
          <p>
            <strong>{product.title}</strong>
            {options.menus.length ? <span>{chosen.map(([, value]) => value).join(", ") || "No options chosen yet"}</span> : null}
          </p>
          {priceText ? <strong className="st-bar-price">{priceText}</strong> : null}
          {quoted ? null : <Quantity value={qty} onChange={setQty} />}
          <button type="button" className="st-btn st-btn-ink" disabled={blocked || busy} onClick={() => void go()}>
            {state.complete ? press : "Choose options"}
          </button>
        </div>
      ) : null}
    </section>
  );
}

const INLINE = 3;

/** Something offered with this product. Its own options are chosen right here, unless there are many. */
function Extra({ product }: { product: StoreProduct }) {
  const cartEnabled = useStoreCartEnabled();
  const options = product.options ?? NO_OPTIONS;
  const [picks, setPicks] = useState<StorePicks>(() => settle(options.menus, {}));
  const [warn, setWarn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [told, setTold] = useState("");
  const box = useRef<HTMLLIElement>(null);
  const state = standingFor(product, picks);
  const href = storeProductPath(product);
  const many = options.menus.length > INLINE;
  const direct = !many && state.priceCents !== null && cartEnabled;
  const version = state.version?.images?.length ? { ...product, images: state.version.images } : product;

  async function add() {
    if (!state.complete) {
      setWarn(true);
      box.current?.querySelector<HTMLElement>("[data-menu]:enabled")?.focus();
      return;
    }
    if (state.unavailable) {
      setTold(`${NOT_AVAILABLE}.`);
      return;
    }
    setBusy(true);
    setTold("");
    try {
      await addLine(product, picks, 1);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 2200);
    } catch (error) {
      setTold(error instanceof Error ? error.message : "Could not add this to your cart. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <li ref={box} className="st-extra">
      <ProductPhoto product={version} sizes="84px" className="st-extra-photo" />
      <div>
        <Link className="st-line-name" href={href}>
          {product.title}
        </Link>
        {direct ? (
          <Specs
            options={options}
            picks={picks}
            warn={warn}
            onPicks={(next) => {
              setPicks(next);
              setTold("");
            }}
          />
        ) : null}
        {told ? (
          <p className="st-buy-told" role="alert">
            {told}
          </p>
        ) : null}
      </div>
      <div className="st-extra-buy">
        {state.priceCents === null ? null : (
          <strong>
            {state.from ? <small>From </small> : null}
            {formatStorePrice(state.priceCents)}
          </strong>
        )}
        {direct ? (
          <button type="button" className="st-btn st-btn-ink" disabled={busy} onClick={() => void add()}>
            {added ? "Added" : "Add"}
            <span className="sr-only">: {product.title}</span>
          </button>
        ) : (
          <Link className="st-btn st-btn-outline" href={href}>
            {state.priceCents === null ? "Get Quote" : "Options"}
            <span className="sr-only">: {product.title}</span>
          </Link>
        )}
      </div>
    </li>
  );
}
