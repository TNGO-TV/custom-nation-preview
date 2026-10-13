import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Package } from "lucide-react";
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
  buildLines,
  buildVisualStack,
  emptyBuild,
  specFamilyFromBuild,
  specLabel,
  actionReady,
  barrelReady,
  stockReady,
  triggerReady,
  type RifleBuild,
} from "@/lib/rifle-builder";

type Props = { terms: string; client: ClientSession };

export function RifleConfigurator({ terms, client }: Props) {
  const shellRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(0);
  const [pane, setPane] = useState<Record<string, number>>({});
  const [travel, setTravel] = useState<"none" | "forward" | "back">("none");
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

  const signedInClient = signedInConfiguratorClient(client);
  // The session loads after first render: fill the contact fields from the signed-in client once it arrives.
  useEffect(() => {
    if (!signedInClient) return;
    setFullName((current) => current || client.name || "");
    setEmail((current) => current || client.email || "");
    setPhone((current) => current || client.phone || "");
    setCity((current) => current || (client as { city?: string }).city || "");
  }, [signedInClient, client]);

  useEffect(() => {
    document.documentElement.classList.add("customise-still");
    const node = shellRef.current;
    if (!node) return () => document.documentElement.classList.remove("customise-still");
    const hold = () => {
      if (window.scrollY <= 0) {
        node.style.minHeight = "";
        return;
      }
      node.style.minHeight = `${Math.ceil(node.offsetHeight)}px`;
    };
    const release = () => {
      if (window.scrollY <= 0) node.style.minHeight = "";
    };
    node.addEventListener("pointerdown", hold, true);
    node.addEventListener("keydown", hold, true);
    window.addEventListener("scroll", release, { passive: true });
    return () => {
      node.removeEventListener("pointerdown", hold, true);
      node.removeEventListener("keydown", hold, true);
      window.removeEventListener("scroll", release);
      node.style.minHeight = "";
      document.documentElement.classList.remove("customise-still");
    };
  }, [done]);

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

  function stepComplete(id: string) {
    if (id === "stock") return stockReady(build);
    if (id === "action") return actionReady(build);
    if (id === "barrel") return barrelReady(build);
    if (id === "trigger") return triggerReady(build);
    return true;
  }

  function moveStep(next: number) {
    if (next > step && !stepComplete(current.id)) return;
    setTravel(next >= step ? "forward" : "back");
    setStep(next);
  }

  function openScreen(next: number) {
    const id = current.id;
    setTravel(next >= (pane[id] ?? 0) ? "forward" : "back");
    setPane((prev) => ({ ...prev, [id]: next }));
  }

  function goBack() {
    const id = current.id;
    setTravel("back");
    if ((pane[id] ?? 0) > 0) {
      setPane((prev) => ({ ...prev, [id]: Math.max(0, (prev[id] ?? 0) - 1) }));
      return;
    }
    if (step > 0) setStep(step - 1);
  }

  async function submit() {
    if (!signedInClient) {
      setError("Register and sign in to submit a quote.");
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
      <div className="configurator wrap" ref={shellRef}>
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
            Client portal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="configurator wrap" ref={shellRef}>
      <div className="configurator-layout">
        <section className="configurator-panel">
          <div className="configurator-step-head">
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
              <BuilderStepFields
                stepId={current.id}
                build={build}
                patch={patch}
                screen={screen}
                onScreen={openScreen}
                travel={travel}
                beside={{
                  back: step > 0 || screen > 0 ? goBack : undefined,
                  nextStep: () => moveStep(step + 1),
                }}
              />
            ) : null}

            {current.id === "review" ? (
              <div className="choice-stage" data-screen="review">
                <div className={`choice-screen is-${travel === "none" ? "none" : travel}`}>
                  <div className="configurator-review-split">
                <div className="configurator-review-build">
                  <ol className="configurator-review">
                    {reviewFrames.map((frame) => (
                      <li key={frame.id}>
                        <span className="configurator-review-photo">
                          {frame.chosen && frame.src ? (
                            <img src={frame.src} alt="" />
                          ) : frame.chosen ? (
                            <Package className="configurator-review-icon" aria-hidden="true" />
                          ) : null}
                        </span>
                        <span className="configurator-review-copy">
                          <span>{frame.label}</span>
                          <strong>{frame.chosen ? frame.caption : "Not chosen"}</strong>
                        </span>
                      </li>
                    ))}
                  </ol>
                  <button type="button" className="text-link" disabled={busy} onMouseDown={(event) => event.preventDefault()} onClick={goBack}>
                    Back
                  </button>
                </div>
                <form
                  className="configurator-review-quote"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (quoteReason === "" && !busy) submit();
                  }}
                >
                  {!signedInClient ? (
                    <p className="configurator-sign-in">
                      Sign in to request the quote. <Link href="/account">Client login</Link>
                    </p>
                  ) : null}
                  <label className="field">
                    Name
                    <input value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" />
                  </label>
                  <label className="field">
                    Email
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
                  </label>
                  <label className="field">
                    WhatsApp number
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} required autoComplete="tel" />
                  </label>
                  <label className="field">
                    City
                    <input value={city} onChange={(e) => setCity(e.target.value)} required autoComplete="address-level2" />
                  </label>
                  <label className="field">
                    Note
                    <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={2000} />
                  </label>
                  <label className="sr-only" aria-hidden="true">
                    Company website
                    <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
                  </label>
                  {terms.trim() && terms.trim() !== DEFAULT_CONFIGURATOR_TERMS.trim() ? (
                    <div className="configurator-terms-body">{terms}</div>
                  ) : null}
                  <label className="checkbox-label">
                    <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
                    I accept the terms.
                  </label>
                  {signedInClient && quoteReason ? <p className="configurator-reason" role="status">{quoteReason}</p> : null}
                  <button type="submit" className="button red" disabled={quoteReason !== "" || busy}>
                    {busy ? "Sending…" : "Submit"}
                  </button>
                </form>
                  </div>
                </div>
              </div>
            ) : null}
          </div>

          {error ? (
            <div className="notice error" role="alert" style={{ marginTop: 20 }}>
              {error}
            </div>
          ) : null}

        </section>
      </div>
    </div>
  );
}

function isBuilderStep(id: string): id is BuilderStepId {
  return id === "stock" || id === "action" || id === "barrel" || id === "trigger" || id === "accessories";
}
