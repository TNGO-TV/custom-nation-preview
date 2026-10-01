import { useState } from "react";
import { Check } from "lucide-react";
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
}: {
  stepId: BuilderStepId;
  build: RifleBuild;
  patch: (next: Partial<RifleBuild>) => void;
}) {
  if (stepId === "stock") {
    return (
      <>
        <PhotoScroller
          items={STOCK_FAMILIES}
          value={build.stockFamily}
          onChange={(id) => patch({ stockFamily: id, stockModel: "", stockColour: "" })}
        />
        {build.stockFamily === "grayboe" ? <StockModels models={GRAYBOE_MODELS} build={build} patch={patch} /> : null}
        {build.stockFamily === "kroseg" ? <StockModels models={KROSEG_MODELS} build={build} patch={patch} /> : null}
        {build.stockFamily === "mdt" ? <StockModels models={MDT_MODELS} build={build} patch={patch} /> : null}
        {build.stockFamily === "hardy" ? (
          <PhotoScroller items={HARDY_STOCKS} value={build.stockModel} onChange={(id) => patch({ stockModel: id })} />
        ) : null}
      </>
    );
  }

  if (stepId === "action") {
    return (
      <>
        <PhotoScroller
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
          items={BARREL_BRANDS}
          value={build.barrelBrand}
          onChange={(id) =>
            patch({
              barrelBrand: id,
              barrelFamily: id === "lothar-walther" ? LW_FAMILY : "",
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
                    onClick={() => patch(selectIbiFamily(tab.id))}
                  >
                    {tab.name}
                    {on ? <Check size={14} /> : null}
                  </button>
                );
              })}
            </div>
            {build.barrelFamily === "stainless" || build.barrelFamily === "carbon" ? (
              <BarrelSpecRows lists={ibiChoiceLists(build.barrelFamily)} build={build} patch={patch} fluting />
            ) : null}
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
          <BarrelSpecRows
            lists={{ contours: LW_CONTOURS, lengths: LW_LENGTHS, calibres: LW_CALIBRES, threads: LW_THREADS }}
            build={build}
            patch={patch}
          />
        ) : null}
      </>
    );
  }

  if (stepId === "trigger") {
    return (
      <>
        <PhotoScroller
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
  build,
  patch,
}: {
  models: StockModel[];
  build: RifleBuild;
  patch: (next: Partial<RifleBuild>) => void;
}) {
  const model = models.find((item) => item.id === build.stockModel);
  return (
    <>
      <PhotoScroller
        items={models}
        value={build.stockModel}
        rowClass={models.length > 4 ? "is-five" : undefined}
        onChange={(id) => patch({ stockModel: id, stockColour: "" })}
      />
      {model?.colours?.length ? (
        <ColourScroller items={model.colours} value={build.stockColour} onChange={(id) => patch({ stockColour: id })} />
      ) : null}
    </>
  );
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
