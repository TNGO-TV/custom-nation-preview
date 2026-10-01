import { Check } from "lucide-react";
import {
  ACCESSORIES,
  ACTION_BOLT_FACE,
  ACTION_BRANDS,
  ACTION_HAND,
  ACTION_LENGTH,
  ACTION_MODELS,
  ARC_STOCK_MODELS,
  BARREL_BRANDS,
  GRAYBOE_MODELS,
  HARDY_BARREL_CALIBRES,
  HARDY_BARREL_CONTOURS,
  HARDY_BARREL_FAMILIES,
  HARDY_BARREL_LENGTHS,
  HARDY_BARREL_THREADS,
  HARDY_STOCKS,
  IBI_CALIBRES,
  IBI_CONTOURS,
  IBI_FAMILIES,
  IBI_FLUTING,
  IBI_LENGTHS,
  IBI_THREADS,
  KROSEG_MODELS,
  LW_CALIBRES,
  LW_CONTOURS,
  LW_LENGTHS,
  LW_THREADS,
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
}: {
  stepId: BuilderStepId;
  build: RifleBuild;
  patch: (next: Partial<RifleBuild>) => void;
}) {
  if (stepId === "stock") {
    return (
      <>
        <PhotoScroller
          prefix="ST"
          items={build.stockFamily ? STOCK_FAMILIES.filter((item) => item.id === build.stockFamily) : STOCK_FAMILIES}
          value={build.stockFamily}
          onChange={(id) => patch({ stockFamily: id, stockModel: "", stockColour: "" })}
        />
        {build.stockFamily ? (
          <button type="button" className="text-link" onClick={() => patch({ stockFamily: "", stockModel: "", stockColour: "" })}>
            Change family
          </button>
        ) : null}
        {build.stockFamily === "grayboe" ? (
          <StockModels
            models={GRAYBOE_MODELS}
            prefix="GB"
            build={build}
            patch={patch}
            colourPrefix={(model) => `GB-${model.id.toUpperCase()}`}
          />
        ) : null}
        {build.stockFamily === "kroseg" ? <StockModels models={KROSEG_MODELS} prefix="HY" build={build} patch={patch} /> : null}
        {build.stockFamily === "arc" ? <StockModels models={ARC_STOCK_MODELS} prefix="AM" build={build} patch={patch} /> : null}
        {build.stockFamily === "mdt" ? <StockModels models={MDT_MODELS} prefix="MD" build={build} patch={patch} /> : null}
        {build.stockFamily === "hardy" ? (
          <PhotoScroller prefix="HY" items={HARDY_STOCKS} value={build.stockModel} onChange={(id) => patch({ stockModel: id })} />
        ) : null}
      </>
    );
  }

  if (stepId === "action") {
    return (
      <>
        <PhotoScroller
          prefix="AC"
          items={ACTION_BRANDS}
          value={build.actionBrand}
          onChange={(id) =>
            patch({
              actionBrand: id,
              actionModel: ACTION_MODELS[id]?.length === 1 ? ACTION_MODELS[id][0].id : "",
              actionLength: ACTION_LENGTH[id]?.length === 1 ? ACTION_LENGTH[id][0] : "",
              actionHand: "",
              actionBoltFace: "",
            })
          }
        />
        {build.actionBrand && (ACTION_MODELS[build.actionBrand]?.length ?? 0) > 1 ? (
          <PhotoScroller
            prefix="AM"
            items={ACTION_MODELS[build.actionBrand]}
            value={build.actionModel}
            onChange={(id) => patch({ actionModel: id })}
          />
        ) : null}
        {build.actionBrand ? (
          <>
            <ChipRow
              label="Length"
              items={build.actionModel === "apollo-lite" ? ["Short"] : ACTION_LENGTH[build.actionBrand] || []}
              value={build.actionLength}
              onChange={(id) => patch({ actionLength: id })}
            />
            <ChipRow label="Hand" items={ACTION_HAND} value={build.actionHand} onChange={(id) => patch({ actionHand: id })} />
            <ChipRow
              label="Bolt face"
              items={ACTION_BOLT_FACE[build.actionBrand] || []}
              value={build.actionBoltFace}
              onChange={(id) => patch({ actionBoltFace: id })}
            />
          </>
        ) : null}
      </>
    );
  }

  if (stepId === "barrel") {
    return (
      <>
        <PhotoScroller
          prefix="BR"
          items={BARREL_BRANDS}
          value={build.barrelBrand}
          onChange={(id) =>
            patch({
              barrelBrand: id,
              barrelFamily: "",
              barrelContour: "",
              barrelLength: "",
              barrelCalibre: "",
              barrelThread: "",
              barrelFluting: "",
              barrelNotes: "",
            })
          }
        />
        {build.barrelBrand === "ibi" ? (
          <>
            <PhotoScroller prefix="BF" items={IBI_FAMILIES} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
            <ChipRow label="Contour" items={IBI_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
            <ChipRow label="Length" items={IBI_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
            <ChipRow label="Calibre" items={IBI_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
            <ChipRow label="Thread" items={IBI_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
            <ChipRow label="Fluting" items={IBI_FLUTING} value={build.barrelFluting} onChange={(id) => patch({ barrelFluting: id })} />
          </>
        ) : null}
        {build.barrelBrand === "hardy" ? (
          <>
            <ChipRow label="Family" items={HARDY_BARREL_FAMILIES} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
            <ChipRow label="Contour" items={HARDY_BARREL_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
            <ChipRow label="Length" items={HARDY_BARREL_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
            <ChipRow label="Calibre" items={HARDY_BARREL_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
            <ChipRow label="Thread" items={HARDY_BARREL_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
          </>
        ) : null}
        {build.barrelBrand === "proof" ? (
          <>
            <ChipRow label="Family" items={["Carbon Fiber"]} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
            <ChipRow label="Contour" items={PROOF_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
            <ChipRow label="Length" items={PROOF_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
            <ChipRow label="Calibre" items={PROOF_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
            <ChipRow label="Thread" items={PROOF_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
          </>
        ) : null}
        {build.barrelBrand === "lothar-walther" ? (
          <>
            <ChipRow label="Family" items={["Match steel", "Stainless Steel"]} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
            <ChipRow label="Contour" items={LW_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
            <ChipRow label="Length" items={LW_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
            <ChipRow label="Calibre" items={LW_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
            <ChipRow label="Thread" items={LW_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
          </>
        ) : null}
      </>
    );
  }

  if (stepId === "trigger") {
    return (
      <>
        <PhotoScroller
          prefix="TR"
          items={TRIGGER_BRANDS}
          value={build.triggerBrand}
          onChange={(id) =>
            patch({
              triggerBrand: id,
              triggerModel: "",
              triggerKind: "",
              triggerLever: "",
              triggerOtherBrand: "",
              triggerOtherModel: "",
            })
          }
        />
        {build.triggerBrand ? (
          <PhotoScroller
            prefix="TM"
            items={TRIGGER_MODELS[build.triggerBrand] || []}
            value={build.triggerModel}
            onChange={(id) => patch({ triggerModel: id, triggerKind: "", triggerLever: "" })}
          />
        ) : null}
        <div className="configurator-optional">
          <button
            type="button"
            className={build.triggerKind === "other" ? "selected" : ""}
            onClick={() => patch({ triggerKind: "other", triggerLever: "" })}
          >
            Other trigger
            {build.triggerKind === "other" ? <Check size={14} /> : null}
          </button>
        </div>
        {build.triggerKind === "other" ? (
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
        ) : null}
      </>
    );
  }

  return (
    <>
      <PhotoScroller
        prefix="GL"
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
  );
}

function StockModels({
  models,
  prefix,
  build,
  patch,
  colourPrefix,
}: {
  models: StockModel[];
  prefix: string;
  build: RifleBuild;
  patch: (next: Partial<RifleBuild>) => void;
  colourPrefix?: (model: StockModel) => string;
}) {
  const model = models.find((item) => item.id === build.stockModel);
  return (
    <>
      <PhotoScroller
        prefix={prefix}
        items={build.stockModel ? models.filter((item) => item.id === build.stockModel) : models}
        value={build.stockModel}
        onChange={(id) => patch({ stockModel: id, stockColour: "" })}
      />
      {build.stockModel ? (
        <button type="button" className="text-link" onClick={() => patch({ stockModel: "", stockColour: "" })}>
          Change model
        </button>
      ) : null}
      {model?.colours?.length ? (
        <ColourScroller
          prefix={colourPrefix ? colourPrefix(model) : prefix}
          items={model.colours}
          value={build.stockColour}
          onChange={(id) => patch({ stockColour: id })}
        />
      ) : null}
    </>
  );
}

function tileNo(prefix: string, index: number) {
  return `${prefix}-${String(index + 1).padStart(2, "0")}`;
}

/** Equal blank wells. Number is the Drive photo map. No photos this milestone. */
function PhotoScroller({
  prefix,
  items,
  value,
  onChange,
  onToggle,
  multi,
}: {
  prefix: string;
  items: PhotoCard[];
  value: string;
  onChange?: (id: string) => void;
  onToggle?: (id: string) => void;
  multi?: string[];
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
    <div className="photo-tile-row" role="listbox">
      {items.map((item, index) => {
        const on = selected(item.id);
        const no = item.code || tileNo(prefix, index);
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={on}
            aria-label={`${no} ${item.name}`}
            className={on ? "photo-tile is-on" : "photo-tile"}
            onClick={() => choose(item.id)}
          >
            <span className="photo-tile-well">
              {item.image ? <img src={item.image} alt="" /> : null}
              <span className="photo-tile-no">{no}</span>
            </span>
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

/** Colour choices are tiles too — same idea, smaller well. */
function ColourScroller({
  prefix,
  items,
  value,
  onChange,
}: {
  prefix: string;
  items: ColourChip[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="colour-tile-row" role="listbox" aria-label="Colour">
      {items.map((item, index) => {
        const on = value === item.id;
        const no = tileNo(prefix, index);
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={on}
            aria-label={`${no} ${item.name}`}
            className={on ? "colour-tile is-on" : "colour-tile"}
            onClick={() => onChange(item.id)}
          >
            <span className="colour-tile-well">
              {item.image ? <img src={item.image} alt="" /> : null}
              <span className="colour-tile-no">{no}</span>
            </span>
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
