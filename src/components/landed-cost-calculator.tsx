import { useMemo, useState } from "react";
import { landedCost, landedCostRates, type Origin } from "@/lib/landed-cost";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

export function LandedCostCalculator() {
  const [usd, setUsd] = useState("500");
  const [origin, setOrigin] = useState<Origin>("eu");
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
        EU origin with papers is duty free plus 9% luxury tax. VAT is charged on the total and claimed back. Then we add 35%. Not a quote.
      </p>
      <label className="field">
        Invoice · USD
        <input inputMode="decimal" value={usd} onChange={(event) => setUsd(event.target.value)} placeholder="0.00" />
      </label>
      <label className="field">
        Origin
        <select value={origin} onChange={(event) => setOrigin(event.target.value as Origin)}>
          <option value="eu">EU / UK — 0% customs + 9% luxury</option>
          <option value="other">USA / rest — 15% customs + 9% luxury</option>
        </select>
      </label>
      <dl className="usa-calc-lines">
        <div><dt>FOB at Wise {landedCostRates.usdZar}</dt><dd>{moneyZar(result.fobZar)}</dd></div>
        <div><dt>Customs {result.customsPercent}%</dt><dd>{moneyZar(result.customsZar)}</dd></div>
        <div><dt>Luxury tax 9%</dt><dd>{moneyZar(result.adValoremZar)}</dd></div>
        <div><dt>Freight $120</dt><dd>{moneyZar(result.freightZar)}</dd></div>
        <div><dt>Clearance</dt><dd>{moneyZar(result.clearanceZar)}</dd></div>
        <div><dt>VAT 15% on the total</dt><dd>{moneyZar(result.vatZar)}</dd></div>
        <div><dt>Cash at the border</dt><dd>{moneyZar(result.cashZar)}</dd></div>
        <div><dt>Net after VAT claim</dt><dd>{moneyZar(result.netZar)}</dd></div>
        <div><dt>Sell with 35%</dt><dd>{moneyZar(result.sellZar)}</dd></div>
        <div><dt>VAT back</dt><dd>about {result.vatRefundDays} days after the claim</dd></div>
      </dl>
    </form>
  );
}
