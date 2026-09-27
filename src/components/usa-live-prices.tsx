import { usaLivePriceCopy } from "@/lib/usa-buy-shell";

/** Open places on the line. No house, no code, no price until a brand is named. */
const USA_EMPTY_SHELLS = [0, 1, 2, 3] as const;

export function UsaLivePrices() {
  const copy = usaLivePriceCopy;
  return (
    <section id="usa-live-prices" className="usa-line" aria-label="USA products" data-usa-prices="empty">
      <div className="usa-section-head">
        <div>
          <p className="usa-kicker">{copy.eyebrow}</p>
          <h2>
            {copy.title} <em>{copy.subtitle}</em>
          </h2>
        </div>
        <p className="usa-lead">{copy.body}</p>
      </div>
      <ul className="usa-price-grid">
        {USA_EMPTY_SHELLS.map((slot) => (
          <li key={slot} className="usa-product-shell" data-shell="empty" data-price-state="empty">
            <div className="usa-price-visual" aria-hidden="true" />
            <div className="usa-price-copy">
              <h3 className="usa-shell-title" aria-hidden="true">
                <span className="usa-shell-name" />
              </h3>
              <p className="usa-price-figure">
                <span>
                  {copy.priceLabel} · {copy.currencyName}
                </span>
                <strong className="is-hold">{copy.priceHold}</strong>
              </p>
              <span className="usa-shell-cta">{copy.request}</span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
