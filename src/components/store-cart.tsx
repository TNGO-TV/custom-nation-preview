import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { SiteFooter, SiteHeader, Link } from "@/components/site-chrome";
import { formatStorePrice, storeChangePath, storeProductPath, type StoreProduct } from "@/lib/store";
import { ORDER_TERMS_HEADING, ORDER_TERMS_ITEMS, ORDER_TERMS_VERSION } from "@/lib/order-terms";
import { useClientAuth } from "@/components/client-auth";
import type { StorePicks } from "@/lib/store-choices";
import { ProductPhoto, StoreBar, StoreHeading } from "@/components/store-blocks";
import "@/styles/deferred.css";
import "@/styles/store.css";

export type CartLine = { /** Names the line: the same product with other options is another line. */ line: string; product: StoreProduct; picks: StorePicks; choices: [string, string][]; quantity: number; lineTotalCents: number };
export type CartSnapshot = {
  items: CartLine[];
  totalCents: number;
  itemCount: number;
  /** The team checks this order before an invoice is raised. */
  needsApproval?: boolean;
  /** Names of items that can no longer be ordered. */
  unavailable?: string[];
};

const EMPTY_CART: CartSnapshot = { items: [], totalCents: 0, itemCount: 0 };

function snapshotOf(data: Record<string, unknown>): CartSnapshot {
  return {
    items: Array.isArray(data.items) ? (data.items as CartLine[]) : [],
    totalCents: Number(data.totalCents || 0),
    itemCount: Number(data.itemCount || 0),
    needsApproval: data.needsApproval === true,
    unavailable: Array.isArray(data.unavailable) ? data.unavailable.map(String) : [],
  };
}

function announceCart(snap: CartSnapshot) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(CART_EVENT, { detail: snap }));
}

const CART_KEY_STORAGE = "cn_store_cart_key_v1";
const CART_EVENT = "cn-store-cart-updated";

