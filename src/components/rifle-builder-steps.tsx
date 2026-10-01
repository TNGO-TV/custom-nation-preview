import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, Check } from "lucide-react";
import {
  ACCESSORIES,
  ACTION_BOLT_FACE,
  ACTION_BRANDS,
  ACTION_HAND,
  ACTION_LENGTH,
  ACTION_MODELS,
  BARREL_BRANDS,
  GRAYBOE_MODELS,
  HARDY_BARREL_CALIBRES,
  HARDY_BARREL_CONTOURS,
  HARDY_BARREL_FAMILIES,
  HARDY_BARREL_LENGTHS,
  HARDY_BARREL_THREADS,
  HARDY_STOCKS,
  IBI_FAMILIES,
  KROSEG_MODELS,
  LW_CALIBRES,
  LW_CONTOURS,
  LW_FAMILY,
  LW_LENGTHS,
  LW_THREADS,
  ibiChoiceLists,
  MDT_MODELS,
  PROOF_CALIBRES,
  PROOF_CONTOURS,
  PROOF_LENGTHS,
  PROOF_THREADS,
  STOCK_FAMILIES,
  TRIGGER_BRANDS,
  TRIGGER_MODELS,
  type ColourChip,
  type PhotoCard,
  type RifleBuild,
  type StockModel,
} from "@/lib/rifle-builder";

export type BuilderStepId = "stock" | "action" | "barrel" | "trigger" | "accessories";

/** Option controls for one builder step. Catalogues live in rifle-builder only. */
export function BuilderStepFields({
  stepId,
  build,
  patch,
  screen,
  onScreen,
}: {
  stepId: BuilderStepId;
  build: RifleBuild;
  patch: (next: Partial<RifleBuild>) => void;
  /** Which row is on screen. The customise footer owns this. Sale pages keep their own. */
  screen?: number;
  onScreen?: (next: number) => void;
}) {
  const [localPane, setLocalPane] = useState<Record<string, number>>({});
  const requested = screen ?? localPane[stepId] ?? 0;

  function open(next: number) {
    if (onScreen) onScreen(next);
    else setLocalPane((prev) => ({ ...prev, [stepId]: next }));
  }

  const view = choiceView(stepId, build, patch, requested, open);

  return (
    <>
      {!onScreen && view.depth > 0 ? (
        <button type="button" className="text-link choice-back" onClick={() => open(view.depth - 1)}>
          <ArrowLeft size={16} />
          Back
        </button>
      ) : null}
      <ChoiceScreen key={stepId} screen={view.depth}>
        {view.node}
      </ChoiceScreen>
    </>
  );
}

function ChoiceScreen({ screen, children }: { screen: number; children: ReactNode }) {
  const prev = useRef(screen);
  const seen = useRef(false);
  const direction = !seen.current ? "none" : screen >= prev.current ? "forward" : "back";
  useEffect(() => {
    seen.current = true;
    prev.current = screen;
  }, [screen]);
  return (
    <div className="choice-stage" data-screen={screen}>
      <div key={screen} className={`choice-screen is-${direction}`}>
        {children}
      </div>
    </div>
  );
}

function choiceView(
  stepId: BuilderStepId,
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
): { depth: number; node: ReactNode } {
  if (stepId === "stock") return stockView(build, patch, requested, open);
  if (stepId === "action") return actionView(build, patch, requested, open);
  if (stepId === "barrel") return barrelView(build, patch, requested, open);
  if (stepId === "trigger") return triggerView(build, patch, requested, open);
  return {
    depth: 0,
    node: (
      <>
        <PhotoScroller
          items={ACCESSORIES}
          value=""
          multi={build.accessories}
          onToggle={(id) =>
            patch({
              accessories: build.accessories.includes(id)
                ? build.accessories.filter((item) => item !== id)
                : [...build.accessories, id],
            })
          }
        />
        <label className="field" style={{ marginTop: 20 }}>
          Other
          <input value={build.accessoryOther} onChange={(event) => patch({ accessoryOther: event.target.value })} placeholder="Optional" />
        </label>
      </>
    ),
  };
}

