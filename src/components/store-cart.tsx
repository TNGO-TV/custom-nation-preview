import { useCallback, useEffect, useRef, useState } from "react";
import { ShoppingBag, Trash2, X, CheckCircle2, ArrowRight } from "lucide-react";
import { SiteFooter, SiteHeader, Link } from "@/components/site-chrome";
import { formatStorePrice, storeProductPath, type StoreProduct } from "@/lib/store";
import { ORDER_TERMS_HEADING, ORDER_TERMS_ITEMS, ORDER_TERMS_VERSION } from "@/lib/order-terms";
import { useClientAuth } from "@/components/client-auth";
import "@/styles/deferred.css";
import "@/styles/store.css";

export type CartLine = { product: StoreProduct; quantity: number; lineTotalCents: number };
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

/** Native modal Cart Drawer (accessible <dialog>, Esc + backdrop dismiss, overscroll contained). */
export function StoreCartDrawer() {
  const { cart } = useStoreCart();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");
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

  async function updateQty(productId: string, quantity: number) {
    setBusyId(productId);
    setErr("");
    try {
      await mutateStoreCart({ action: quantity <= 0 ? "remove" : "set", productId, quantity });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <>
      <button
        type="button"
        className="st-cart-trigger"
        onClick={() => setOpen(true)}
        aria-label={`Open cart (${cart.itemCount} items)`}
      >
        <ShoppingBag size={16} aria-hidden="true" />
        <span>Cart</span>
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
            <h1 id="st-cart-title">
              <span className="st-pipe" aria-hidden="true">|</span> Your Cart ({cart.itemCount})
            </h1>
            <button type="button" className="st-icon-btn" onClick={() => setOpen(false)} aria-label="Close cart">
              <X size={18} />
            </button>
          </div>
          {err ? <p className="st-cart-err" role="alert">{err}</p> : null}
          {cart.items.length === 0 ? (
            <div className="st-cart-empty">
              <p>Your cart is empty.</p>
              <p className="st-cart-sub">Add individual components from any shelf, then submit your order for an EFT invoice.</p>
            </div>
          ) : (
            <ul className="st-cart-list">
              {cart.items.map(({ product, quantity, lineTotalCents }) => (
                <li key={product.id} className="st-cart-row">
                  <div className="st-cart-row-info">
                    <Link href={storeProductPath(product)} onClick={() => setOpen(false)}>
                      <strong>{product.title}</strong>
                    </Link>
                    <span className="st-cart-meta">{product.brand}</span>
                    <span className="st-cart-price">{formatStorePrice(lineTotalCents)}</span>
                  </div>
                  <div className="st-cart-row-qty">
                    <button type="button" disabled={busyId === product.id} onClick={() => void updateQty(product.id, quantity - 1)} aria-label={`Decrease quantity for ${product.title}`}>−</button>
                    <span>{quantity}</span>
                    <button type="button" disabled={busyId === product.id} onClick={() => void updateQty(product.id, quantity + 1)} aria-label={`Increase quantity for ${product.title}`}>+</button>
                    <button type="button" className="st-cart-remove" disabled={busyId === product.id} onClick={() => void updateQty(product.id, 0)} aria-label={`Remove ${product.title}`}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="st-cart-foot">
            <div className="st-cart-total">
              <span>Order total</span>
              <strong>{formatStorePrice(cart.totalCents)}</strong>
            </div>
            <p className="st-cart-note">Pay by EFT from your invoice once confirmed.</p>
            <div className="st-cart-actions">
              <Link href="/store/cart" className="st-btn st-btn-outline" onClick={() => setOpen(false)}>
                View cart
              </Link>
              {cart.items.length > 0 ? (
                <Link href="/store/checkout" className="st-btn st-btn-red" onClick={() => setOpen(false)}>
                  Confirm order <ArrowRight size={15} />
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
  const [busyId, setBusyId] = useState("");
  const [err, setErr] = useState("");

  async function updateQty(productId: string, quantity: number) {
    setBusyId(productId);
    setErr("");
    try {
      await mutateStoreCart({ action: quantity <= 0 ? "remove" : "set", productId, quantity });
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <>
      <SiteHeader />
      <main id="main" className="hb-page st-page st-checkout-page">
        <div className="st-wrap">
          <p className="st-eyebrow"><span className="st-pipe">|</span> CUSTOM NATION STORE</p>
          <h1 className="st-page-h1">Your Cart</h1>
          {err ? <div className="st-cart-err" role="alert">{err}</div> : null}
          {cart.unavailable?.length ? (
            <div className="st-cart-err" role="alert">{cart.unavailable.join(", ")} can no longer be ordered, so it isn’t in your cart.</div>
          ) : null}
          {loading ? (
            <p>Loading your cart…</p>
          ) : cart.items.length === 0 ? (
            <div className="st-empty-card">
              <p>Your cart is empty.</p>
              <Link href="/store" className="st-btn st-btn-red">Browse components</Link>
            </div>
          ) : (
            <div className="st-checkout-grid">
              <div className="st-checkout-items">
                {cart.items.map(({ product, quantity, lineTotalCents }) => (
                  <article key={product.id} className="st-cart-page-row">
                    <div>
                      <p className="st-cart-meta">{product.brand}</p>
                      <h2><Link href={storeProductPath(product)}>{product.title}</Link></h2>
                      <p className="st-cart-price">{formatStorePrice(lineTotalCents)}</p>
                    </div>
                    <div className="st-cart-row-qty">
                      <button type="button" disabled={busyId === product.id} onClick={() => void updateQty(product.id, quantity - 1)} aria-label={`Decrease quantity for ${product.title}`}>−</button>
                      <span>{quantity}</span>
                      <button type="button" disabled={busyId === product.id} onClick={() => void updateQty(product.id, quantity + 1)} aria-label={`Increase quantity for ${product.title}`}>+</button>
                      <button type="button" className="st-cart-remove" disabled={busyId === product.id} onClick={() => void updateQty(product.id, 0)} aria-label="Remove">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <aside className="st-checkout-summary">
                <h2>Order summary</h2>
                <div className="st-cart-total">
                  <span>Total</span>
                  <strong>{formatStorePrice(cart.totalCents)}</strong>
                </div>
                <p className="st-cart-note">
                  {cart.needsApproval ? "We check this order first, then email your EFT invoice." : "You get your EFT invoice as soon as you confirm the order."}
                </p>
                <Link href="/store/checkout" className="st-btn st-btn-red" style={{ width: "100%", justifyContent: "center" }}>
                  Proceed to confirmation <ArrowRight size={15} />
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
      <main id="main" className="hb-page st-page st-checkout-page">
        <div className="st-wrap">
          {confirmed ? (
            <section className="st-confirm-card">
              <div className="st-confirm-head">
                <CheckCircle2 size={28} color="#ad322c" />
                <div>
                  <p className="st-eyebrow"><span className="st-pipe">|</span> ORDER CONFIRMED</p>
                  <h1 className="st-page-h1" ref={confirmHeading} tabIndex={-1}>
                    {confirmed.invoice ? `EFT Invoice ${String(confirmed.invoice.number)}` : `Order ${String(confirmed.order.reference)}`}
                  </h1>
                </div>
              </div>
              {confirmed.invoice ? (
                <p>
                  Your order <strong>{String(confirmed.order.reference)}</strong> has been logged. Your EFT invoice is in your client portal, and we’ve
                  emailed you a copy from <strong>sales@customnation.co.za</strong>.
                </p>
              ) : (
                <p>
                  We check this order first, then email your EFT invoice from <strong>sales@customnation.co.za</strong>. Please don’t pay anything yet.
                </p>
              )}
              <div className="st-cart-total" style={{ marginBlock: 20 }}>
                <span>{confirmed.invoice ? "Invoice Total" : "Order Total"}</span>
                <strong>{formatStorePrice(Number(confirmed.order.total_cents || 0))}</strong>
              </div>
              {!confirmed.invoice ? null : confirmed.eft && confirmed.eft.accountNumber ? (
                <div className="st-eft-box">
                  <h2>EFT Banking Details</h2>
                  <dl>
                    <div><dt>Bank</dt><dd>{String(confirmed.eft.bankName || "")}</dd></div>
                    <div><dt>Account Name</dt><dd>{String(confirmed.eft.accountName || "")}</dd></div>
                    <div><dt>Account Number</dt><dd>{String(confirmed.eft.accountNumber || "")}</dd></div>
                    <div><dt>Branch Code</dt><dd>{String(confirmed.eft.branchCode || "")}</dd></div>
                    <div><dt>Reference</dt><dd><strong>{String(confirmed.invoice?.number || confirmed.order.reference)}</strong></dd></div>
                  </dl>
                </div>
              ) : (
                <p className="st-cart-note">
                  We’ll send our banking details separately. Please don’t pay until you have them, then use{" "}
                  <strong>{String(confirmed.invoice.number)}</strong> as your reference.
                </p>
              )}
              <div className="st-cart-actions" style={{ marginTop: 24 }}>
                <Link href="/account" className="st-btn st-btn-red">Open client portal</Link>
                <Link href="/store" className="st-btn st-btn-outline">Back to store</Link>
              </div>
            </section>
          ) : loading ? (
            <p>Loading checkout…</p>
          ) : cart.items.length === 0 ? (
            <div className="st-empty-card">
              <p>Your cart is empty.</p>
              <Link href="/store" className="st-btn st-btn-red">Browse components</Link>
            </div>
          ) : (
            <form onSubmit={submitOrder} className="st-checkout-grid">
              <div>
                <p className="st-eyebrow"><span className="st-pipe">|</span> ORDER CONFIRMATION</p>
                <h1 className="st-page-h1">Confirm your order</h1>
                {cart.unavailable?.length ? (
                  <div className="st-cart-err" role="alert">{cart.unavailable.join(", ")} can no longer be ordered, so it isn’t in this order.</div>
                ) : null}
                {error ? <div className="st-cart-err" role="alert">{error}</div> : null}

                {!auth.user ? (
                  <div className="st-signin-prompt">
                    <p>Sign in with your email &amp; WhatsApp code to confirm your order and receive your EFT invoice in your client portal.</p>
                    <button type="button" className="st-btn st-btn-red" onClick={() => auth.openAuth({ returnTo: "/store/checkout" })}>
                      Sign in to continue
                    </button>
                  </div>
                ) : (
                  <p className="st-signed-in-note">Ordering as <strong>{auth.user.name}</strong> ({auth.user.email})</p>
                )}

                <label className="st-field">
                  <span>Order notes (optional — calibre, action footprint, preferred partner dealer)</span>
                  <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={2000} />
                </label>

                <OrderTermsBox checked={termsAccepted} onChange={setTermsAccepted} />
              </div>

              <aside className="st-checkout-summary">
                <h2>Components ({cart.itemCount})</h2>
                <ul className="st-summary-list">
                  {cart.items.map(({ product, quantity, lineTotalCents }) => (
                    <li key={product.id}>
                      <span>{quantity} × {product.title}</span>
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
                  style={{ width: "100%", justifyContent: "center", marginTop: 16 }}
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