function guestCartKey(): string {
  if (typeof window === "undefined") return "";
  let key = window.localStorage.getItem(CART_KEY_STORAGE) || "";
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(key)) {
    key = `cn_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
    window.localStorage.setItem(CART_KEY_STORAGE, key);
  }
  return key;
}

function cartHeaders(): Record<string, string> {
  const key = guestCartKey();
  return {
    accept: "application/json",
    "content-type": "application/json",
    ...(key ? { "x-cn-cart-key": key } : {}),
  };
}

export async function fetchStoreCart(): Promise<CartSnapshot> {
  const res = await fetch("/api/store/cart", { headers: cartHeaders(), credentials: "same-origin" });
  if (!res.ok) return EMPTY_CART;
  return snapshotOf(await res.json());
}

export async function mutateStoreCart(body: Record<string, unknown>): Promise<CartSnapshot> {
  const res = await fetch("/api/store/cart", {
    method: "POST",
    headers: cartHeaders(),
    credentials: "same-origin",
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Could not update cart.");
  const snap = snapshotOf(data);
  announceCart(snap);
  return snap;
}

export function openCartDrawer() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cn-store-cart-open"));
  }
}

export function useStoreCart() {
  const [cart, setCart] = useState<CartSnapshot>(EMPTY_CART);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    try {
      setCart(await fetchStoreCart());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<CartSnapshot>).detail;
      if (detail) setCart(detail);
    };
    window.addEventListener(CART_EVENT, onUpdate);
    return () => window.removeEventListener(CART_EVENT, onUpdate);
  }, [reload]);

  return { cart, loading, reload };
}

/** Changes one line of the cart; `busyId` is the line being changed. */
function useCartEdit() {
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");
  async function updateQty(line: CartLine, quantity: number) {
    setBusyId(line.line);
    setErr("");
    try {
      await mutateStoreCart({ action: quantity <= 0 ? "remove" : "set", productId: line.product.id, picks: line.picks, quantity });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusyId("");
    }
  }
  return { busyId, err, updateQty };
}

/** What the client chose on a product. */
function Chosen({ choices }: { choices: [string, string][] }) {
  return choices.length ? (
    <dl className="st-chosen">
      {choices.map(([name, answer]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{answer}</dd>
        </div>
      ))}
    </dl>
  ) : null;
}

/** One product in the cart, the same in the drawer and on the cart page. */
function CartLineRow({ line, busy, onChange, onOpen }: { line: CartLine; busy: boolean; onChange: (line: CartLine, quantity: number) => Promise<void>; onOpen?: () => void }) {
  const { product, picks, choices, quantity, lineTotalCents } = line;
  return (
    <li className="st-line">
      <ProductPhoto product={product} sizes="120px" className="st-line-photo" />
      <div>
        <p className="st-card-meta">{product.brand}</p>
        <Link className="st-line-name" href={storeProductPath(product)} onClick={onOpen}>
          {product.title}
        </Link>
        <Chosen choices={choices} />
        {choices.length ? (
          <a className="st-change" href={storeChangePath(product, picks)}>
            Change options<span className="sr-only"> of {product.title}</span>
          </a>
        ) : null}
        <div className="st-line-qty">
          <button type="button" disabled={busy || quantity <= 1} onClick={() => void onChange(line, quantity - 1)} aria-label={`One less ${product.title}`}>
            −
          </button>
          <span aria-live="polite">{quantity}</span>
          <button type="button" disabled={busy} onClick={() => void onChange(line, quantity + 1)} aria-label={`One more ${product.title}`}>
            +
          </button>
          <button type="button" className="st-line-remove" disabled={busy} onClick={() => void onChange(line, 0)} aria-label={`Remove ${product.title}`}>
            Remove
          </button>
        </div>
      </div>
      <span className="st-line-total">{formatStorePrice(lineTotalCents)}</span>
    </li>
  );
}

/** Native modal cart drawer (accessible <dialog>, Esc + backdrop dismiss, overscroll contained). */
export function StoreCartDrawer() {
  const { cart } = useStoreCart();
  const { busyId, err, updateQty } = useCartEdit();
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener("cn-store-cart-open", onOpen);
    return () => window.removeEventListener("cn-store-cart-open", onOpen);
  }, []);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        className="st-cart-trigger"
        onClick={() => setOpen(true)}
        aria-label={`Open cart (${cart.itemCount} items)`}
      >
        Cart
        {cart.itemCount > 0 ? <span className="st-cart-badge">{cart.itemCount}</span> : null}
      </button>

      <dialog
        ref={dialogRef}
        className="st-cart-dialog"
        aria-labelledby="st-cart-title"
        onClose={() => setOpen(false)}
      >
        <div className="st-cart-panel">
          <div className="st-cart-head">
            <StoreHeading id="st-cart-title">Your cart</StoreHeading>
            <button type="button" className="st-icon-btn" onClick={() => setOpen(false)} aria-label="Close cart">
              <X size={18} />
            </button>
          </div>
          {err ? <p className="st-cart-err" role="alert">{err}</p> : null}
          {cart.items.length === 0 ? (
            <div className="st-cart-empty">
              <p>Your cart is empty.</p>
              <p className="st-cart-sub">Add what you want from any shelf, then submit your order.</p>
            </div>
          ) : (
            <ul className="st-cart-list">
              {cart.items.map((line) => (
                <CartLineRow key={line.line} line={line} busy={busyId === line.line} onChange={updateQty} onOpen={() => setOpen(false)} />
              ))}
            </ul>
          )}
          <div className="st-cart-foot">
            <div className="st-cart-total">
              <span>Order total</span>
              <strong>{formatStorePrice(cart.totalCents)}</strong>
            </div>
            <p className="st-cart-note">You pay by EFT from your invoice, after you confirm the order.</p>
            <div className="st-cart-actions">
              <Link href="/store/cart" className="st-btn st-btn-outline" onClick={() => setOpen(false)}>
                View cart
              </Link>
              {cart.items.length > 0 ? (
                <Link href="/store/checkout" className="st-btn st-btn-red" onClick={() => setOpen(false)}>
                  Order
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Shared Order & Import Acknowledgment box rendered on /store/checkout and /account quote acceptance. */
export function OrderTermsBox({
  checked,
  onChange,
  id = "cn-order-terms",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
}) {
  return (
    <section className="st-terms-box" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>{ORDER_TERMS_HEADING}</h2>
      <ol className="st-terms-list">
        {ORDER_TERMS_ITEMS.map((item) => (
          <li key={item.number}>
            <p>{item.text}</p>
            {item.subitems?.length ? (
              <ul className="st-terms-sub">
                {item.subitems.map((sub) => (
                  <li key={sub.label}>
                    <strong>{sub.label}.</strong> {sub.text}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ol>
      <label className="st-terms-check" htmlFor={id}>
        <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} required />
        <span>I have read and acknowledge all five points above before confirming and paying for my order.</span>
      </label>
    </section>
  );
}

export function StoreCartPageView() {
  const { cart, loading } = useStoreCart();
  const { busyId, err, updateQty } = useCartEdit();

  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <StoreBar shelves={[]} cart={<Link href="/store" className="st-btn st-btn-outline">Back to the store</Link>} />
        <div className="st-wrap">
          <StoreHeading as="h1">Your cart</StoreHeading>
          {err ? <div className="st-cart-err" role="alert">{err}</div> : null}
          {cart.unavailable?.length ? (
            <div className="st-cart-err" role="alert">{cart.unavailable.join(", ")} can no longer be ordered, so it isn’t in your cart.</div>
          ) : null}
          {loading ? (
            <p>Loading your cart…</p>
          ) : cart.items.length === 0 ? (
            <div className="st-empty-card">
              <p>Your cart is empty.</p>
              <Link href="/store" className="st-btn st-btn-red">Browse the shelves</Link>
            </div>
          ) : (
            <div className="st-checkout-grid">
              <ul className="st-checkout-items">
                {cart.items.map((line) => (
                  <CartLineRow key={line.line} line={line} busy={busyId === line.line} onChange={updateQty} />
                ))}
              </ul>
              <aside className="st-checkout-summary">
                <h2>Your order</h2>
                <div className="st-cart-total">
                  <span>Total</span>
                  <strong>{formatStorePrice(cart.totalCents)}</strong>
                </div>
                <p className="st-cart-note">
                  {cart.needsApproval ? "We check this order first, then email your EFT invoice." : "You get your EFT invoice as soon as you confirm the order."}
                </p>
                <Link href="/store/checkout" className="st-btn st-btn-red">
                  Order
                </Link>
              </aside>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

export function StoreCheckoutPageView() {
  const { cart, loading, reload } = useStoreCart();
  const auth = useClientAuth();
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [idempotencyKey] = useState(() => `st_${crypto.randomUUID()}`);
  const [confirmed, setConfirmed] = useState<{
    order: Record<string, unknown>;
    invoice: Record<string, unknown> | null;
    eft: Record<string, unknown> | null;
  } | null>(null);

  // The confirmation replaces a long form, so bring its heading into view and to screen readers.
  const confirmHeading = useRef<HTMLHeadingElement | null>(null);
  useEffect(() => {
    if (!confirmed) return;
    window.scrollTo({ top: 0 });
    confirmHeading.current?.focus({ preventScroll: true });
  }, [confirmed]);

  async function submitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!termsAccepted) {
      setError("Please tick the acknowledgment box before confirming your order.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/store/checkout", {
        method: "POST",
        headers: cartHeaders(),
        credentials: "same-origin",
        body: JSON.stringify({
          termsAccepted: true,
          termsVersion: ORDER_TERMS_VERSION,
          idempotencyKey,
          expectedTotalCents: cart.totalCents,
          notes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        auth.openAuth({ returnTo: "/store/checkout" });
        return;
      }
      if (res.status === 409 && data.cart) announceCart(snapshotOf(data.cart));
      if (!res.ok) throw new Error(data.error || "Could not place your order. Please try again.");
      setConfirmed({ order: data.order, invoice: data.invoice, eft: data.eft });
      await reload();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page">
        <StoreBar shelves={[]} cart={<Link href="/store" className="st-btn st-btn-outline">Back to the store</Link>} />
        <div className="st-wrap">
          {confirmed ? (
            <section className="st-confirm-card">
              <h1 className="st-heading" ref={confirmHeading} tabIndex={-1}>
                <span className="st-pipe" aria-hidden="true">
                  |
                </span>{" "}
                {confirmed.invoice ? "Order confirmed" : "We have your order"}
              </h1>
              {confirmed.invoice ? (
                <p>
                  Your EFT invoice <strong>{String(confirmed.invoice.number)}</strong> is in your client space, and we’ve emailed you a copy from{" "}
                  <strong>sales@customnation.co.za</strong>.
                </p>
              ) : (
                <p>
                  We check order <strong>{String(confirmed.order.reference)}</strong> first, then email your EFT invoice from <strong>sales@customnation.co.za</strong>. Please don’t pay
                  anything yet.
                </p>
              )}
              <div className="st-cart-total">
                <span>Total</span>
                <strong>{formatStorePrice(Number(confirmed.order.total_cents || 0))}</strong>
              </div>
              {!confirmed.invoice ? null : confirmed.eft && confirmed.eft.accountNumber ? (
                <div className="st-eft-box">
                  <h2>Pay by EFT</h2>
                  <dl>
                    <div><dt>Bank</dt><dd>{String(confirmed.eft.bankName || "")}</dd></div>
                    <div><dt>Account name</dt><dd>{String(confirmed.eft.accountName || "")}</dd></div>
                    <div><dt>Account number</dt><dd>{String(confirmed.eft.accountNumber || "")}</dd></div>
                    <div><dt>Branch code</dt><dd>{String(confirmed.eft.branchCode || "")}</dd></div>
                    <div><dt>Reference</dt><dd><strong>{String(confirmed.invoice?.number || confirmed.order.reference)}</strong></dd></div>
                  </dl>
                </div>
              ) : (
                <p className="st-cart-note">
                  We’ll send our banking details separately. Please don’t pay until you have them, then use{" "}
                  <strong>{String(confirmed.invoice.number)}</strong> as your reference.
                </p>
              )}
              <div className="st-cart-actions">
                <Link href="/account" className="st-btn st-btn-red">Open your client space</Link>
                <Link href="/store" className="st-btn st-btn-outline">Back to store</Link>
              </div>
            </section>
          ) : loading ? (
            <p>Loading checkout…</p>
          ) : cart.items.length === 0 ? (
            <div className="st-empty-card">
              <p>Your cart is empty.</p>
              <Link href="/store" className="st-btn st-btn-red">Browse the shelves</Link>
            </div>
          ) : (
            <form onSubmit={submitOrder} className="st-checkout-grid">
              <div>
                <StoreHeading as="h1">Confirm your order</StoreHeading>
                {cart.unavailable?.length ? (
                  <div className="st-cart-err" role="alert">{cart.unavailable.join(", ")} can no longer be ordered, so it isn’t in this order.</div>
                ) : null}
                {error ? <div className="st-cart-err" role="alert">{error}</div> : null}

                {!auth.user ? (
                  <div className="st-signin-prompt">
                    <p>Sign in with your email &amp; WhatsApp code to confirm your order and receive your EFT invoice in your client space.</p>
                    <button type="button" className="st-btn st-btn-red" onClick={() => auth.openAuth({ returnTo: "/store/checkout" })}>
                      Sign in to continue
                    </button>
                  </div>
                ) : (
                  <p className="st-signed-in-note">Ordering as <strong>{auth.user.name}</strong> ({auth.user.email})</p>
                )}

                <label className="st-field">
                  <span>Order notes, such as calibre, action footprint or your dealer (optional)</span>
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={2000} />
                </label>

                <OrderTermsBox checked={termsAccepted} onChange={setTermsAccepted} />
              </div>

              <aside className="st-checkout-summary">
                <h2>Your order</h2>
                <ul className="st-summary-list">
                  {cart.items.map(({ line, product, choices, quantity, lineTotalCents }) => (
                    <li key={line}>
                      <span>
                        {quantity} × {product.title}
                        <Chosen choices={choices} />
                      </span>
                      <strong>{formatStorePrice(lineTotalCents)}</strong>
                    </li>
                  ))}
                </ul>
                <div className="st-cart-total">
                  <span>Total</span>
                  <strong>{formatStorePrice(cart.totalCents)}</strong>
                </div>
                {cart.needsApproval ? (
                  <p className="st-cart-note">We check this order first, then email your EFT invoice. You pay nothing until then.</p>
                ) : null}
                <button
                  type="submit"
                  className="st-btn st-btn-red"
                  disabled={busy || !termsAccepted}
                >
                  {busy ? "Placing your order…" : cart.needsApproval ? "Place order" : "Confirm order & get EFT invoice"}
                </button>
              </aside>
            </form>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
