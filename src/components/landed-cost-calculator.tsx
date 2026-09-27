import { useMemo, useState } from "react";
import { landedCost, type Origin } from "@/lib/landed-cost";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

/** Public indicative total only. Never mount duty / ad valorem / VAT / margin lines here — staff desk owns that. */
export function LandedCostCalculator() {
  const [usd, setUsd] = useState("500");
  const [origin, setOrigin] = useState<Origin>("other");
  const amount = Number(usd);
  const result = useMemo(
    () => landedCost(Number.isFinite(amount) ? amount : 0, origin),
    [amount, origin],
  );

  return (
    <form className="usa-calculator" onSubmit={(event) => event.preventDefault()}>
      <p className="usa-kicker">INDICATIVE</p>
      <h3>One South African figure.</h3>
      <p className="usa-lead">
        Sample estimate for a USA or EU invoice on this line. Not a live catalogue price. Not a quote. Custom Nation confirms the real figure for your request.
      </p>
      <label className="field">
        Invoice · USD
        <input inputMode="decimal" value={usd} onChange={(event) => setUsd(event.target.value)} placeholder="0.00" />
      </label>
      <label className="field">
        Origin
        <select value={origin} onChange={(event) => setOrigin(event.target.value as Origin)}>
          <option value="other">USA</option>
          <option value="eu">EU</option>
        </select>
      </label>
      <dl className="usa-calc-lines usa-calc-public">
        <div>
          <dt>Sample indicative landed · ZAR</dt>
          <dd>{moneyZar(result.sellZar)}</dd>
        </div>
      </dl>
      <p className="field-help">This number is an estimate only. Request a live price above for an item on the curated line.</p>
    </form>
  );
}
