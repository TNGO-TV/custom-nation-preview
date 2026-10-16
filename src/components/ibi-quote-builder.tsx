import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { BarHeading, HouseNewsletter, ResponsiveImg } from "@/components/house-blocks";
import { QuoteGateLink, useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import {
  IBI_ACTION_FINISH,
  IBI_ACTION_HAND,
  IBI_ACTION_LENGTH,
  IBI_ACTIONS,
  IBI_BOLT_FACE,
  IBI_EMPTY,
  IBI_FIT_TYPES,
  IBI_PRODUCTS,
  barrelLists,
  calibreOf,
  ibiQuoteRequest,
  isRimfire,
  missingFields,
  needsAction,
  needsBarrel,
  type IbiQuoteState,
} from "@/lib/ibi-quote";

/** IBI quote builder — choose Barreled Action, Action or Barrel, then only the relevant options. */

function Choices({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="iq-field">
      <legend>{label}</legend>
      <div className="iq-chips">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            className={option === value ? "is-on" : undefined}
            aria-pressed={option === value}
            onClick={() => onChange(option)}
          >
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Picker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="iq-field">
      <span className="iq-legend">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Choose…</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="iq-step" aria-labelledby={`iq-step-${n}`}>
      <p className="iq-step-n">STEP {n}</p>
      <BarHeading id={`iq-step-${n}`}>{title}</BarHeading>
      {children}
    </section>
  );
}

export function IbiQuoteBuilder() {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [s, setS] = useState<IbiQuoteState>(() => ({
    ...IBI_EMPTY,
    // Figma desk sample (428:476): full 4-step layout on load.
    product: "barreled-action",
    action: "hmb-tactical",
    actionLength: "Short",
    actionHand: "Right",
    boltFace: ".480 308",
    finish: "Black Nitride",
    material: "stainless",
    calibre: "6.5 Creedmoor",
    contour: 'MTU .93@26"',
    length: '26"',
    twist: "1/8",
    muzzle: "5/8-24 thread",
    fluting: "Spiral",
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");

  const lists = useMemo(() => barrelLists(s), [s]);
  const missing = missingFields(s);
  const rimfire = isRimfire(s);

  /** Set fields, then drop any barrel choice the new lists no longer offer. */
  function update(patch: Partial<IbiQuoteState>) {
    setS((current) => {
      const next = { ...current, ...patch };
      if (patch.action !== undefined && patch.action !== current.action) {
        next.finish = "";
        next.actionLength = "";
        next.actionHand = "";
        next.boltFace = "";
      }
      const l = barrelLists(next);
      if (!(l.materials as readonly string[]).includes(next.material)) next.material = "stainless";
      const fresh = barrelLists(next);
      if (next.contour && !fresh.contours.includes(next.contour)) next.contour = "";
      if (next.length && !fresh.lengths.includes(next.length)) next.length = "";
      if (next.twist && !fresh.twists.includes(next.twist)) next.twist = "";
      if (next.muzzle && !fresh.muzzles.includes(next.muzzle)) next.muzzle = "";
      if (next.fluting && !fresh.fluting.includes(next.fluting)) next.fluting = "";
      if (next.rifle && !fresh.rifles.includes(next.rifle)) next.rifle = "";
      return next;
    });
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!signedIn || busy || missing.length) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(ibiQuoteRequest(s)),
      });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  let step = 1;
  const action = IBI_ACTIONS.find((a) => a.id === s.action);

  return (
    <main id="main" className="hb-page hb-ibi iq-page">
      <header className="iq-head">
        <p className="iq-kicker">
          <Link href="/brands/international-barrels">IBI Precision Systems</Link> / Quote
        </p>
        <h1>Build your IBI quote</h1>
        <p>Choose what you need, then only the options for it open. We price every request by hand and send the quote to your client portal.</p>
      </header>

      {doneId ? (
        <section className="iq-done" role="status">
          <h2>Quote request received</h2>
          <p>Reference {doneId.slice(0, 8).toUpperCase()}. We'll send your quote to your client portal.</p>
          <div className="iq-done-actions">
            <Link className="hb-button is-red" href="/account">
              Go to my portal
            </Link>
            <button type="button" className="hb-button is-outline iq-again" onClick={() => { setDoneId(""); setS(IBI_EMPTY); }}>
              Quote something else
            </button>
          </div>
        </section>
      ) : (
        <form className="iq-form" onSubmit={(event) => void submit(event)}>
          <Step n={step++} title="What would you like quoted?">
            <div className="iq-products" role="radiogroup" aria-label="What would you like quoted?">
              {IBI_PRODUCTS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={s.product === p.id}
                  className={`iq-product${s.product === p.id ? " is-on" : ""}`}
                  onClick={() => update({ product: p.id })}
                >
                  <span className="iq-product-photo">
                    <ResponsiveImg src={p.image} alt="" sizes="(max-width: 900px) 40vw, 356px" width={1000} height={1000} />
                  </span>
                  <span className="iq-product-title">{p.title}</span>
                  <span className="iq-product-text">{p.text}</span>
                </button>
              ))}
            </div>
          </Step>

          {needsAction(s) ? (
            <Step n={step++} title="Your action">
              <div className="iq-actions" role="radiogroup" aria-label="Action">
                {IBI_ACTIONS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    role="radio"
                    aria-checked={s.action === a.id}
                    className={`iq-action${s.action === a.id ? " is-on" : ""}`}
                    onClick={() => update({ action: a.id })}
                  >
                    <ResponsiveImg src={a.image} alt="" sizes="(max-width: 900px) 90vw, 514px" />
                    <span>{a.name}</span>
                  </button>
                ))}
              </div>
              {s.action === "hmb-tactical" ? (
                <>
                  <Choices label="Action length" options={IBI_ACTION_LENGTH} value={s.actionLength} onChange={(v) => update({ actionLength: v })} />
                  <Choices label="Hand" options={IBI_ACTION_HAND} value={s.actionHand} onChange={(v) => update({ actionHand: v })} />
                  <Choices label="Bolt face" options={IBI_BOLT_FACE} value={s.boltFace} onChange={(v) => update({ boltFace: v })} />
                </>
              ) : null}
              {s.action ? (
                <Choices label="Finish" options={IBI_ACTION_FINISH[s.action]} value={s.finish} onChange={(v) => update({ finish: v })} />
              ) : null}
            </Step>
          ) : null}

          {needsBarrel(s) ? (
            <Step n={step++} title="Your barrel">
              {s.product === "barreled-action" ? (
                <p className="iq-help">
                  {action
                    ? `Chambered and fitted to your ${action.name}${rimfire ? " as a 22LR rimfire barrel" : ""}.`
                    : "Choose your action first: the barrel is chambered and fitted to it."}
                </p>
              ) : (
                <>
                  <Choices
                    label="Centrefire or rimfire"
                    options={["Centrefire", "Rimfire"]}
                    value={s.barrelKind === "rimfire" ? "Rimfire" : "Centrefire"}
                    onChange={(v) => update({ barrelKind: v === "Rimfire" ? "rimfire" : "centrefire" })}
                  />
                  <Choices label="Prefit or drop in" options={IBI_FIT_TYPES} value={s.fitType} onChange={(v) => update({ fitType: v })} />
                  <Picker label="For which rifle or action" options={lists.rifles} value={s.rifle} onChange={(v) => update({ rifle: v })} />
                </>
              )}
              {lists.materials.length > 1 ? (
                <Choices
                  label="Material"
                  options={["Stainless steel", "Carbon fiber"]}
                  value={s.material === "carbon" ? "Carbon fiber" : "Stainless steel"}
                  onChange={(v) => update({ material: v === "Carbon fiber" ? "carbon" : "stainless" })}
                />
              ) : null}
              <div className="iq-grid">
                {lists.fixedCalibre ? (
                  <div className="iq-field">
                    <span className="iq-legend">Calibre</span>
                    <p className="iq-fixed">{calibreOf(s)}</p>
                  </div>
                ) : (
                  <label className="iq-field">
                    <span className="iq-legend">Calibre</span>
                    <input
                      type="text"
                      value={s.calibre}
                      maxLength={60}
                      placeholder="e.g. 6.5 Creedmoor"
                      onChange={(event) => update({ calibre: event.target.value })}
                    />
                  </label>
                )}
                <Picker label="Contour" options={lists.contours} value={s.contour} onChange={(v) => update({ contour: v })} />
                <Picker label="Length" options={lists.lengths} value={s.length} onChange={(v) => update({ length: v })} />
              </div>
              <Choices label="Twist rate" options={lists.twists} value={s.twist} onChange={(v) => update({ twist: v })} />
              <Choices label="Muzzle" options={lists.muzzles} value={s.muzzle} onChange={(v) => update({ muzzle: v })} />
              {lists.fluting.length ? (
                <Choices label="Fluting" options={lists.fluting} value={s.fluting} onChange={(v) => update({ fluting: v })} />
              ) : null}
              <p className="iq-help">
                German 416R stainless steel{rimfire ? "" : " or carbon fiber"}.{" "}
                {rimfire ? null : <Link href="/brands/international-barrels#barrels">See the contour charts</Link>}
              </p>
              <aside className="iq-rules-note" aria-label="How this step changes">
                <strong>HOW THIS STEP CHANGES</strong>
                <p>
                  Rimfire (Deuce 2.0, or Barrel → Rimfire): stainless only · calibre fixed .22LR · lengths 22&quot; / 24&quot; ·
                  twist 1/16, 1/14, 1/12 · contour Straight .92&quot; or Straight 1.02&quot; · muzzle 1/2-28 thread or crown ·
                  no fluting. Centrefire: stainless or carbon (each opens its own contour list from the IBI charts) ·
                  calibre typed by the client · lengths 20 / 22 / 24 / 26 / 28 / 32&quot; · twist 1/10, 1/9, 1/8, 1/7.5, 1/7 ·
                  fluting on stainless only. Barrel only: adds Centrefire/Rimfire, Prefit/Drop In and &quot;For which rifle
                  or action&quot; before the barrel options.
                </p>
              </aside>
            </Step>
          ) : null}

          {s.product ? (
            <Step n={step++} title="Send your request">
              <label className="iq-field">
                <span className="iq-legend">Notes</span>
                <textarea
                  value={s.note}
                  rows={4}
                  maxLength={1500}
                  placeholder="Any other custom options, special calibres or barrel lengths you'd like quoted."
                  onChange={(event) => update({ note: event.target.value })}
                />
              </label>
              {missing.length ? (
                <p className="iq-help">Still to choose: {missing.join(", ")}.</p>
              ) : (
                <pre className="iq-summary" aria-label="Your request">{ibiQuoteRequest(s).message}</pre>
              )}
              {signedIn ? null : (
                <p className="iq-help">
                  <QuoteGateLink user={user} />
                </p>
              )}
              {error ? (
                <p className="iq-error" role="alert">
                  {error}
                </p>
              ) : null}
              <button type="submit" className="hb-button is-red iq-submit" disabled={!signedIn || loading || busy || missing.length > 0}>
                {busy ? "Sending…" : "Request my quote"}
              </button>
            </Step>
          ) : null}
        </form>
      )}
      <HouseNewsletter />
    </main>
  );
}
