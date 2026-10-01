import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { Link } from "@/components/site-chrome";
import type { ClientSession } from "@/components/client-auth";
import { signedInConfiguratorClient } from "@/components/configurator-session";
import { CpqPriceCard } from "@/components/cpq-shell";
import { BuilderStepFields, type BuilderStepId } from "@/components/rifle-builder-steps";
import { priceForBuild } from "@/lib/configurator-price";
import { quoteRequestReason } from "@/lib/quote-request-gate";
import { rifleQuoteRequestBody } from "@/lib/rifle-quote-body";
import { DEFAULT_CONFIGURATOR_TERMS } from "@/lib/rifle-quote";
import {
  BUILDER_STEPS,
  actionReady,
  barrelReady,
  buildLines,
  buildVisualStack,
  emptyBuild,
  specFamilyFromBuild,
  specLabel,
  stockReady,
  triggerReady,
  type RifleBuild,
} from "@/lib/rifle-builder";

type Props = { terms: string; client: ClientSession };

export function RifleConfigurator({ terms, client }: Props) {
  const [step, setStep] = useState(0);
  const [pane, setPane] = useState<Record<string, number>>({});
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
  const stepHead = useRef<HTMLDivElement>(null);
  const shouldScroll = useRef(false);

  const signedInClient = signedInConfiguratorClient(client);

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
  const quoteReason = quoteRequestReason({
    signedIn: signedInClient,
    termsAccepted: acceptTerms,
    stockReady: stockReady(build),
  });
  const lines = useMemo(() => buildLines(build), [build]);
  const price = useMemo(() => priceForBuild(build, priceBook), [build, priceBook]);
  const reviewFrames = useMemo(() => buildVisualStack(build), [build]);
  const progressSteps = BUILDER_STEPS.filter((item) => item.id !== "submit");

  function patch(next: Partial<RifleBuild>) {
    setBuild((prev) => ({ ...prev, ...next }));
    setError("");
  }

  const screen = pane[current.id] ?? 0;

  function moveStep(next: number) {
    shouldScroll.current = true;
    setStep(next);
  }

  function openScreen(next: number) {
    const id = current.id;
    shouldScroll.current = true;
    setPane((prev) => ({ ...prev, [id]: next }));
  }

  function goBack() {
    const id = current.id;
    if ((pane[id] ?? 0) > 0) {
      shouldScroll.current = true;
      setPane((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) - 1) }));
      return;
    }
    if (step > 0) moveStep(step - 1);
  }

  useEffect(() => {
    if (!shouldScroll.current) return;
    shouldScroll.current = false;
    const node = stepHead.current;
    if (!node) return;
    requestAnimationFrame(() => {
      const top = node.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    });
  }, [step, pane]);

  function canContinue() {
    if (current.id === "stock") return stockReady(build);
    if (current.id === "action") return actionReady(build);
    if (current.id === "barrel") return barrelReady(build);
    if (current.id === "trigger") return triggerReady(build);
    if (current.id === "review") return true;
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
        body: JSON.stringify(
          rifleQuoteRequestBody({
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
          }),
        ),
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
        <section className="configurator-panel">
          <div className="configurator-step-head" ref={stepHead}>
            <nav className="configurator-progress" aria-label="Build steps">
              {progressSteps.map((item, index) => {
                const done = index < step;
                const currentStep = index === step;
                return (
                  <span key={item.id} className={currentStep ? "is-current" : done ? "is-done" : undefined} aria-current={currentStep ? "step" : undefined}>
                    {done ? <Check size={14} aria-hidden="true" /> : null}
                    {item.title}
                  </span>
                );
              })}
            </nav>
            <h2>{current.title}</h2>
          </div>

          <div className="configurator-step-body">
            {isBuilderStep(current.id) ? (
              <BuilderStepFields stepId={current.id} build={build} patch={patch} screen={screen} onScreen={openScreen} />
            ) : null}

            {current.id === "review" ? (
              <>
                <CpqPriceCard totalZar={price.state === "live" ? price.totalZar : null} />
                <ol className="configurator-review">
                  {reviewFrames.map((frame) => (
                    <li key={frame.id}>
                      <span className="configurator-review-photo">
                        {frame.chosen && frame.src ? <img src={frame.src} alt="" /> : null}
                      </span>
                      <span className="configurator-review-copy">
                        <span>{frame.label}</span>
                        <strong>{frame.chosen ? frame.caption : "Not chosen"}</strong>
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            ) : null}

            {current.id === "submit" && (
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
            {step > 0 || screen > 0 ? (
              <button type="button" className="text-link" disabled={busy} onClick={goBack}>
                <ArrowLeft size={16} />
                Back
              </button>
            ) : (
              <span />
            )}
            {current.id === "action" || current.id === "barrel" || current.id === "trigger" ? (
              <button type="button" className="button outline" disabled={busy} onClick={() => moveStep(step + 1)}>
                Skip <ArrowRight size={18} />
              </button>
            ) : null}
            {step < BUILDER_STEPS.length - 1 ? (
              <button type="button" className="button dark" disabled={!canContinue() || busy} onClick={() => moveStep(step + 1)}>
                Next <ArrowRight size={18} />
              </button>
            ) : (
              <div className="studio-submit-gate">
                {!signedInClient ? (
                  <p className="field-help" role="status">
                    Prices stay visible. {quoteReason}{" "}
                    <Link href="/account">Client login</Link>
                  </p>
                ) : quoteReason ? (
                  <p className="field-help" role="status">
                    {quoteReason}
                  </p>
                ) : null}
                <button
                  type="button"
                  className="button red"
                  disabled={quoteReason !== "" || busy}
                  onClick={submit}
                  title={quoteReason || undefined}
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

function isBuilderStep(id: string): id is BuilderStepId {
  return id === "stock" || id === "action" || id === "barrel" || id === "trigger" || id === "accessories";
}
