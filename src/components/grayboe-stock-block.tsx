import { useEffect, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { CpqPriceCard } from "@/components/cpq-shell";
import { priceForBuild } from "@/lib/configurator-price";
import {
  GRAYBOE_MODELS,
  emptyBuild,
  type RifleBuild,
} from "@/lib/rifle-builder";

/** Same inlet list as the main rifle configurator stock step. */
export const GRAYBOE_INLETS = [
  "Rem 700 / 700 Clone Short Action",
  "Rem 700 / 700 Clone Long Action",
  "Howa 1500 Short Action",
  "Howa 1500 Long Action",
  "Tikka T3 / T3X",
  "Mossberg Patriot Short Action",
  "Ruger American Short Action",
  "Ruger American Long Action",
  "Savage 110 Short Action",
  "Savage 110 Long Action",
] as const;

function inletLength(inlet: string) {
  if (/long action/i.test(inlet)) return "Long";
  if (inlet) return "Short";
  return "";
}

/**
 * Compact Grayboe picker for /brands/grayboe.
 * Photos come from GRAYBOE_MODELS — the same catalog as /customise.
 * When the Drive pack is mapped onto GB-01 / colour numbers, both pages use those files.
 */
export function GrayboeStockBlock() {
  const [modelId, setModelId] = useState("");
  const [colourId, setColourId] = useState("");
  const [inlet, setInlet] = useState("");
  const [priceBook, setPriceBook] = useState<unknown[]>([]);

  const model = GRAYBOE_MODELS.find((item) => item.id === modelId);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/usa/prices", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (data?.currency !== "ZAR" || data?.companyId !== 2 || !Array.isArray(data.items)) return;
        setPriceBook(
          data.items.map((item: { defaultCode?: string; listPriceZar?: number; name?: string }) => ({
            defaultCode: item.defaultCode,
            listPriceZar: item.listPriceZar,
            name: item.name,
            companyId: 2,
          })),
        );
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const build: RifleBuild = useMemo(
    () => ({
      ...emptyBuild(),
      stockFamily: modelId ? "grayboe" : "",
      stockModel: modelId,
      stockColour: colourId,
      actionLength: modelId === "phoenix-2" ? inletLength(inlet) : "",
    }),
    [modelId, colourId, inlet],
  );
  const price = useMemo(() => priceForBuild(build, priceBook), [build, priceBook]);

  return (
    <section className="grayboe-stock-split" aria-label="Choose a Grayboe stock">
      <div className="grayboe-stock-block">
        <p className="eyebrow">
          <span className="red-line" />
          Build this stock
        </p>
        <h2>Stock. Colour. Inlet.</h2>

        <div className="grayboe-stock-models" role="listbox" aria-label="Stock">
          {GRAYBOE_MODELS.map((item, index) => {
            const on = item.id === modelId;
            const no = `GB-${String(index + 1).padStart(2, "0")}`;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={on}
                aria-label={`${no} ${item.name}`}
                className={on ? "grayboe-stock-tile is-on" : "grayboe-stock-tile"}
                onClick={() => {
                  setModelId(item.id);
                  setColourId("");
                  setInlet("");
                }}
              >
                <span className="grayboe-stock-well">
                  {item.image ? <img src={item.image} alt="" /> : <span className="grayboe-stock-no">{no}</span>}
                </span>
                <span className="grayboe-stock-caption">
                  <small>{no}</small>
                  <strong>{item.name}</strong>
                  {on ? <Check size={14} /> : null}
                </span>
              </button>
            );
          })}
        </div>

        {model ? (
          <>
            <p className="grayboe-stock-label">Colour</p>
            <div className="grayboe-stock-colours" role="listbox" aria-label="Colour">
              {model.colours.map((colour, index) => {
                const on = colour.id === colourId;
                const no = `GB-${model.id.toUpperCase()}-${String(index + 1).padStart(2, "0")}`;
                return (
                  <button
                    key={colour.id}
                    type="button"
                    role="option"
                    aria-selected={on}
                    aria-label={`${no} ${colour.name}`}
                    className={on ? "grayboe-colour-tile is-on" : "grayboe-colour-tile"}
                    onClick={() => setColourId(colour.id)}
                  >
                    <span className="grayboe-colour-well">
                      <span>{no}</span>
                    </span>
                    <strong>{colour.name}</strong>
                    {on ? <Check size={12} /> : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        {model && colourId ? (
          <>
            <p className="grayboe-stock-label">Inlet</p>
            <div className="grayboe-stock-inlets" role="listbox" aria-label="Inlet">
              {GRAYBOE_INLETS.map((item) => {
                const on = item === inlet;
                return (
                  <button
                    key={item}
                    type="button"
                    role="option"
                    aria-selected={on}
                    className={on ? "is-on" : undefined}
                    onClick={() => setInlet(item)}
                  >
                    {item}
                    {on ? <Check size={12} /> : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        <CpqPriceCard totalZar={price.state === "live" ? price.totalZar : null} />
      </div>

      <aside className="grayboe-stock-reserve" aria-label="Reserved">
        <p className="eyebrow">
          <span className="red-line" />
          Reserved
        </p>
        <p>This half stays empty until you place the next block.</p>
      </aside>
    </section>
  );
}
