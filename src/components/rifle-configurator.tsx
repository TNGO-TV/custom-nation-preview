import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { Link } from "@/components/site-chrome";
import type { ClientSession } from "@/components/client-auth";
import { CpqPriceCard } from "@/components/cpq-shell";
import { priceForBuild } from "@/lib/configurator-price";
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
  specLabel,
  stockLabel,
  stockReady,
  triggerLabel,
  triggerReady,
  type ColourChip,
  type PhotoCard,
  type RifleBuild,
} from "@/lib/rifle-builder";

type Props = { terms: string; client: ClientSession };

export function RifleConfigurator({ terms, client }: Props) {
  const [step, setStep] = useState(0);
  const [build, setBuild] = useState<RifleBuild>(emptyBuild());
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
  const [priceBook, setPriceBook] = useState<unknown[]>([]);

  const signedInClient = Boolean(client?.id && client.id !== "guest" && client.phone_verified);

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

  const current = BUILDER_STEPS[step];
  const grayboe = GRAYBOE_MODELS.find((m) => m.id === build.stockModel);
  const lines = useMemo(() => buildLines(build), [build]);
  const price = useMemo(() => priceForBuild(build, priceBook), [build, priceBook]);
  const hero = buildHero(build, step);
  const chosen = useMemo(() => {
    const rows: { label: string; value: string }[] = [];
    const stock = stockLabel(build);
    const action = actionLabel(build);
    const barrel = barrelLabel(build);
    const trigger = triggerLabel(build);
    if (stock) rows.push({ label: "Stock", value: stock });
    if (action) rows.push({ label: "Action", value: action });
    if (barrel) rows.push({ label: "Barrel", value: barrel });
    if (trigger) rows.push({ label: "Trigger", value: trigger });
    for (const value of accessoryLabels(build)) rows.push({ label: "Glass", value });
    return rows;
  }, [build]);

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
    if (current.id === "submit") {
      return acceptTerms && !!fullName.trim() && !!email.trim() && !!phone.trim() && !!city.trim();
    }
    return false;
  }

  async function submit() {
    if (!signedInClient) {
      setError("Register and sign in to submit a quote. Prices stay visible.");
      return;
    }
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
            QUOTE RECEIVED
          </div>
          <h2>WITH THE TEAM.</h2>
          <CpqPriceCard totalZar={price.state === "live" ? price.totalZar : null} />
          <dl className="studio-review">
            <div>
              <dt>Ref</dt>
              <dd>{done.id.slice(0, 8).toUpperCase()}</dd>
            </div>
            {lines.map((line) => (
              <div key={line.stepKey + line.name}>
                <dt>{specLabel(line.stepKey)}</dt>
                <dd>{line.name}</dd>
              </div>
            ))}
          </dl>
          <Link className="button dark" href="/account">
            Client portal <ArrowRight size={18} />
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
            {hero ? <img src={hero} alt="" /> : <span className="configurator-hero-empty">House photo</span>}
          </div>
          <CpqPriceCard totalZar={price.state === "live" ? price.totalZar : null} />
          {chosen.length === 0 ? (
            <p className="configurator-empty">Nothing chosen yet</p>
          ) : (
            <ol className="configurator-choice-list">
              {chosen.map((row) => (
                <li key={row.label + row.value}>
                  <span>{row.label}</span>
                  <strong>{row.value}</strong>
                </li>
              ))}
            </ol>
          )}
        </aside>

        <section className="configurator-panel">
          <div className="configurator-progress" aria-hidden="true">
            {BUILDER_STEPS.map((s, i) => (
              <i key={s.id} className={i === step ? "on" : i < step ? "done" : ""} />
            ))}
          </div>

          <div className="configurator-step-head">
            <div className="eyebrow">
              {String(step + 1).padStart(2, "0")} / {String(BUILDER_STEPS.length).padStart(2, "0")}
            </div>
            <h2>{current.title}</h2>
          </div>

          <div className="configurator-step-body">
            {current.id === "stock" && (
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
            )}

            {current.id === "action" && (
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
            )}

            {current.id === "barrel" && (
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
            )}

            {current.id === "trigger" && (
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
                      <input value={build.triggerOtherBrand} onChange={(e) => patch({ triggerOtherBrand: e.target.value })} />
                    </label>
                    <label className="field">
                      Model
                      <input value={build.triggerOtherModel} onChange={(e) => patch({ triggerOtherModel: e.target.value })} />
                    </label>
                  </div>
                ) : null}
              </>
            )}

            {current.id === "accessories" && (
              <>
                <PhotoScroller
                  items={ACCESSORIES.filter((item) => !!item.image)}
                  value=""
                  multi={build.accessories}
                  onToggle={(id) =>
                    patch({
                      accessories: build.accessories.includes(id)
                        ? build.accessories.filter((x) => x !== id)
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
                            ? build.accessories.filter((x) => x !== item.id)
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
                  <input value={build.accessoryOther} onChange={(e) => patch({ accessoryOther: e.target.value })} placeholder="Optional" />
                </label>
              </>
            )}

            {(current.id === "review" || current.id === "submit") && (
              <>
                <CpqPriceCard totalZar={price.state === "live" ? price.totalZar : null} />
                <dl className="studio-review">
                  {lines.map((line) => (
                    <div key={line.stepKey + line.name}>
                      <dt>{specLabel(line.stepKey)}</dt>
                      <dd>{line.name}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}

            {current.id === "submit" && (
              <div className="studio-fields">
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
                    Mobile
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" />
                  </label>
                </div>
                <label className="field">
                  City
                  <input value={city} onChange={(e) => setCity(e.target.value)} required autoComplete="address-level2" />
                </label>
                <label className="field">
                  Note <span className="field-help">(optional)</span>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} />
                </label>
                <label className="sr-only" aria-hidden="true">
                  Company website
                  <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                </label>
                <div className="configurator-terms">
                  <div className="eyebrow">TERMS</div>
                  <div className="configurator-terms-body">{terms || DEFAULT_CONFIGURATOR_TERMS}</div>
                  <label className="checkbox-label">
                    <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />I accept the terms.
                  </label>
                </div>
              </div>
            )}
          </div>

          {error ? (
            <div className="notice error" role="alert" style={{ marginTop: 20 }}>
              {error}
            </div>
          ) : null}

          <div className="studio-navigation">
            {step > 0 ? (
              <button type="button" className="text-link" disabled={busy} onClick={() => setStep(step - 1)}>
                <ArrowLeft size={16} />
                Back
              </button>
            ) : (
              <span />
            )}
            {current.id === "accessories" ? (
              <button type="button" className="button outline" disabled={busy} onClick={() => setStep(step + 1)}>
                Skip <ArrowRight size={18} />
              </button>
            ) : null}
            {step < BUILDER_STEPS.length - 1 ? (
              <button type="button" className="button dark" disabled={!canContinue() || busy} onClick={() => setStep(step + 1)}>
                Next <ArrowRight size={18} />
              </button>
            ) : (
              <div className="studio-submit-gate">
                {!signedInClient ? (
                  <p className="field-help" role="status">
                    Prices stay visible. Register and sign in to submit a quote.{" "}
                    <Link href="/account">Client login</Link>
                  </p>
                ) : null}
                <button
                  type="button"
                  className="button red"
                  disabled={!signedInClient || !canContinue() || busy}
                  onClick={submit}
                  title={signedInClient ? undefined : "Register and sign in to submit a quote"}
                >
                  {busy ? "Sending…" : "SUBMIT QUOTE"}
                  <ArrowUpRight size={18} />
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/** Horizontal photo scroller — equal fixed frames, house photos only, short caption. No black wells. */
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
  const visible = items.filter((item) => item.image);
  if (!visible.length) return null;
  return (
    <div className="photo-scroller" role="listbox">
      <div className="photo-scroller-track">
        {visible.map((item) => {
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
              <span className="photo-scroller-frame">
                <img src={item.image} alt="" loading="lazy" />
              </span>
              <span className="photo-scroller-caption">
                <strong>{item.name}</strong>
                {selected ? <Check size={14} /> : null}
              </span>
            </button>
          );
        })}
      </div>
    </div>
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
