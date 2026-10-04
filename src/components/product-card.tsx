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
  live = null,
}: {
  item: CollectionItem;
  index?: number;
  live?: ShelfLive | null;
}) {
  const visual = (
    <div className="product-visual">
      <span className="product-index">
        {String(index + 1).padStart(2, "0")} / {item.brand.toUpperCase()}
      </span>
      {item.imageKind === "brand" && <span className="product-media-label">Brand mark</span>}
      {!live ? <ArrowUpRight className="product-arrow" size={20} /> : null}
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
  );
  const copy = (
    <div>
      <span className="eyebrow">{live?.category || item.category}</span>
      <h3>{item.name}</h3>
      <span className="product-brand-name">{item.brand}</span>
      {live ? <span className="product-price">{zar.format(live.listPriceZar)}</span> : null}
    </div>
  );
  if (!live) {
    return (
      <Link
        className={`product-card range-${item.imageKind || "product"}-image ${item.imageDark ? "product-image-dark" : ""}`}
        href={`/collection/${item.slug}`}
      >
        {visual}
        <div className="product-description">
          {copy}
          <span className="round-arrow">
            <ArrowRight size={18} />
          </span>
        </div>
      </Link>
    );
  }
  return (
    <article
      className={`product-card is-quote range-${item.imageKind || "product"}-image ${item.imageDark ? "product-image-dark" : ""}`}
    >
      {visual}
      <div className="product-description">
        {copy}
        <ShelfQuoteButton name={item.name} code={live.code} shelf={live.shelf} />
      </div>
    </article>
  );
}

function ShelfQuoteButton({ name, code, shelf }: { name: string; code: string; shelf: string }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");

  async function requestQuote() {
    if (!signedIn || !code) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "shelf",
          specFamily: shelf,
          lines: [{ name, code, qty: 1 }],
          message: "Shelf product quote.",
        }),
      });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (doneId) {
    return (
      <p className="product-quote-note" role="status">
        Quote received. We will send it for you to accept.
      </p>
    );
  }
  if (signedIn) {
    return (
      <div className="product-quote">
        <button type="button" className="button red" disabled={busy} onClick={() => void requestQuote()}>
          Request a quote <ArrowUpRight size={16} />
        </button>
        {error ? (
          <p className="product-quote-note" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    );
  }
  if (loading) {
    return (
      <button type="button" className="button red" disabled>
        Request a quote
      </button>
    );
  }
  return (
    <Link className="button red" href="/account">
      Sign in to request <ArrowUpRight size={16} />
    </Link>
  );
}
