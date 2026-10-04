import { useState } from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import type { CollectionItem } from "@/lib/catalogue";
import type { ShelfLive } from "@/lib/category-shelf";

const zar = new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR" });

export function ProductCard({
  item,
  index = 0,
  quote = false,
  live = null,
}: {
  item: CollectionItem;
  index?: number;
  quote?: boolean;
  live?: ShelfLive | null;
}) {
  const quoting = quote || Boolean(live);
  const visual = (
    <>
      <div className="product-visual">
        <span className="product-index">
          {String(index + 1).padStart(2, "0")} / {item.brand.toUpperCase()}
        </span>
        {item.imageKind === "brand" && <span className="product-media-label">Brand mark</span>}
        {live ? null : <ArrowUpRight className="product-arrow" size={20} />}
        {item.image ? (
          <img
            src={item.image}
            alt={item.imageAlt || `${item.brand} ${item.name}`}
            width={item.width || undefined}
            height={item.height || undefined}
            loading="lazy"
          />
        ) : (
          <strong className="brand-wordmark">{item.brand}</strong>
        )}
      </div>
      <div className="product-description">
        <div>
          <span className="eyebrow">{live?.category || item.category}</span>
          <h3>{item.name}</h3>
          <span className="product-brand-name">{item.brand}</span>
          {live ? <span className="product-price">{zar.format(live.listPriceZar)}</span> : null}
        </div>
        {quoting ? null : (
          <span className="round-arrow">
            <ArrowRight size={18} />
          </span>
        )}
      </div>
    </>
  );

  if (!quoting) {
    return (
      <Link
        className={`product-card range-${item.imageKind || "product"}-image ${item.imageDark ? "product-image-dark" : ""}`}
        href={`/collection/${item.slug}`}
      >
        {visual}
      </Link>
    );
  }

  return (
    <article
      className={`product-card shelf-quote${live ? " is-quote" : ""} range-${item.imageKind || "product"}-image ${item.imageDark ? "product-image-dark" : ""}`}
    >
      {visual}
      <ShelfQuote item={item} live={live} />
    </article>
  );
}

/** Quote request only. Nothing is added to a basket. */
function ShelfQuote({ item, live }: { item: CollectionItem; live?: ShelfLive | null }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");

  async function requestQuote() {
    if (!signedIn || busy) return;
    if (live && !live.code) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          live
            ? {
                source: "shelf",
                specFamily: live.shelf,
                lines: [{ name: item.name, code: live.code, qty: 1 }],
                message: "Shelf product quote.",
              }
            : {
                source: "shelf-card",
                brandSlug: item.brandSlug,
                specFamily: item.brandSlug,
                lines: [{ name: `${item.brand} ${item.name}`.trim(), ...(item.sku ? { code: item.sku } : {}), qty: 1 }],
                message: `Shelf quote (${item.category}): ${item.brand} ${item.name}.`,
                acceptTerms: true,
                website: "",
              },
        ),
      });
      const data = (await response.json()) as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shelf-quote-actions">
      {doneId ? (
        <p className="shelf-quote-status" role="status">
          Quote received ({doneId.slice(0, 8).toUpperCase()}).
        </p>
      ) : signedIn ? (
        <button type="button" className="button red small" disabled={busy} onClick={() => void requestQuote()}>
          Request a quote <ArrowUpRight size={16} />
        </button>
      ) : loading ? (
        <button type="button" className="button red small" disabled>
          Sign in to get a quote <ArrowUpRight size={16} />
        </button>
      ) : (
        <Link className="button red small" href="/account">
          Sign in to get a quote <ArrowUpRight size={16} />
        </Link>
      )}
      {error ? (
        <p className="shelf-quote-status" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