function stockModelsFor(family: string): StockModel[] {
  if (family === "grayboe") return GRAYBOE_MODELS;
  if (family === "kroseg") return KROSEG_MODELS;
  if (family === "mdt") return MDT_MODELS;
  if (family === "arc") {
    const image = STOCK_FAMILIES.find((item) => item.id === "arc")?.image || "";
    return [{ id: "xylo", name: "Xylo", image }];
  }
  if (family === "hardy") return HARDY_STOCKS.map((item) => ({ ...item }));
  return [];
}

function stockView(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
): { depth: number; node: ReactNode } {
  const models = stockModelsFor(build.stockFamily);
  const model = models.find((item) => item.id === build.stockModel);
  const depth = requested >= 2 && model?.colours?.length ? 2 : requested >= 1 && models.length ? 1 : 0;
  if (depth <= 0) {
    return {
      depth: 0,
      node: (
        <PhotoScroller
          items={STOCK_FAMILIES}
          value={build.stockFamily}
          onChange={(id) => {
            if (id !== build.stockFamily) {
              patch({
                stockFamily: id,
                stockModel: id === "arc" ? "xylo" : "",
                stockColour: "",
              });
            }
            open(1);
          }}
        />
      ),
    };
  }
  if (depth === 1) {
    return {
      depth: 1,
      node: (
        <PhotoScroller
          items={models}
          value={build.stockModel}
          rowClass={models.length > 4 ? "is-five" : undefined}
          onChange={(id) => {
            if (id !== build.stockModel) patch({ stockModel: id, stockColour: "" });
            const next = models.find((item) => item.id === id);
            if (next?.colours?.length) open(2);
          }}
        />
      ),
    };
  }
  return {
    depth: 2,
    node: <ColourScroller items={model?.colours || []} value={build.stockColour} onChange={(id) => patch({ stockColour: id })} />,
  };
}

function actionView(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
): { depth: number; node: ReactNode } {
  const models = ACTION_MODELS[build.actionBrand] || [];
  const depth = requested >= 2 && models.some((item) => item.id === build.actionModel) ? 2 : requested >= 1 && models.length ? 1 : 0;
  if (depth <= 0) {
    return {
      depth: 0,
      node: (
        <PhotoScroller
          items={ACTION_BRANDS}
          value={build.actionBrand}
          rowClass="is-five"
          onChange={(id) => {
            const same = id === build.actionBrand;
            const only = ACTION_MODELS[id]?.length === 1 ? ACTION_MODELS[id][0].id : "";
            if (!same) {
              patch({
                actionBrand: id,
                actionModel: only,
                actionLength: "",
                actionHand: "",
                actionBoltFace: "",
              });
            }
            open(1);
          }}
        />
      ),
    };
  }
  if (depth === 1) {
    return {
      depth: 1,
      node: (
        <PhotoScroller
          items={models}
          value={build.actionModel}
          onChange={(id) => {
            const same = id === build.actionModel;
            const lengths = id === "apollo-lite" ? ["Short"] : ACTION_LENGTH[build.actionBrand] || [];
            patch({
              actionModel: id,
              actionLength: same ? build.actionLength : lengths.length === 1 ? lengths[0] : "",
              actionHand: same ? build.actionHand : "",
              actionBoltFace: same ? build.actionBoltFace : "",
            });
            open(2);
          }}
        />
      ),
    };
  }
  const lengths = build.actionModel === "apollo-lite" ? ["Short"] : ACTION_LENGTH[build.actionBrand] || [];
  return {
    depth: 2,
    node: (
      <>
        <ChipRow label="Length" items={lengths} value={build.actionLength} onChange={(id) => patch({ actionLength: id })} />
        <ChipRow label="Hand" items={ACTION_HAND} value={build.actionHand} onChange={(id) => patch({ actionHand: id })} />
        <ChipRow
          label="Bolt face"
          items={ACTION_BOLT_FACE[build.actionBrand] || []}
          value={build.actionBoltFace}
          onChange={(id) => patch({ actionBoltFace: id })}
        />
      </>
    ),
  };
}

