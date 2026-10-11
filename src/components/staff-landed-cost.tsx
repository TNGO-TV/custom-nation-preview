import { useEffect, useMemo, useState } from "react";
import { landedCost, type LandedCostRates, type Origin } from "@/lib/landed-cost";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

/** Staff-only desk. FX and freight are adjustable. Duty and VAT stay locked.\n * Do not mount on public PricingCard, specials, configurator, or /usa — public shows one indicative total only. */
export function StaffLandedCost() {
  const [rates, setRates] = useState<LandedCostRates | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/usa/rates", { cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json().catch(() => ({}))) as { rates?: LandedCostRates; error?: string };
        if (!response.ok || !body.rates) throw new Error(body.error || "The rate card could not be loaded.");
        setRates(body.rates);
      })
      .catch((err) => setError((err as Error).message));
  }, []);
  if (error) return <p className="notice error">{error}</p>;
  if (!rates) return <p className="loading-panel">Loading the rate card…</p>;
  return <StaffLandedCostDesk landedCostRates={rates} />;
}

function StaffLandedCostDesk({ landedCostRates }: { landedCostRates: LandedCostRates }) {
  const [usd, setUsd] = useState("500");
  const [origin, setOrigin] = useState<Origin>("other");
  const [usdZar, setUsdZar] = useState(String(landedCostRates.usdZar));
  const [freightUsd, setFreightUsd] = useState(String(landedCostRates.freightUsd));
  const [clearanceZar, setClearanceZar] = useState(String(landedCostRates.clearanceZar));
  const [marginPercent, setMarginPercent] = useState(String(landedCostRates.marginPercent));

  const card: LandedCostRates = {
    ...landedCostRates,
    usdZar: Number(usdZar) || 0,
    freightUsd: Number(freightUsd) || 0,
    clearanceZar: Number(clearanceZar) || 0,
    marginPercent: Number(marginPercent) || 0,
  };
  const amount = Number(usd);
  const result = useMemo(
    () => landedCost(Number.isFinite(amount) ? amount : 0, origin, card),
    [amount, origin, card.usdZar, card.freightUsd, card.clearanceZar, card.marginPercent],
  );

  return (
    <form className="usa-calculator" onSubmit={(event) => event.preventDefault()}>
      <p className="usa-kicker">OPERATIONS</p>
      <h3>LANDED COST DESK.</h3>
      <p className="usa-lead">
        Public pages only show the estimate. This desk is the rate card. Import duty and VAT stay locked. Change Wise FX, freight and clearance here before the next quote.
      </p>
      <label className="field">
        Invoice · USD
        <input inputMode="decimal" value={usd} onChange={(event) => setUsd(event.target.value)} />
      </label>
      <label className="field">
        Origin
        <select value={origin} onChange={(event) => setOrigin(event.target.value as Origin)}>
          <option value="other">USA</option>
          <option value="eu">EU</option>
        </select>
      </label>
      <label className="field">
        Wise FX · USDZAR
        <input inputMode="decimal" value={usdZar} onChange={(event) => setUsdZar(event.target.value)} />
      </label>
      <label className="field">
        Freight · USD / unit
        <input inputMode="decimal" value={freightUsd} onChange={(event) => setFreightUsd(event.target.value)} />
      </label>
      <label className="field">
        Clearance · ZAR
        <input inputMode="decimal" value={clearanceZar} onChange={(event) => setClearanceZar(event.target.value)} />
      </label>
      <label className="field">
        Margin · %
        <input inputMode="decimal" value={marginPercent} onChange={(event) => setMarginPercent(event.target.value)} />
      </label>
      <dl className="usa-calc-lines">
        <div><dt>FOB</dt><dd>{moneyZar(result.fobZar)}</dd></div>
        <div><dt>Customs {result.customsPercent}% · locked</dt><dd>{moneyZar(result.customsZar)}</dd></div>
        <div><dt>Luxury tax {landedCostRates.adValoremPercent}% · locked</dt><dd>{moneyZar(result.adValoremZar)}</dd></div>
        <div><dt>Freight</dt><dd>{moneyZar(result.freightZar)}</dd></div>
        <div><dt>Clearance</dt><dd>{moneyZar(result.clearanceZar)}</dd></div>
        <div><dt>VAT {landedCostRates.vatPercent}% · locked</dt><dd>{moneyZar(result.vatZar)}</dd></div>
        <div><dt>Cash at the border</dt><dd>{moneyZar(result.cashZar)}</dd></div>
        <div><dt>Net after VAT claim</dt><dd>{moneyZar(result.netZar)}</dd></div>
        <div><dt>Sell</dt><dd>{moneyZar(result.sellZar)}</dd></div>
      </dl>
      <p className="field-help">Duty and VAT are statutory. They are not editable. Saving this card to the worker comes next — do not put D1 or secrets in GitHub.</p>
    </form>
  );
}
