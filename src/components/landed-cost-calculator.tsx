import { useMemo, useState } from "react";
import { landedCost, type Origin } from "@/lib/landed-cost";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

/** One sample total. Never mount a price breakdown here. */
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
      <p className="usa-kicker">Estimate</p>
      <h3>Not listed?</h3>
      <p className="usa-lead">Type a USA or EU invoice. This sample is not a listed price.</p>
      <div className="usa-calc-fields">
        <label className="field">
          Invoice in US dollars
          <input inputMode="decimal" value={usd} onChange={(event) => setUsd(event.target.value)} placeholder="0.00" />
        </label>
        <label className="field">
          From
          <select value={origin} onChange={(event) => setOrigin(event.target.value as Origin)}>
            <option value="other">USA</option>
            <option value="eu">EU</option>
          </select>
        </label>
      </div>
      <dl className="usa-calc-lines usa-calc-public">
        <div>
          <dt>Sample total · ZAR</dt>
          <dd>{moneyZar(result.sellZar)}</dd>
        </div>
      </dl>
    </form>
  );
}
