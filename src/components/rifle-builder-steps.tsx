import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import {
  EXTRAS,
  EXTRAS_NONE,
  toggleExtra,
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
  PROOF_FAMILIES,
  PROOF_CONTOURS,
  PROOF_LENGTHS,
  PROOF_THREADS,
  STOCK_FAMILIES,
  TRIGGER_BRANDS,
  TRIGGER_MODELS,
  TRIGGER_STAGES,
  builderGuide,
  calibresForAction,
  withCalibreGuard,
  type ColourChip,
  type PhotoCard,
  type RifleBuild,
  type StockModel,
} from "@/lib/rifle-builder";

/** /customise advances on the tile click. Sale pages leave this unset and keep their own advance. */
type Beside = {
  back?: () => void;
  nextStep: () => void;
};

export type BuilderStepId = "stock" | "action" | "barrel" | "trigger" | "accessories";

/** Option controls for one builder step. Catalogues live in rifle-builder only. */
export function BuilderStepFields({
  stepId,
  build,
  patch: patchBuild,
  screen,
  onScreen,
  travel,
  beside,
}: {
  stepId: BuilderStepId;
  build: RifleBuild;
  patch: (next: Partial<RifleBuild>) => void;
  /** Which row is on screen. /customise owns this. Sale pages keep their own. */
  screen?: number;
  onScreen?: (next: number) => void;
  /** Set by /customise so every screen change, including the next step, slides. */
  travel?: "none" | "forward" | "back";
  beside?: Beside;
}) {
  const [localPane, setLocalPane] = useState<Record<string, number>>({});
  const requested = screen ?? localPane[stepId] ?? 0;
  /* A new bolt face or action length clears a calibre that no longer suits it. */
  const patch = (next: Partial<RifleBuild>) => patchBuild(withCalibreGuard(build, next));

  function open(next: number) {
    if (onScreen) onScreen(next);
    else setLocalPane((prev) => ({ ...prev, [stepId]: next }));
  }

  const view = beside
    ? besideView(stepId, build, patch, requested, open, beside)
    : { ...choiceView(stepId, build, patch, requested, open), guide: "" };

  return (
    <>
      {!beside && !onScreen && view.depth > 0 ? (
        <button type="button" className="text-link choice-back" onClick={() => open(view.depth - 1)}>
          Back
        </button>
      ) : null}
      <ChoiceScreen
        key={beside ? "flow" : stepId}
        signature={beside ? `${stepId}:${view.depth}` : String(view.depth)}
        screen={view.depth}
        travel={beside ? travel : undefined}
      >
        {beside && view.guide ? <p className="step-guide">{view.guide}</p> : null}
        {view.node}
      </ChoiceScreen>
    </>
  );
}

