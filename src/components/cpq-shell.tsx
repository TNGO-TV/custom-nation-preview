import { formatZar } from "@/lib/configurator-price";

const CPQ_STEPS = [
  { id: "stock", label: "Stock" },
  { id: "action", label: "Action" },
  { id: "barrel", label: "Barrel" },
  { id: "trigger", label: "Trigger" },
  { id: "glass", label: "Glass" },
] as const;

/** Rand price. Holds until a company-2 list price is known for the whole build. */
export function CpqPriceCard({ totalZar }: { totalZar: number | null }) {
  const live = typeof totalZar === "number" && Number.isFinite(totalZar) && totalZar > 0;
  return (
    <div className="cpq-price-card" data-price-state={live ? "live" : "hold"}>
      <p className="cpq-price-figure">
        <span>Price · ZAR</span>
        <strong className={live ? undefined : "is-hold"}>{live ? formatZar(totalZar) : "Price when live"}</strong>
      </p>
    </div>
  );
}

/** Shared sale and staff configurator. Options, house photo, rand price. */
export function CpqShell() {
  return (
    <div className="cpq-shell">
      <div className="cpq-stage">
        <section className="cpq-panel cpq-visual" aria-label="House photo">
          <p className="eyebrow">
            <span className="red-line" />
            Visual
          </p>
          <div className="cpq-photo-well" aria-hidden="true" />
        </section>
        <aside className="cpq-panel cpq-price" aria-label="Price">
          <p className="eyebrow">
            <span className="red-line" />
            Price
          </p>
          <CpqPriceCard totalZar={null} />
          <button className="button red cpq-submit" type="button" disabled>
            Request quote
          </button>
        </aside>
      </div>
      <section className="cpq-panel" aria-label="Options">
        <p className="eyebrow">
          <span className="red-line" />
          Options
        </p>
        <div className="cpq-scroller" role="list">
          {CPQ_STEPS.map((step, index) => (
            <div className="cpq-step" role="listitem" key={step.id}>
              <small>{String(index + 1).padStart(2, "0")}</small>
              <strong>{step.label}</strong>
              <span>Not chosen</span>
            </div>
          ))}
        </div>
      </section>
      <section className="cpq-panel" aria-label="Selected specs">
        <p className="eyebrow">
          <span className="red-line" />
          Specs
        </p>
        <ol className="cpq-specs">
          {CPQ_STEPS.map((step) => (
            <li key={step.id}>
              <span>{step.label}</span>
              <strong>Not chosen</strong>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
