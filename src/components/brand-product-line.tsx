import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import { brandTileForSlug, type BrandTileSku } from "@/lib/brand-tile-skus";

/**
 * Exclusive-brand product line. One company-2 tile per house.
 * Signed-in clients create an on-site quote with lines[].code.
 * Staff Send→Books is a later Ops step — this component never calls it.
 */
export function BrandProductLine({ brandSlug }: { brandSlug: string }) {
  const tile = brandTileForSlug(brandSlug);
  const sellable = Boolean(tile?.defaultCode && tile.name);

  return (
    <section className="brand-product-line" aria-label="Product line">
      <p className="eyebrow">
        <span className="red-line" />
        Product line
      </p>
      <h2>Product line</h2>
      <ol className="brand-product-slots">
        {sellable && tile ? (
          <BrandTileQuote brandSlug={brandSlug} tile={tile} />
        ) : (
          <li className="brand-product-tile is-disabled" data-brand-slug={brandSlug} data-sku-state="NO_ODOO_SKU">
            <div className="brand-product-visual" aria-hidden="true" />
            <div className="brand-product-copy">
              <h3>No company-2 SKU</h3>
              <p>
                {brandSlug === "voere" ? "VOERE" : "This brand"} has no Books product on company 2 yet. This tile cannot
                request a quotation.
              </p>
              <button type="button" className="button outline" disabled>
                Quote unavailable
              </button>
            </div>
          </li>
        )}
      </ol>
    </section>
  );
}

function BrandTileQuote({ brandSlug, tile }: { brandSlug: string; tile: BrandTileSku }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");
  const code = tile.defaultCode || "";

  async function requestQuote() {
    if (!signedIn || !code) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "brand-tile",
          brandSlug,
          lines: [{ name: tile.name, code, qty: 1 }],
          message: `Brand page product tile (${brandSlug}).`,
          specFamily: brandSlug,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; id?: string; error?: string; code?: string };
      if (!response.ok || !data.id) {
        throw new Error(data.error || "Please try again.");
      }
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li
      className="brand-product-tile"
      data-brand-slug={brandSlug}
      data-default-code={code}
      data-sku-state="ready"
    >
      <div className={`brand-product-visual${tile.image ? " has-photo" : ""}`}>
        {tile.image ? <img src={tile.image} alt={tile.label} loading="lazy" decoding="async" /> : null}
      </div>
      <div className="brand-product-copy">
        <h3>{tile.label}</h3>
        {tile.name !== tile.label ? <p>{tile.name}</p> : null}
        <p className="brand-product-code">Code {code}</p>
        {doneId ? (
          <p className="brand-product-note" role="status">
            Quote received ({doneId.slice(0, 8).toUpperCase()}). Operations reviews it before Books. Code {code}.
          </p>
        ) : (
          <>
            {signedIn ? (
              <button type="button" className="button red" disabled={busy} onClick={() => void requestQuote()}>
                Request a quote <ArrowUpRight size={18} />
              </button>
            ) : (
              <button type="button" className="button red" disabled title="Register and sign in to request a quote">
                Request a quote <ArrowUpRight size={18} />
              </button>
            )}
            {!loading && !signedIn ? (
              <p className="field-help">
                <Link href="/account">Sign in</Link> to request a quote. Operations reviews it before Books.
              </p>
            ) : null}
            {error ? (
              <p className="brand-product-note" role="alert">
                {error}
              </p>
            ) : null}
          </>
        )}
      </div>
    </li>
  );
}
