import { type ReactNode } from "react";
import { Check } from "lucide-react";
import type { CompanyPriceRow } from "@/lib/brand-config-price";

export type ConfigTile = { id: string; name: string; image?: string };

export type { CompanyPriceRow };

export function QuoteOnRequest() {
  return <p className="brand-config-quote">Quote on request</p>;
}

export function BrandConfigSplit({
  label,
  children,
  aside,
}: {
  label: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="brand-config-split" aria-label={label}>
      <div className="brand-config-block">{children}</div>
      {aside ?? <aside className="brand-config-reserve" aria-hidden="true" />}
    </section>
  );
}

/** Equal wells. The name sits under the photo. No code on the image. */
export function ConfigTiles({
  items,
  value,
  onChange,
  label,
  shape = "model",
}: {
  items: ConfigTile[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  shape?: "model" | "colour";
}) {
  const shown = value ? items.filter((item) => item.id === value) : items;
  if (!shown.length) return null;
  return (
    <div
      className={shape === "colour" ? "brand-config-colours" : "brand-config-models"}
      role="listbox"
      aria-label={label}
    >
      {shown.map((item) => {
        const on = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={on}
            aria-label={item.name}
            className={on ? "brand-config-tile is-on" : "brand-config-tile"}
            onClick={() => {
              if (!on) onChange(item.id);
            }}
          >
            <span className={shape === "colour" ? "brand-config-well is-colour" : "brand-config-well"}>
              {item.image ? <img src={item.image} alt={item.name} /> : null}
            </span>
            <span className="brand-config-caption">
              <strong>{item.name}</strong>
              {on ? <Check size={14} /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function ChangeChoice({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="text-link" onClick={onClick}>
      {label}
    </button>
  );
}

export function ChoiceChips({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: string[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <>
      <p className="brand-config-label">{label}</p>
      <div className="brand-config-chips" role="listbox" aria-label={label}>
        {items.map((item) => {
          const on = item === value;
          return (
            <button
              key={item}
              type="button"
              role="option"
              aria-selected={on}
              aria-label={item}
              className={on ? "is-on" : undefined}
              onClick={() => onChange(on ? "" : item)}
            >
              {item}
              {on ? <Check size={12} /> : null}
            </button>
          );
        })}
      </div>
    </>
  );
}

export function KrosegPrice({
  modelName,
  colourName,
}: {
  rows?: CompanyPriceRow[] | null;
  modelName: string;
  colourName: string;
}) {
  // Quote only: no price to the client, ever (Jonathan, 13 Oct 2026).
  void modelName;
  void colourName;
  return <QuoteOnRequest />;
}

export function HardyPrice({ modelName }: { rows?: CompanyPriceRow[] | null; modelName: string }) {
  void modelName;
  return null;
}
