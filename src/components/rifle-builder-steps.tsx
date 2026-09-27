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
  IBI_CALIBRES,
  IBI_CONTOURS,
  IBI_FAMILIES,
  IBI_FLUTING,
  IBI_LENGTHS,
  IBI_THREADS,
  LW_CALIBRES,
  LW_CONTOURS,
  LW_LENGTHS,
  LW_THREADS,
  PROOF_CALIBRES,
  PROOF_CONTOURS,
  PROOF_LENGTHS,
  PROOF_THREADS,
  STOCK_FAMILIES,
  TRIGGER_LEVERS,
  type ColourChip,
  type PhotoCard,
  type RifleBuild,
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
  const grayboe = GRAYBOE_MODELS.find((model) => model.id === build.stockModel);

  if (stepId === "stock") {
    return (
      <>
        <PhotoScroller
          items={build.stockFamily ? STOCK_FAMILIES.filter((item) => item.id === build.stockFamily) : STOCK_FAMILIES}
          value={build.stockFamily}
          onChange={(id) => patch({ stockFamily: id, stockModel: "", stockColour: "" })}
        />
        {build.stockFamily ? (
          <button type="button" className="text-link" onClick={() => patch({ stockFamily: "", stockModel: "", stockColour: "" })}>
            Change family
          </button>
        ) : null}
        {build.stockFamily === "grayboe" && (
          <PhotoScroller
            items={build.stockModel ? GRAYBOE_MODELS.filter((item) => item.id === build.stockModel) : GRAYBOE_MODELS}
            value={build.stockModel}
            onChange={(id) => patch({ stockModel: id, stockColour: "" })}
          />
        )}
        {build.stockFamily === "grayboe" && build.stockModel ? (
          <button type="button" className="text-link" onClick={() => patch({ stockModel: "", stockColour: "" })}>
            Change model
          </button>
        ) : null}
        {build.stockFamily === "grayboe" && grayboe ? (
          <ColourScroller items={grayboe.colours} value={build.stockColour} onChange={(id) => patch({ stockColour: id })} />
        ) : null}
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
            <PhotoScroller items={IBI_FAMILIES} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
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
          items={TRIGGER_LEVERS}
          value={build.triggerKind === "diamond" ? build.triggerLever : ""}
          onChange={(id) => patch({ triggerKind: "diamond", triggerLever: id, triggerOtherBrand: "", triggerOtherModel: "" })}
        />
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
        items={ACCESSORIES.filter((item) => !!item.image)}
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
      <div className="configurator-optional" style={{ marginTop: 16 }}>
        {ACCESSORIES.filter((item) => !item.image).map((item) => (
          <button
            key={item.id}
            type="button"
            className={build.accessories.includes(item.id) ? "selected" : ""}
            onClick={() =>
              patch({
                accessories: build.accessories.includes(item.id)
                  ? build.accessories.filter((id) => id !== item.id)
                  : [...build.accessories, item.id],
              })
            }
          >
            {item.name}
            {build.accessories.includes(item.id) ? <Check size={14} /> : null}
          </button>
        ))}
      </div>
      <label className="field" style={{ marginTop: 20 }}>
        Other
        <input value={build.accessoryOther} onChange={(event) => patch({ accessoryOther: event.target.value })} placeholder="Optional" />
      </label>
    </>
  );
}

/** House photos in a scroller. Options without a photo are text chips — no empty wells. */
function PhotoScroller({
  items,
  value,
  onChange,
  onToggle,
  multi,
}: {
  items: PhotoCard[];
  value: string;
  onChange?: (id: string) => void;
  onToggle?: (id: string) => void;
  multi?: string[];
}) {
  const photos = items.filter((item) => item.image);
  const chips = items.filter((item) => !item.image);
  if (!photos.length && !chips.length) return null;

  function selected(id: string) {
    return multi ? multi.includes(id) : value === id;
  }

  function choose(id: string) {
    if (onToggle) onToggle(id);
    else onChange?.(id);
  }

  return (
    <>
      {photos.length ? (
        <div className="photo-scroller" role="listbox">
          <div className="photo-scroller-track">
            {photos.map((item) => {
              const on = selected(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={on}
                  className={on ? "selected" : ""}
                  onClick={() => choose(item.id)}
                >
                  <span className="photo-scroller-frame">
                    <img src={item.image} alt="" loading="lazy" />
                  </span>
                  <span className="photo-scroller-caption">
                    <strong>{item.name}</strong>
                    {on ? <Check size={14} /> : null}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      {chips.length ? (
        <div className="configurator-family" role="listbox">
          {chips.map((item) => {
            const on = selected(item.id);
            return (
              <button key={item.id} type="button" role="option" aria-selected={on} className={on ? "selected" : ""} onClick={() => choose(item.id)}>
                {item.name}
                {on ? <Check size={14} /> : null}
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}

function ColourScroller({ items, value, onChange }: { items: ColourChip[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="colour-scroller" role="listbox" aria-label="Colour">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="option"
          aria-selected={value === item.id}
          className={value === item.id ? "selected" : ""}
          onClick={() => onChange(item.id)}
        >
          {item.name}
          {value === item.id ? <Check size={14} /> : null}
        </button>
      ))}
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
