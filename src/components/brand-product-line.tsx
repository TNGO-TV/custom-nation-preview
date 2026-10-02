import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import { salesFor } from "@/lib/brand-sales";
import { brandTileForSlug, type BrandTileSku } from "@/lib/brand-tile-skus";
import { modelHousePhoto, photoHouseFit } from "@/lib/brand-house";

/**
 * Exclusive-brand product line.
 * The page shows house models (photo + name). The mapped company-2 tile is
 * used only inside the quote POST. Books codes are never printed.
 */
export function BrandProductLine({ brandSlug, cards = true }: { brandSlug: string; cards?: boolean }) {
  const sales = salesFor(brandSlug);
  const models = sales?.models ?? [];
  const tile = brandTileForSlug(brandSlug);
  const sellable = Boolean(tile?.defaultCode && tile.name);

  return (
    <section className="brand-product-line" aria-label={cards ? "Product line" : "Quote"}>
      {cards ? (
        <p className="eyebrow">
          <span className="red-line" />
          Product line
        </p>
      ) : null}
      {cards ? <h2>{sales?.collectionTitle || "Product line"}</h2> : null}
      {cards && models.length ? (
        <ol className="brand-product-slots">
          {models.map((model) => {
            const image = model.image || modelHousePhoto(model.slug);
            return (
              <li className="brand-product-tile" data-brand-slug={brandSlug} data-model={model.slug} key={model.slug}>
                <div className={`brand-product-visual${image ? " has-photo" : ""} house-frame fit-${image ? photoHouseFit(image) : "contain"}`}>
                  {image ? <img src={image} alt={model.name} loading="lazy" decoding="async" /> : null}
                </div>
                <div className="brand-product-copy">
                  <h3>{model.name}</h3>
                  {model.line ? <p>{model.line}</p> : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
      {sellable && tile ? (
        <BrandTileQuote brandSlug={brandSlug} tile={tile} />
      ) : (
        <p className="brand-product-note">
          {brandSlug === "voere"
            ? "VOERE has no company-2 product yet. Ask Operations when you want a quotation."
            : "A quotation for this house goes through the builder once you are signed in."}
        </p>
      )}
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
    <div className="brand-product-quote" data-brand-slug={brandSlug} data-sku-state="ready">
      <h3>{tile.label}</h3>
      {tile.name !== tile.label ? <p>{tile.name}</p> : null}
      {doneId ? (
        <p className="brand-product-note" role="status">
          Quote received ({doneId.slice(0, 8).toUpperCase()}). Operations reviews it before Books.
        </p>
      ) : signedIn ? (
        <>
          <button type="button" className="button red" disabled={busy} onClick={() => void requestQuote()}>
            Request a quote <ArrowUpRight size={18} />
          </button>
          {error ? (
            <p className="brand-product-note" role="alert">
              {error}
            </p>
          ) : null}
        </>
      ) : loading ? (
        <button type="button" className="button red" disabled>
          Sign in to get a quote <ArrowUpRight size={18} />
        </button>
      ) : (
        <Link className="button red" href="/account">
          Sign in to get a quote <ArrowUpRight size={18} />
        </Link>
      )}
    </div>
  );
}
