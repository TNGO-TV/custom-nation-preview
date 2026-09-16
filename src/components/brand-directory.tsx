import { usePublishedContent } from "@/lib/use-published-content";
import { useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { brandPath, normalizeSearch, type Brand } from "@/lib/catalogue";
import { associatedLine } from "@/lib/associated-sales";
import { brandHousePhoto } from "@/lib/brand-house";

export function BrandDirectory({
  relationship = "exclusive",
}: {
  relationship?: "exclusive" | "associated";
}) {
  const { exclusiveBrands, associatedBrands } = usePublishedContent();
  const brands = relationship === "exclusive" ? exclusiveBrands : associatedBrands;
  const categories = ["all", ...[...new Set(brands.flatMap((b) => b.categories))]];
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const visible = brands.filter(
    (b) =>
      (category === "all" || b.categories.includes(category)) &&
      normalizeSearch(`${b.name} ${b.shortName} ${b.origin} ${b.categories.join(" ")}`).includes(
        normalizeSearch(query),
      ),
  );

  return (
    <section className="wrap makers-directory">
      <div className="range-controls">
        <label className="range-search">
          <Search size={19} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a brand…"
            aria-label="Find a brand"
          />
          {query ? (
            <button className="icon-button" type="button" onClick={() => setQuery("")} aria-label="Clear brand search">
              <X size={16} />
            </button>
          ) : null}
        </label>
        <select
          className="range-select"
          value={category}
          aria-label="Filter brands by category"
          onChange={(e) => setCategory(e.target.value)}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c === "all" ? "All categories" : c}
            </option>
          ))}
        </select>
        <span className="range-count" aria-live="polite">
          {visible.length} of {brands.length} brands
        </span>
      </div>
      <div className={`makers-grid ${relationship === "exclusive" ? "house-makers" : ""}`}>
        {visible.map((brand) =>
          relationship === "exclusive" ? (
            <Link key={brand.slug} href={brandPath(brand.slug)} className="maker-card house-maker">
              <BrandCardInner brand={brand} relationship={relationship} linked />
            </Link>
          ) : (
            <article id={brand.slug} className="maker-card" key={brand.slug}>
              <BrandCardInner brand={brand} relationship={relationship} linked={false} />
            </article>
          ),
        )}
      </div>
      {!visible.length && (
        <div className="empty-state">
          <Search />
          <h3>No brands match your search.</h3>
          <p>Try another name or browse all categories.</p>
          <button
            className="button dark"
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
            }}
          >
            Show all brands
          </button>
        </div>
      )}
    </section>
  );
}

function BrandCardInner({
  brand: b,
  relationship,
  linked,
}: {
  brand: Brand;
  relationship: "exclusive" | "associated";
  linked: boolean;
}) {
  const line = relationship === "associated" ? associatedLine(b.slug, b.description) : b.description;
  const photo = relationship === "exclusive" ? brandHousePhoto(b.slug) : "";
  return (
    <>
      <div className={photo ? "maker-photo" : `maker-logo ${b.logoDark ? "dark-logo" : ""}`}>
        {photo ? (
          <img src={photo} alt="" loading="lazy" width={640} height={420} />
        ) : b.logo ? (
          <img src={b.logo} alt={`${b.name} logo`} loading="lazy" width={b.logoWidth} height={b.logoHeight} />
        ) : (
          <strong className="brand-wordmark">{b.shortName}</strong>
        )}
        {linked ? <ArrowUpRight size={20} /> : null}
      </div>
      <div className="maker-card-copy">
        <div className="maker-origin">{b.origin}</div>
        <h2>{b.name}</h2>
        <p>{line}</p>
        <div className="maker-card-foot">
          <span>{b.categories.join(" / ")}</span>
          {linked ? (
            <span>
              Meet {b.shortName} <ArrowUpRight size={14} />
            </span>
          ) : (
            <Link href="/customise">
              Fit it in the build <ArrowUpRight size={14} />
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
