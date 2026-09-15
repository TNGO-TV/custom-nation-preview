import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { specialPriceLabel, type SpecialPublic } from "@/lib/catalogue";
import { salesPage, type SalesPageLayout } from "@/lib/sales-page";

export function SalesIndex({
  offers,
  layout = salesPage,
}: {
  offers: SpecialPublic[];
  layout?: SalesPageLayout;
}) {
  if (!offers.length) {
    return (
      <section className="wrap specials-empty">
        <p>{layout.emptyBody}</p>
        <div className="actions">
          <Link className="button red" href={layout.ctaHref}>
            {layout.ctaLabel} <ArrowUpRight size={19} />
          </Link>
          <Link className="text-link" href={layout.secondaryHref}>
            {layout.secondaryLabel} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="wrap catalogue-page">
      <div className="collection-grid specials-grid">
        {offers.map((offer) => (
          <SalesOfferCard offer={offer} key={offer.slug} />
        ))}
      </div>
    </section>
  );
}

export function SalesOfferCard({ offer }: { offer: SpecialPublic }) {
  return (
    <Link className="product-card special-card" href={`/specials/${offer.slug}`}>
      <div className="product-visual">
        {offer.image ? (
          <img src={offer.image} alt={offer.name} loading="lazy" decoding="async" />
        ) : (
          <strong className="brand-wordmark">{offer.name}</strong>
        )}
      </div>
      <div className="product-description">
        <div>
          <h3>{offer.name}</h3>
          {offer.summary ? <span className="product-brand-name">{offer.summary}</span> : null}
          <span className="special-price">{specialPriceLabel(offer.priceCents)}</span>
        </div>
        <span className="round-arrow">
          <ArrowRight size={18} />
        </span>
      </div>
    </Link>
  );
}

export function SalesOfferDetail({ offer }: { offer: SpecialPublic }) {
  const highlights = offer.highlights ?? [];
  return (
    <main id="main" className="wrap product-detail special-detail">
      <div className="breadcrumb">
        <Link href="/specials">Current specials</Link>
        <span>/</span>
        {offer.name}
      </div>
      <div className="product-detail-visual">
        {offer.image ? <img src={offer.image} alt={offer.name} /> : <strong className="brand-wordmark">{offer.name}</strong>}
      </div>
      <div className="detail-copy">
        <div>
          <h1>{offer.name.toUpperCase()}</h1>
          <p className="special-detail-price">{specialPriceLabel(offer.priceCents)}</p>
        </div>
        <div>
          {offer.summary ? <p className="special-summary">{offer.summary}</p> : null}
          {offer.description ? <p>{offer.description}</p> : null}
          {highlights.length ? (
            <ul className="special-highlights detail-highlights">
              {highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {offer.terms ? <p className="special-terms">{offer.terms}</p> : null}
          <Link className="button red" href="/customise">
            Build Your Rifle <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </main>
  );
}
