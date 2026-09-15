import { useMemo, useState } from "react";
import { landedCost, landedCostRates } from "@/lib/landed-cost";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

export function LandedCostCalculator() {
  const [usd, setUsd] = useState("500");
  const amount = Number(usd);
  const result = useMemo(() => landedCost(Number.isFinite(amount) ? amount : 0), [amount]);

  return (
    <form className="usa-calculator" onSubmit={(event) => event.preventDefault()}>
      <p className="usa-kicker">LANDED COST</p>
      <h3>ESTIMATE.</h3>
      <p className="usa-lead">
        Two duty calculations on FOB, then added. VAT on the SARS ATV. Freight $120 a unit on a 100-unit lot. Clearance R140. Wise mid-market. Not a quote.
      </p>
      <label className="field">
        US invoice · USD
        <input inputMode="decimal" value={usd} onChange={(event) => setUsd(event.target.value)} placeholder="0.00" />
      </label>
      {result.ready ? (
        <dl className="usa-calc-lines">
          <div><dt>FOB</dt><dd>{moneyZar(result.fobZar)}</dd></div>
          <div><dt>Customs 15%</dt><dd>{moneyZar(result.customsZar)}</dd></div>
          <div><dt>Ad valorem 9%</dt><dd>{moneyZar(result.adValoremZar)}</dd></div>
          <div><dt>VAT 15% of ATV</dt><dd>{moneyZar(result.vatZar)}</dd></div>
          <div><dt>Freight $120</dt><dd>{moneyZar(result.freightZar)}</dd></div>
          <div><dt>Clearance</dt><dd>{moneyZar(result.clearanceZar)}</dd></div>
          <div><dt>Landed</dt><dd>{moneyZar(result.landedZar)}</dd></div>
        </dl>
      ) : (
        <p className="usa-calc-result">{result.reason}</p>
      )}
    </form>
  );
}
