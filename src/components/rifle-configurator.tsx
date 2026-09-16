import { useMemo, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { Link } from "@/components/site-chrome";
import type { ClientSession } from "@/components/client-auth";
import { DEFAULT_CONFIGURATOR_TERMS } from "@/lib/rifle-quote";
import {
  ACCESSORIES,
  ACTION_BOLT_FACE,
  ACTION_BRANDS,
  ACTION_HAND,
  ACTION_LENGTH,
  ACTION_MODELS,
  BARREL_BRANDS,
  BUILDER_STEPS,
  GRAYBOE_MODELS,
  HARDY_STOCKS,
  IBI_CALIBRES,
  IBI_CONTOURS,
  IBI_FAMILIES,
  IBI_FLUTING,
  IBI_LENGTHS,
  HARDY_BARREL_CALIBRES,
  HARDY_BARREL_CONTOURS,
  HARDY_BARREL_FAMILIES,
  HARDY_BARREL_LENGTHS,
  HARDY_BARREL_THREADS,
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
  accessoryLabels,
  actionLabel,
  actionReady,
  barrelLabel,
  barrelReady,
  buildHero,
  buildLines,
  emptyBuild,
  specFamilyFromBuild,
  stockLabel,
  stockReady,
  triggerLabel,
  triggerReady,
  type PhotoCard,
  type RifleBuild,
} from "@/lib/rifle-builder";

type Props = { terms: string; client: ClientSession };

export function RifleConfigurator({ terms, client }: Props) {
  const [step, setStep] = useState(0);
  const [build, setBuild] = useState<RifleBuild>(emptyBuild);
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [fullName, setFullName] = useState(client.name || "");
  const [email, setEmail] = useState(client.email || "");
  const [phone, setPhone] = useState(client.phone || "");
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ id: string } | null>(null);
  const [startedAt] = useState(() => Date.now());
  const current = BUILDER_STEPS[step];
  const grayboe = GRAYBOE_MODELS.find((m) => m.id === build.stockModel);
  const lines = useMemo(() => buildLines(build), [build]);
  const hero = buildHero(build, step);

  function patch(next: Partial<RifleBuild>) {
    setBuild((prev) => ({ ...prev, ...next }));
    setError("");
  }

  function canContinue() {
    if (current.id === "stock") return stockReady(build);
    if (current.id === "action") return actionReady(build);
    if (current.id === "barrel") return barrelReady(build);
    if (current.id === "trigger") return triggerReady(build);
    if (current.id === "accessories" || current.id === "review") return true;
    if (current.id === "submit") return acceptTerms && !!fullName.trim() && !!email.trim() && !!phone.trim() && !!city.trim();
    return false;
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          build,
          lines,
          specFamily: specFamilyFromBuild(build),
          fullName,
          email,
          phone,
          city,
          message,
          website,
          startedAt,
          acceptTerms: true,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Please try again.");
      setDone({ id: data.id });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="configurator wrap">
        <div className="configurator-complete">
          <div className="saved-check">
            <Check size={24} />
          </div>
          <div className="eyebrow">
            <span className="red-line" />
            QUOTE REQUEST RECEIVED
          </div>
          <h2>YOUR BUILD IS WITH THE TEAM.</h2>
          <p>Staff will look at this first. A quote is not an order. Nothing is invoiced until they send it and you accept.</p>
          <dl className="studio-review">
            <div>
              <dt>Reference</dt>
              <dd>{done.id.slice(0, 8).toUpperCase()}</dd>
            </div>
            {lines.map((line) => (
              <div key={line.stepKey + line.name}>
                <dt>{line.stepKey === "stock" ? "Stock" : line.stepKey === "action" ? "Action" : line.stepKey === "barrel" ? "Barrel" : line.stepKey === "trigger" ? "Trigger" : "Accessories"}</dt>
                <dd>{line.name}</dd>
              </div>
            ))}
          </dl>
          <Link className="button dark" href="/account">
            Open client portal <ArrowRight size={18} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="configurator wrap">
      <div className="configurator-layout">
        <aside className="configurator-summary" aria-live="polite">
          <div className="eyebrow">
            <span className="red-line" />
            YOUR BUILD
          </div>
          <h2>This rifle.</h2>
          <div className="configurator-hero">
            {hero ? <img src={hero} alt="" /> : null}
          </div>
          <ol className="configurator-choice-list">
            <li>
              <span>1. Stock</span>
              <strong>{stockLabel(build) || "Not chosen"}</strong>
            </li>
            <li>
              <span>2. Action</span>
              <strong>{actionLabel(build) || "Not chosen"}</strong>
            </li>
            <li>
              <span>3. Barrel</span>
              <strong>{barrelLabel(build) || "Not chosen"}</strong>
            </li>
            <li>
              <span>4. Trigger</span>
              <strong>{triggerLabel(build) || "Not chosen"}</strong>
            </li>
            <li>
              <span>5. Accessories</span>
              <strong>{accessoryLabels(build).join(" · ") || "Skipped"}</strong>
            </li>
          </ol>
          <p className="field-help">Quoted later. No prices on this page.</p>
        </aside>

        <section className="configurator-panel">
          <nav className="studio-steps configurator-steps" aria-label="Configurator steps">
            {BUILDER_STEPS.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={step === i ? "current" : i < step ? "done" : ""}
                aria-current={step === i ? "step" : undefined}
                disabled={busy || (i > step + 1) || (i === step + 1 && !canContinue())}
                onClick={() => {
                  if (i <= step) setStep(i);
                  else if (i === step + 1 && canContinue()) setStep(i);
                }}
              >
                <span>{i < step ? <Check size={12} /> : String(i + 1)}</span>
                {s.title}
              </button>
            ))}
          </nav>
          <div className="studio-control-heading">
            <div className="eyebrow">0{step + 1} / 07</div>
            <h2>{current.title.toUpperCase()}.</h2>
            <p>{current.copy}</p>
          </div>

          {current.id === "stock" && (
            <>
              <CardGrid
                items={build.stockFamily ? STOCK_FAMILIES.filter((item) => item.id === build.stockFamily) : STOCK_FAMILIES}
                value={build.stockFamily}
                onChange={(id) => patch({ stockFamily: id, stockModel: "", stockColour: "" })}
              />
              {build.stockFamily ? (
                <button type="button" className="text-link" onClick={() => patch({ stockFamily: "", stockModel: "", stockColour: "" })}>
                  Change stock family
                </button>
              ) : null}
              {build.stockFamily === "grayboe" && (
                <>
                  <div className="field-label">GRAYBOE — FOUR STOCKS</div>
                  <CardGrid
                    items={build.stockModel ? GRAYBOE_MODELS.filter((item) => item.id === build.stockModel) : GRAYBOE_MODELS}
                    value={build.stockModel}
                    onChange={(id) => patch({ stockModel: id, stockColour: "" })}
                  />
                  {build.stockModel ? (
                    <>
                      <button type="button" className="text-link" onClick={() => patch({ stockModel: "", stockColour: "" })}>
                        Change model
                      </button>
                      <div className="field-label" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <ArrowDown size={18} /> COLOUR
                      </div>
                    </>
                  ) : null}
                </>
              )}
              {build.stockFamily === "grayboe" && grayboe && (
                <>
                  <div className="field-label">{grayboe.name.toUpperCase()} COLOURS</div>
                  <CardGrid items={grayboe.colours} value={build.stockColour} onChange={(id) => patch({ stockColour: id })} compact />
                </>
              )}
              {build.stockFamily === "hardy" && (
                <>
                  <div className="field-label">HARDY CARBON</div>
                  <CardGrid items={HARDY_STOCKS} value={build.stockModel} onChange={(id) => patch({ stockModel: id })} />
                </>
              )}
            </>
          )}

          {current.id === "action" && (
            <>
              <CardGrid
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
              {build.actionBrand && ACTION_MODELS[build.actionBrand]?.length > 1 && (
                <>
                  <div className="field-label">MODEL</div>
                  <CardGrid items={ACTION_MODELS[build.actionBrand]} value={build.actionModel} onChange={(id) => patch({ actionModel: id })} />
                </>
              )}
              {build.actionBrand && (
                <>
                  <ChipRow label="Length" items={build.actionModel === "apollo-lite" ? ["Short"] : ACTION_LENGTH[build.actionBrand] || []} value={build.actionLength} onChange={(id) => patch({ actionLength: id })} />
                  <ChipRow label="Hand" items={ACTION_HAND} value={build.actionHand} onChange={(id) => patch({ actionHand: id })} />
                  <ChipRow label="Bolt face" items={ACTION_BOLT_FACE[build.actionBrand] || []} value={build.actionBoltFace} onChange={(id) => patch({ actionBoltFace: id })} />
                </>
              )}
            </>
          )}

          {current.id === "barrel" && (
            <>
              <CardGrid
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
              {build.barrelBrand === "ibi" && (
                <>
                  <div className="field-label">IBI FAMILY</div>
                  <CardGrid items={IBI_FAMILIES} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
                  <ChipRow label="Contour" items={IBI_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
                  <ChipRow label="Length" items={IBI_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
                  <ChipRow label="Calibre" items={IBI_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
                  <ChipRow label="Thread" items={IBI_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
                  <ChipRow label="Fluting" items={IBI_FLUTING} value={build.barrelFluting} onChange={(id) => patch({ barrelFluting: id })} />
                </>
              )}
              {build.barrelBrand === "hardy" && (
                <>
                  <ChipRow label="Family" items={HARDY_BARREL_FAMILIES} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
                  <ChipRow label="Contour" items={HARDY_BARREL_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
                  <ChipRow label="Length" items={HARDY_BARREL_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
                  <ChipRow label="Calibre" items={HARDY_BARREL_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
                  <ChipRow label="Thread" items={HARDY_BARREL_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
                </>
              )}
              {build.barrelBrand === "proof" && (
                <>
                  <ChipRow label="Family" items={["Carbon fiber"]} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
                  <ChipRow label="Contour" items={PROOF_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
                  <ChipRow label="Length" items={PROOF_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
                  <ChipRow label="Calibre" items={PROOF_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
                  <ChipRow label="Thread" items={PROOF_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
                </>
              )}
              {build.barrelBrand === "lothar-walther" && (
                <>
                  <ChipRow label="Family" items={["Match steel", "Stainless"]} value={build.barrelFamily} onChange={(id) => patch({ barrelFamily: id })} />
                  <ChipRow label="Contour" items={LW_CONTOURS} value={build.barrelContour} onChange={(id) => patch({ barrelContour: id })} />
                  <ChipRow label="Length" items={LW_LENGTHS} value={build.barrelLength} onChange={(id) => patch({ barrelLength: id })} />
                  <ChipRow label="Calibre" items={LW_CALIBRES} value={build.barrelCalibre} onChange={(id) => patch({ barrelCalibre: id })} />
                  <ChipRow label="Thread" items={LW_THREADS} value={build.barrelThread} onChange={(id) => patch({ barrelThread: id })} />
                </>
              )}
            </>
          )}

          {current.id === "trigger" && (
            <>
              <CardGrid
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
                  Other: I’ll name the brand and model
                  {build.triggerKind === "other" ? <Check size={14} /> : null}
                </button>
              </div>
              {build.triggerKind === "other" && (
                <div className="brief-field-pair" style={{ marginTop: 18 }}>
                  <label className="field">
                    Brand name
                    <input value={build.triggerOtherBrand} onChange={(e) => patch({ triggerOtherBrand: e.target.value })} />
                  </label>
                  <label className="field">
                    Model number
                    <input value={build.triggerOtherModel} onChange={(e) => patch({ triggerOtherModel: e.target.value })} />
                  </label>
                </div>
              )}
            </>
          )}

          {current.id === "accessories" && (
            <>
              <CardGrid
                items={ACCESSORIES}
                value=""
                multi={build.accessories}
                onToggle={(id) =>
                  patch({
                    accessories: build.accessories.includes(id) ? build.accessories.filter((x) => x !== id) : [...build.accessories, id],
                  })
                }
              />
              <label className="field" style={{ marginTop: 24 }}>
                Other — brand and model
                <input
                  value={build.accessoryOther}
                  onChange={(e) => patch({ accessoryOther: e.target.value })}
                  placeholder="Optional"
                />
              </label>
            </>
          )}

          {(current.id === "review" || current.id === "submit") && (
            <dl className="studio-review">
              {lines.map((line) => (
                <div key={line.stepKey + line.name}>
                  <dt>{line.stepKey}</dt>
                  <dd>{line.name}</dd>
                </div>
              ))}
              <div>
                <dt>Price</dt>
                <dd>Quoted later</dd>
              </div>
            </dl>
          )}

          {current.id === "submit" && (
            <div className="studio-fields">
              <p className="field-help" style={{ marginBottom: 16 }}>
                All fields on this page must be completed. Submit stays locked until name, email, mobile, city and the terms tick are filled.
              </p>
              <label className="field">
                Full name
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
              </label>
              <div className="brief-field-pair">
                <label className="field">
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                </label>
                <label className="field">
                  Contact number
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" />
                </label>
              </div>
              <label className="field">
                City
                <input value={city} onChange={(e) => setCity(e.target.value)} required autoComplete="address-level2" />
              </label>
              <label className="field">
                Message <span className="field-help">(optional)</span>
                <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} placeholder="Anything the team should know…" />
              </label>
              <label className="sr-only" aria-hidden="true">
                Company website
                <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
              </label>
              <div className="configurator-terms">
                <div className="eyebrow">TERMS & CONDITIONS</div>
                <div className="configurator-terms-body">{terms || DEFAULT_CONFIGURATOR_TERMS}</div>
                <label className="checkbox-label">
                  <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />I accept the terms and conditions.
                </label>
              </div>
            </div>
          )}

          {error && (
            <div className="notice error" role="alert" style={{ marginTop: 20 }}>
              {error}
            </div>
          )}
          <div className="studio-navigation">
            {step > 0 ? (
              <button type="button" className="text-link" disabled={busy} onClick={() => setStep(step - 1)}>
                <ArrowLeft size={16} />
                Back
              </button>
            ) : (
              <span />
            )}
            {current.id === "accessories" && (
              <button type="button" className="button outline" disabled={busy} onClick={() => setStep(step + 1)}>
                Skip accessories <ArrowRight size={18} />
              </button>
            )}
            {step < BUILDER_STEPS.length - 1 ? (
              <button type="button" className="button dark" disabled={!canContinue() || busy} onClick={() => setStep(step + 1)}>
                Continue <ArrowRight size={18} />
              </button>
            ) : (
              <button type="button" className="button red" disabled={!canContinue() || busy} onClick={submit}>
                {busy ? "Sending…" : "SUBMIT FOR QUOTE"}
                <ArrowUpRight size={18} />
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

function CardGrid({
  items,
  value,
  onChange,
  onToggle,
  multi,
  compact,
}: {
  items: PhotoCard[];
  value: string;
  onChange?: (id: string) => void;
  onToggle?: (id: string) => void;
  multi?: string[];
  compact?: boolean;
}) {
  return (
    <div className={compact ? "builder-cards compact" : "builder-cards"} role="listbox">
      {items.map((item) => {
        const selected = multi ? multi.includes(item.id) : value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="option"
            aria-selected={selected}
            className={selected ? "selected" : ""}
            onClick={() => (onToggle ? onToggle(item.id) : onChange?.(item.id))}
          >
            <span className={item.logo || !item.image ? "builder-card-photo logo" : "builder-card-photo"}>
              {item.image ? <img src={item.image} alt="" /> : <strong>{item.name}</strong>}
            </span>
            <span className="builder-card-copy">
              <strong>{item.name}</strong>
              {item.copy ? <small>{item.copy}</small> : null}
              {selected ? <Check size={14} /> : null}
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
      <div className="field-label">{label.toUpperCase()}</div>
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
