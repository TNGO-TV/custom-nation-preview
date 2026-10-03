import { useEffect, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { CpqPriceCard } from "@/components/cpq-shell";
import { hardyNameFits, matchingListPrice, type CompanyPriceRow } from "@/lib/brand-config-price";

export type ConfigTile = { id: string; name: string; image?: string };

export type { CompanyPriceRow };

/** Company-2 list rows. Empty when the book has no usable prices. */
export function useCompanyPriceRows() {
  const [rows, setRows] = useState<CompanyPriceRow[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/usa/prices", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (data?.currency !== "ZAR" || data?.companyId !== 2 || !Array.isArray(data.items)) {
          setRows([]);
          return;
        }
        setRows(
          data.items.flatMap((item: { defaultCode?: string; listPriceZar?: number; name?: string }) => {
            const listPriceZar = typeof item.listPriceZar === "number" ? item.listPriceZar : 0;
            if (!item.defaultCode || !(listPriceZar > 0)) return [];
            return [
              {
                defaultCode: item.defaultCode,
                listPriceZar,
                name: item.name ?? "",
                companyId: 2,
              },
            ];
          }),
        );
      })
      .catch(() => setRows([]));
    return () => controller.abort();
  }, []);

  return rows;
}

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
  rows,
  modelName,
  colourName,
}: {
  rows: CompanyPriceRow[] | null;
  modelName: string;
  colourName: string;
}) {
  if (!rows) return null;
  const price = matchingListPrice(rows, /kroseg/i, [modelName, colourName].filter(Boolean));
  if (price.kind === "priced") return <CpqPriceCard totalZar={price.totalZar} />;
  return <QuoteOnRequest />;
}

export function HardyPrice({ rows, modelName }: { rows: CompanyPriceRow[] | null; modelName: string }) {
  if (!rows || !modelName) return null;
  const price = matchingListPrice(rows, /hardy/i, [modelName], (name) => hardyNameFits(name, modelName));
  if (price.kind === "priced") return <CpqPriceCard totalZar={price.totalZar} />;
  return null;
}