function ChoiceScreen({
  signature,
  screen,
  travel,
  children,
}: {
  signature: string;
  screen: number;
  travel?: "none" | "forward" | "back";
  children: ReactNode;
}) {
  const prevSig = useRef<string | null>(null);
  const prevScreen = useRef(screen);
  const lastDirection = useRef<"none" | "forward" | "back">("none");
  let direction: "none" | "forward" | "back" = lastDirection.current;
  if (prevSig.current === null) direction = travel === "forward" || travel === "back" ? travel : "none";
  else if (prevSig.current !== signature) {
    direction = travel === "forward" || travel === "back" ? travel : screen >= prevScreen.current ? "forward" : "back";
  }
  useEffect(() => {
    prevSig.current = signature;
    prevScreen.current = screen;
    lastDirection.current = direction;
  }, [signature, screen, direction]);
  return (
    <div className="choice-stage" data-screen={screen}>
      <div key={signature} className={`choice-screen is-${direction}`}>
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
        <ExtrasQuestion build={build} patch={patch} />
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
          <ChipRow label="Calibre" items={calibresForAction(HARDY_BARREL_CALIBRES, build)} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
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
          <ChipRow label="Family" items={PROOF_FAMILIES} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
          <ChipRow label="Contour" items={PROOF_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
          <ChipRow label="Length" items={PROOF_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
          <ChipRow label="Calibre" items={calibresForAction(PROOF_CALIBRES, build)} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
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

function besideView(
  stepId: BuilderStepId,
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
  beside: Beside,
): { depth: number; node: ReactNode; guide: string } {
  if (stepId === "stock") return stockBeside(build, patch, requested, open, beside);
  if (stepId === "action") return actionBeside(build, patch, requested, open, beside);
  if (stepId === "barrel") return barrelBeside(build, patch, requested, open, beside);
  if (stepId === "trigger") return triggerBeside(build, patch, requested, open, beside);
  if (stepId === "accessories") return accessoriesBeside(build, patch, beside);
  return { depth: 0, guide: "", node: null };
}

/**
 * Accessories and extras (Jonathan, 13 Oct 2026): a question, not a catalogue, until the accessory pages are live.
 * Tick as many as needed, or None. A note for anything specific. A skip button is offered on this card only.
 */
function accessoriesBeside(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  beside: Beside,
): { depth: number; node: ReactNode; guide: string } {
  const skip = () => {
    patch({ accessories: [], accessoryOther: "" });
    beside.nextStep?.();
  };
  return {
    depth: 0,
    guide: builderGuide("accessories", "pick"),
    node: (
      <ScreenNav back={beside.back} next={beside.nextStep}>
        <ExtrasQuestion build={build} patch={patch} />
        {beside.nextStep ? (
          <button type="button" className="text-link cpq-extras-skip" onClick={skip}>
            Skip
          </button>
        ) : null}
      </ScreenNav>
    ),
  };
}

function ExtrasQuestion({ build, patch }: { build: RifleBuild; patch: (next: Partial<RifleBuild>) => void }) {
  return (
    <>
      <fieldset className="cpq-extras">
        <legend>Do you need any accessories or extras?</legend>
        {[...EXTRAS, { id: EXTRAS_NONE, name: "None" }].map((item) => (
          <label key={item.id} className="checkbox-label cpq-extra">
            <input type="checkbox" checked={build.accessories.includes(item.id)} onChange={() => patch({ accessories: toggleExtra(build.accessories, item.id) })} />
            {item.name}
          </label>
        ))}
      </fieldset>
      <p className="cpq-extras-copy">If you would like us to source any item, we are almost certain we will find the best solution at the best price available.</p>
      <label className="field cpq-extras-note">
        Note
        <textarea value={build.accessoryOther} onChange={(event) => patch({ accessoryOther: event.target.value })} placeholder="Optional: tell us what you have in mind" maxLength={500} rows={3} />
      </label>
    </>
  );
}

function ScreenNav({
  back,
  next,
  children,
}: {
  back?: () => void;
  next?: () => void;
  children: ReactNode;
}) {
  const backButton = back ? (
    <button type="button" className="text-link choice-line-back" onMouseDown={(event) => event.preventDefault()} onClick={back}>
      Back
    </button>
  ) : null;
  if (!next) {
    return (
      <>
        {children}
        {backButton ? <div className="choice-nav">{backButton}</div> : null}
      </>
    );
  }
  return (
    <div className="choice-line">
      {backButton}
      <div className="choice-line-pick">{children}</div>
      <button type="button" className="button dark choice-next" onMouseDown={(event) => event.preventDefault()} onClick={next}>
        Next
      </button>
    </div>
  );
}

function stockBeside(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
  beside: Beside,
): { depth: number; node: ReactNode; guide: string } {
  const models = stockModelsFor(build.stockFamily);
  const model = models.find((item) => item.id === build.stockModel);
  const depth = requested >= 2 && model?.colours?.length ? 2 : requested >= 1 && models.length ? 1 : 0;
  if (depth <= 0) {
    return {
      depth: 0,
      guide: builderGuide("stock", "brand"),
      node: (
        <ScreenNav back={beside.back}>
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
        </ScreenNav>
      ),
    };
  }
  if (depth === 1) {
    const picked = models.find((item) => item.id === build.stockModel);
    const finished = Boolean(picked) && !picked?.colours?.length;
    return {
      depth: 1,
      guide: builderGuide("stock", "model"),
      node: (
        <ScreenNav back={beside.back} next={finished ? beside.nextStep : undefined}>
          <PhotoScroller
            items={models}
            value={build.stockModel}
            rowClass={models.length > 4 ? "is-five" : undefined}
            onChange={(id) => {
              patch({ stockModel: id, stockColour: "" });
              const next = models.find((item) => item.id === id);
              if (next?.colours?.length) open(2);
            }}
          />
        </ScreenNav>
      ),
    };
  }
  return {
    depth: 2,
    guide: builderGuide("stock", "colour"),
    node: (
      <ScreenNav back={beside.back} next={build.stockColour ? beside.nextStep : undefined}>
        <ColourScroller
          items={model?.colours || []}
          value={build.stockColour}
          onChange={(id) => patch({ stockColour: id })}
        />
      </ScreenNav>
    ),
  };
}

function actionBeside(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
  beside: Beside,
): { depth: number; node: ReactNode; guide: string } {
  const models = ACTION_MODELS[build.actionBrand] || [];
  const depth = requested >= 2 && models.some((item) => item.id === build.actionModel) ? 2 : requested >= 1 && models.length ? 1 : 0;
  if (depth <= 0) {
    return {
      depth: 0,
      guide: builderGuide("action", "brand"),
      node: (
        <ScreenNav back={beside.back}>
          <PhotoScroller
            items={ACTION_BRANDS}
            value={build.actionBrand}
            rowClass="is-five"
            onChange={(id) => {
              if (id !== build.actionBrand) {
                const only = ACTION_MODELS[id]?.length === 1 ? ACTION_MODELS[id][0].id : "";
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
        </ScreenNav>
      ),
    };
  }
  if (depth === 1) {
    return {
      depth: 1,
      guide: builderGuide("action", "model"),
      node: (
        <ScreenNav back={beside.back}>
          <PhotoScroller
            items={models}
            value={build.actionModel}
            onChange={(id) => {
              const lengths = id === "apollo-lite" ? ["Short"] : ACTION_LENGTH[build.actionBrand] || [];
              patch({
                actionModel: id,
                actionLength: lengths.length === 1 ? lengths[0] : "",
                actionHand: "",
                actionBoltFace: "",
              });
              open(2);
            }}
          />
        </ScreenNav>
      ),
    };
  }
  const lengths = build.actionModel === "apollo-lite" ? ["Short"] : ACTION_LENGTH[build.actionBrand] || [];
  const finished = Boolean(build.actionLength && build.actionHand && build.actionBoltFace);
  return {
    depth: 2,
    guide: builderGuide("action", "spec"),
    node: (
      <ScreenNav back={beside.back} next={finished ? beside.nextStep : undefined}>
        <ChipRow
          label="Length"
          items={lengths}
          value={build.actionLength}
          choiceKey="length"
          onChange={(id) => patch({ actionLength: id })}
        />
        <ChipRow
          label="Hand"
          items={ACTION_HAND}
          value={build.actionHand}
          choiceKey="hand"
          onChange={(id) => patch({ actionHand: id })}
        />
        <ChipRow
          label="Bolt face"
          items={ACTION_BOLT_FACE[build.actionBrand] || []}
          value={build.actionBoltFace}
          choiceKey="bolt"
          onChange={(id) => patch({ actionBoltFace: id })}
        />
      </ScreenNav>
    ),
  };
}

type SpecLine = {
  key: string;
  label: string;
  items: string[];
  value: string;
  pick: (id: string) => void;
  clear: () => void;
};

function barrelSpecLines(build: RifleBuild, patch: (next: Partial<RifleBuild>) => void): SpecLine[] {
  const lines: SpecLine[] = [];
  const cleared = { barrelContour: "", barrelLength: "", barrelCalibre: "", barrelThread: "" };
  if (build.barrelBrand === "ibi") {
    lines.push({
      key: "family",
      label: "Family",
      items: IBI_FAMILIES.map((item) => item.name),
      value: IBI_FAMILIES.find((item) => item.id === build.barrelFamily)?.name || "",
      pick: (name) => {
        const id = IBI_FAMILIES.find((item) => item.name === name)?.id || "";
        patch(selectIbiFamily(id));
      },
      clear: () => patch({ barrelFamily: "", ...cleared, barrelFluting: "", barrelNotes: "" }),
    });
    if (!build.barrelFamily) return lines;
  } else if (build.barrelBrand === "hardy" || build.barrelBrand === "proof") {
    const items = build.barrelBrand === "hardy" ? HARDY_BARREL_FAMILIES : PROOF_FAMILIES;
    lines.push({
      key: "family",
      label: "Family",
      items,
      value: build.barrelFamily,
      pick: (id) => patch({ barrelFamily: id, ...cleared }),
      clear: () => patch({ barrelFamily: "", ...cleared }),
    });
    if (!build.barrelFamily) return lines;
  }

  const lists =
    build.barrelBrand === "ibi"
      ? ibiChoiceLists(build.barrelFamily)
      : build.barrelBrand === "hardy"
        ? {
            contours: HARDY_BARREL_CONTOURS,
            lengths: HARDY_BARREL_LENGTHS,
            calibres: HARDY_BARREL_CALIBRES,
            threads: HARDY_BARREL_THREADS,
          }
        : build.barrelBrand === "proof"
          ? { contours: PROOF_CONTOURS, lengths: PROOF_LENGTHS, calibres: PROOF_CALIBRES, threads: PROOF_THREADS }
          : { contours: LW_CONTOURS, lengths: LW_LENGTHS, calibres: LW_CALIBRES, threads: LW_THREADS };

  lines.push(
    {
      key: "contour",
      label: "Contour",
      items: lists.contours,
      value: build.barrelContour,
      pick: (id) => patch({ barrelContour: id, barrelLength: "", barrelCalibre: "", barrelThread: "" }),
      clear: () => patch({ barrelContour: "", barrelLength: "", barrelCalibre: "", barrelThread: "" }),
    },
    {
      key: "length",
      label: "Length",
      items: lists.lengths,
      value: build.barrelLength,
      pick: (id) => patch({ barrelLength: id, barrelCalibre: "", barrelThread: "" }),
      clear: () => patch({ barrelLength: "", barrelCalibre: "", barrelThread: "" }),
    },
    {
      key: "calibre",
      label: "Calibre",
      items: calibresForAction(lists.calibres, build),
      value: build.barrelCalibre,
      pick: (id) => patch({ barrelCalibre: id, barrelThread: "" }),
      clear: () => patch({ barrelCalibre: "", barrelThread: "" }),
    },
    {
      key: "thread",
      label: "Thread",
      items: lists.threads,
      value: build.barrelThread,
      pick: (id) => patch({ barrelThread: id }),
      clear: () => patch({ barrelThread: "" }),
    },
  );
  return lines;
}

function barrelBeside(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
  beside: Beside,
): { depth: number; node: ReactNode; guide: string } {
  const depth = build.barrelBrand && requested >= 1 ? 1 : 0;
  if (depth <= 0) {
    return {
      depth: 0,
      guide: builderGuide("barrel", "brand"),
      node: (
        <ScreenNav back={beside.back}>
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
        </ScreenNav>
      ),
    };
  }
  const lines = barrelSpecLines(build, patch);
  const openAt = lines.findIndex((line) => !line.value);
  const done = openAt === -1 ? lines : lines.slice(0, openAt);
  const current = openAt === -1 ? null : lines[openAt];
  const complete = lines.length > 0 && lines.every((line) => line.value && line.items.includes(line.value));
  return {
    depth: 1,
    guide: builderGuide("barrel", "spec"),
    node: (
      <ScreenNav back={beside.back} next={complete ? beside.nextStep : undefined}>
        {done.length ? (
          <ol className="spec-list">
            {done.map((line) => (
              <li key={line.key}>
                <button
                  type="button"
                  data-choice-id={`${line.key}:${line.value}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => line.clear()}
                >
                  <span className="field-label">{line.label}</span>
                  <strong>{line.value}</strong>
                </button>
              </li>
            ))}
          </ol>
        ) : null}
        {current && current.items.length ? (
          <ChipRow label={current.label} items={current.items} value="" choiceKey={current.key} onChange={current.pick} />
        ) : null}
        {current && !current.items.length && current.key === "calibre" ? (
          <p className="step-guide">No calibre in this barrel range suits the chosen bolt face. Go back to change the action or the barrel.</p>
        ) : null}
      </ScreenNav>
    ),
  };
}

function triggerBeside(
  build: RifleBuild,
  patch: (next: Partial<RifleBuild>) => void,
  requested: number,
  open: (next: number) => void,
  beside: Beside,
): { depth: number; node: ReactNode; guide: string } {
  const models = TRIGGER_MODELS[build.triggerBrand] || [];
  const other = build.triggerKind === "other" && !build.triggerBrand;
  const otherReady = Boolean(build.triggerOtherBrand.trim() && build.triggerOtherModel.trim());
  const depth = requested >= 2 && (Boolean(build.triggerModel) || otherReady) ? 2 : requested >= 1 && (models.length > 0 || other) ? 1 : 0;
  if (depth <= 0) {
    return {
      depth: 0,
      guide: builderGuide("trigger", "brand"),
      node: (
        <ScreenNav back={beside.back}>
          <PhotoScroller
            items={TRIGGER_BRANDS}
            value={build.triggerBrand}
            onChange={(id) => {
              if (id !== build.triggerBrand) {
                patch({
                  triggerBrand: id,
                  triggerModel: "",
                  triggerStage: "",
                  triggerKind: "",
                  triggerLever: "",
                  triggerOtherBrand: "",
                  triggerOtherModel: "",
                });
              }
              open(1);
            }}
          />
          <div className="configurator-optional">
            <button
              type="button"
              data-choice-id="trigger-other"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                patch({
                  triggerKind: "other",
                  triggerLever: "",
                  triggerBrand: "",
                  triggerModel: "",
                  triggerStage: "",
                  triggerOtherBrand: "",
                  triggerOtherModel: "",
                });
                open(1);
              }}
            >
              Other trigger
            </button>
          </div>
        </ScreenNav>
      ),
    };
  }
  if (depth === 1 && other) {
    return {
      depth: 1,
      guide: builderGuide("trigger", "model"),
      node: (
        <ScreenNav back={beside.back} next={otherReady ? () => open(2) : undefined}>
          <div className="brief-field-pair" style={{ marginTop: 18 }}>
            <label className="field">
              Brand
              <input value={build.triggerOtherBrand} onChange={(event) => patch({ triggerOtherBrand: event.target.value, triggerStage: "" })} />
            </label>
            <label className="field">
              Model
              <input value={build.triggerOtherModel} onChange={(event) => patch({ triggerOtherModel: event.target.value, triggerStage: "" })} />
            </label>
          </div>
        </ScreenNav>
      ),
    };
  }
  if (depth === 1) {
    return {
      depth: 1,
      guide: builderGuide("trigger", "model"),
      node: (
        <ScreenNav back={beside.back}>
          <PhotoScroller
            items={models}
            value={build.triggerModel}
            rowClass={models.length > 4 ? "is-five" : undefined}
            onChange={(id) => {
              patch({ triggerModel: id, triggerStage: "", triggerKind: "", triggerLever: "" });
              open(2);
            }}
          />
        </ScreenNav>
      ),
    };
  }
  const stageName = TRIGGER_STAGES.find((item) => item.id === build.triggerStage)?.name || "";
  return {
    depth: 2,
    guide: builderGuide("trigger", "stage"),
    node: (
      <ScreenNav back={beside.back} next={build.triggerStage ? beside.nextStep : undefined}>
        <ChipRow
          label=""
          ariaLabel="Single stage or two stage"
          items={TRIGGER_STAGES.map((item) => item.name)}
          value={stageName}
          choiceKey="stage"
          onChange={(name) => {
            const id = TRIGGER_STAGES.find((item) => item.name === name)?.id;
            if (id !== "single" && id !== "two") return;
            patch({ triggerStage: id });
          }}
        />
      </ScreenNav>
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
            data-choice-id={item.id}
            className={on ? "photo-tile is-on" : "photo-tile"}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(item.id)}
          >
            <span className="photo-tile-well">
              {item.image ? <img src={item.image} alt="" /> : <span className="photo-tile-empty">Photo to come</span>}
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
            data-choice-id={item.id}
            className={on ? "colour-tile is-on" : "colour-tile"}
            onMouseDown={(event) => event.preventDefault()}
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
      <ChipRow label="Calibre" items={calibresForAction(lists.calibres, build)} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
      <ChipRow label="Thread" items={lists.threads} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
      {fluting ? (
        <ChipRow label="Fluting" items={lists.fluting || []} value={build.barrelFluting} onChange={(id) => patch({ barrelFluting: id })} />
      ) : null}
    </>
  );
}

function ChipRow({
  label,
  items,
  value,
  onChange,
  collapse = false,
  choiceKey,
  ariaLabel,
}: {
  label: string;
  items: string[];
  value: string;
  onChange: (id: string) => void;
  collapse?: boolean;
  choiceKey?: string;
  ariaLabel?: string;
}) {
  const shown = collapse && value ? items.filter((item) => item === value) : items;
  return (
    <>
      {label ? <div className="field-label">{label}</div> : null}
      <div className="configurator-family" role="listbox" aria-label={ariaLabel || label || "Choice"}>
        {shown.map((item) => {
          const choiceId = choiceKey ? `${choiceKey}:${item}` : item;
          return (
            <button
              key={item}
              type="button"
              data-choice-id={choiceId}
              className={value === item ? "selected" : ""}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onChange(item)}
            >
              {item}
              {value === item ? <Check size={14} /> : null}
            </button>
          );
        })}
      </div>
    </>
  );
}