function barrelView(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
): { depth: number; node: ReactNode } {
  const familyReady = build.barrelFamily === "stainless" || build.barrelFamily === "carbon";
  const depth = !build.barrelBrand || requested <= 0 ? 0 : build.barrelBrand === "ibi" ? (requested >= 2 && familyReady ? 2 : 1) : 1;
  if (depth <= 0) {
    return {
      depth: 0,
      node: (
        <PhotoScroller
          items={BARREL_BRANDS}
          value={build.barrelBrand}
          onChange={(id) => {
            if (id !== build.barrelBrand) {
              patch({
                barrelBrand: id,
                barrelFamily: id === "lothar-walther" ? LW_FAMILY : "",
                barrelContour: "",
                barrelLength: "",
                barrelCalibre: "",
                barrelThread: "",
                barrelFluting: "",
                barrelNotes: "",
              });
            }
            open(1);
          }}
        />
      ),
    };
  }
  if (build.barrelBrand === "ibi" && depth === 1) {
    return {
      depth: 1,
      node: (
        <>
          <div className="field-label">Family</div>
          <div className="configurator-family" role="tablist" aria-label="Family">
            {IBI_FAMILIES.map((tab) => {
              const on = build.barrelFamily === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  className={on ? "selected" : ""}
                  onClick={() => {
                    if (!on) patch(selectIbiFamily(tab.id));
                    open(2);
                  }}
                >
                  {tab.name}
                  {on ? <Check size={14} /> : null}
                </button>
              );
            })}
          </div>
        </>
      ),
    };
  }
  if (build.barrelBrand === "ibi") {
    return {
      depth: 2,
      node: <BarrelSpecRows lists={ibiChoiceLists(build.barrelFamily)} build={build} patch={patch} fluting />,
    };
  }
  if (build.barrelBrand === "hardy") {
    return {
      depth: 1,
      node: (
        <>
          <ChipRow label="Family" items={HARDY_BARREL_FAMILIES} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
          <ChipRow label="Contour" items={HARDY_BARREL_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
          <ChipRow label="Length" items={HARDY_BARREL_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
          <ChipRow label="Calibre" items={HARDY_BARREL_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
          <ChipRow label="Thread" items={HARDY_BARREL_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
        </>
      ),
    };
  }
  if (build.barrelBrand === "proof") {
    return {
      depth: 1,
      node: (
        <>
          <ChipRow label="Family" items={["Carbon Fiber"]} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
          <ChipRow label="Contour" items={PROOF_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
          <ChipRow label="Length" items={PROOF_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
          <ChipRow label="Calibre" items={PROOF_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
          <ChipRow label="Thread" items={PROOF_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
        </>
      ),
    };
  }
  return {
    depth: 1,
    node: (
      <BarrelSpecRows
        lists={{ contours: LW_CONTOURS, lengths: LW_LENGTHS, calibres: LW_CALIBRES, threads: LW_THREADS }}
        build={build}
        patch={patch}
      />
    ),
  };
}

function triggerView(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
): { depth: number; node: ReactNode } {
  const models = TRIGGER_MODELS[build.triggerBrand] || [];
  const other = build.triggerKind === "other" && !build.triggerBrand;
  const depth = requested > 0 && (models.length > 0 || other) ? 1 : 0;
  if (depth <= 0) {
    return {
      depth: 0,
      node: (
        <>
          <PhotoScroller
            items={TRIGGER_BRANDS}
            value={build.triggerBrand}
            onChange={(id) => {
              const same = id === build.triggerBrand;
              patch({
                triggerBrand: id,
                triggerModel: same ? build.triggerModel : "",
                triggerKind: "",
                triggerLever: "",
                triggerOtherBrand: same ? build.triggerOtherBrand : "",
                triggerOtherModel: same ? build.triggerOtherModel : "",
              });
              open(1);
            }}
          />
          <div className="configurator-optional">
            <button
              type="button"
              className={build.triggerKind === "other" ? "selected" : ""}
              onClick={() => {
                patch({ triggerKind: "other", triggerLever: "", triggerBrand: "", triggerModel: "" });
                open(1);
              }}
            >
              Other trigger
              {build.triggerKind === "other" ? <Check size={14} /> : null}
            </button>
          </div>
        </>
      ),
    };
  }
  if (other) {
    return {
      depth: 1,
      node: (
        <div className="brief-field-pair" style={{ marginTop: 18 }}>
          <label className="field">
            Brand
            <input value={build.triggerOtherBrand} onChange={(event) => patch({ triggerOtherBrand: event.target.value })} />
          </label>
          <label className="field">
            Model
            <input value={build.triggerOtherModel} onChange={(event) => patch({ triggerOtherModel: event.target.value })} />
          </label>
        </div>
      ),
    };
  }
  return {
    depth: 1,
    node: (
      <PhotoScroller
        items={models}
        value={build.triggerModel}
        rowClass={models.length > 4 ? "is-five" : undefined}
        onChange={(id) => patch({ triggerModel: id, triggerKind: "", triggerLever: "" })}
      />
    ),
  };
}

function PhotoScroller({
  items,
  value,
  onChange,
  onToggle,
  multi,
  rowClass,
}: {
  items: PhotoCard[];
  value: string;
  onChange?: (id: string) => void;
  onToggle?: (id: string) => void;
  multi?: string[];
  rowClass?: string;
}) {
  if (!items.length) return null;

  function selected(id: string) {
    return multi ? multi.includes(id) : value === id;
  }

  function choose(id: string) {
    if (onToggle) onToggle(id);
    else onChange?.(id);
  }

  return (
    <div className={rowClass ? `photo-tile-row ${rowClass}` : "photo-tile-row"} role="listbox">
      {items.map((item) => {
        const on = selected(item.id);
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={on}
            aria-label={item.name}
            className={on ? "photo-tile is-on" : "photo-tile"}
            onClick={() => choose(item.id)}
          >
            <span className="photo-tile-well">{item.image ? <img src={item.image} alt="" /> : null}</span>
            <span className="photo-tile-caption">
              <strong>{item.name}</strong>
              {on ? <Check size={14} /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ColourScroller({
  items,
  value,
  onChange,
}: {
  items: ColourChip[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="colour-tile-row" role="listbox" aria-label="Colour">
      {items.map((item) => {
        const on = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={on}
            aria-label={item.name}
            className={on ? "colour-tile is-on" : "colour-tile"}
            onClick={() => onChange(item.id)}
          >
            <span className="colour-tile-well">{item.image ? <ColourPhoto src={item.image} /> : null}</span>
            <span className="colour-tile-caption">
              <strong>{item.name}</strong>
              {on ? <Check size={14} /> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ColourPhoto({ src }: { src: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return <img src={src} alt="" onError={() => setFailed(true)} />;
}

function selectIbiFamily(id: string): Partial<RifleBuild> {
  return {
    barrelFamily: id,
    barrelContour: "",
    barrelLength: "",
    barrelCalibre: "",
    barrelThread: "",
    barrelFluting: id === "carbon" ? "None" : "",
    barrelNotes: "",
  };
}

function BarrelSpecRows({
  lists,
  build,
  patch,
  fluting = false,
}: {
  lists: { contours: string[]; lengths: string[]; calibres: string[]; threads: string[]; fluting?: string[] };
  build: RifleBuild;
  patch: (next: Partial<RifleBuild>) => void;
  fluting?: boolean;
}) {
  return (
    <>
      <ChipRow label="Contour" items={lists.contours} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
      <ChipRow label="Length" items={lists.lengths} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
      <ChipRow label="Calibre" items={lists.calibres} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
      <ChipRow label="Thread" items={lists.threads} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
      {fluting ? (
        <ChipRow label="Fluting" items={lists.fluting || []} value={build.barrelFluting} onChange={(id) => patch({ barrelFluting: id })} />
      ) : null}
    </>
  );
}

function ChipRow({ label, items, value, onChange }: { label: string; items: string[]; value: string; onChange: (id: string) => void }) {
  return (
    <>
      <div className="field-label">{label}</div>
      <div className="configurator-family" role="listbox" aria-label={label}>
        {items.map((item) => (
          <button key={item} type="button" className={value === item ? "selected" : ""} onClick={() => onChange(item)}>
            {item}
            {value === item ? <Check size={14} /> : null}
          </button>
        ))}
      </div>
    </>
  );
}
