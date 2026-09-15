import { useMemo, useState } from "react";
import { landedCost, landedCostRates } from "@/lib/landed-cost";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

export function LandedCostCalculator() {
  const [usd, setUsd] = useState("");
  const amount = Number(usd);
  const result = useMemo(() => landedCost({ usd: Number.isFinite(amount) ? amount : 0 }), [amount]);
  const ratesReady = landedCostRates.usdZar > 0;

  return (
    <form className="usa-calculator" onSubmit={(event) => event.preventDefault()}>
      <p className="usa-kicker">LANDED COST</p>
      <h3>ESTIMATE.</h3>
      <p className="usa-lead">
        {ratesReady
          ? "US invoice to an estimated South African landed figure. Not a quote."
          : "The live rate card is not set. Enter a US amount if you want, but the figure stays Quoted later until Operations publishes rates."}
      </p>
      <label className="field">
        US invoice · USD
        <input
          inputMode="decimal"
          value={usd}
          onChange={(event) => setUsd(event.target.value)}
          placeholder="0.00"
        />
      </label>
      <p className="usa-calc-result">
        {!usd.trim() || !(amount > 0)
          ? "Enter the US amount."
          : result.ready
            ? moneyZar(result.zar)
            : result.reason}
      </p>
    </form>
  );
}
