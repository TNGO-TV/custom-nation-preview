import { useMemo, useState } from "react";
import { landedCost, type Origin } from "@/lib/landed-cost";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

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
      <p className="usa-kicker">LANDED COST</p>
      <h3>ESTIMATE.</h3>
      <p className="usa-lead">
        Typical imported price from this line sits about 20–30% under the usual South African shelf. Not a quote. Staff set the rate card in Operations.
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
          <dt>Estimated South African price</dt>
          <dd>{moneyZar(result.sellZar)}</dd>
        </div>
      </dl>
      <p className="field-help">Build the rifle for a firm quote. This number is an estimate only.</p>
    </form>
  );
}
