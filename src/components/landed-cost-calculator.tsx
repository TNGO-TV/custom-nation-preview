import "@/styles/usa-launch.css";
import { useEffect, useState } from "react";

type Origin = "eu" | "other";

function moneyZar(value: number) {
  return new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(value);
}

/** One sample total, worked out on the server. Never mount a price breakdown or rate here. */
export function LandedCostCalculator() {
  const [usd, setUsd] = useState("500");
  const [origin, setOrigin] = useState<Origin>("other");
  const [total, setTotal] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const amount = Number(usd);
    if (!Number.isFinite(amount) || amount < 0) {
      setTotal(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/usa/estimate?usd=${encodeURIComponent(String(amount))}&origin=${origin}`, { signal: controller.signal })
        .then(async (response) => {
          const body = (await response.json().catch(() => ({}))) as { totalZar?: number };
          if (!response.ok || typeof body.totalZar !== "number") throw new Error("unavailable");
          setTotal(body.totalZar);
          setFailed(false);
        })
        .catch((error) => {
          if ((error as Error).name !== "AbortError") setFailed(true);
        });
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [usd, origin]);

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
          <dd>{failed ? "Ask us for a quote" : total == null ? "…" : moneyZar(total)}</dd>
        </div>
      </dl>
    </form>
  );
}
