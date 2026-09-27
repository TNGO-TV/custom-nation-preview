import { useEffect, useMemo, useState } from "react";
import { Link } from "@/components/site-chrome";
import { signedInConfiguratorClient, useConfiguratorSession } from "@/components/configurator-session";
import { BuilderStepFields, type BuilderStepId } from "@/components/rifle-builder-steps";
import { formatZar, priceForBuild } from "@/lib/configurator-price";
import { quoteRequestReason } from "@/lib/quote-request-gate";
import { rifleQuoteRequestBody } from "@/lib/rifle-quote-body";
import {
  accessoryLabels,
  actionLabel,
  barrelLabel,
  buildHero,
  buildLines,
  emptyBuild,
  specFamilyFromBuild,
  stockLabel,
  stockReady,
  triggerLabel,
  type RifleBuild,
} from "@/lib/rifle-builder";

const CPQ_STEPS: { id: string; label: string; builder: BuilderStepId }[] = [
  { id: "stock", label: "Stock", builder: "stock" },
  { id: "action", label: "Action", builder: "action" },
  { id: "barrel", label: "Barrel", builder: "barrel" },
  { id: "trigger", label: "Trigger", builder: "trigger" },
  { id: "glass", label: "Glass", builder: "accessories" },
];

/** Rand price. Holds until a company-2 list price is known for the whole build. */
export function CpqPriceCard({ totalZar }: { totalZar: number | null }) {
  const live = typeof totalZar === "number" && Number.isFinite(totalZar) && totalZar > 0;
  return (
    <div className="cpq-price-card" data-price-state={live ? "live" : "hold"}>
      <p className="cpq-price-figure">
        <span>Price · ZAR</span>
        <strong className={live ? undefined : "is-hold"}>{live ? formatZar(totalZar) : "Price when live"}</strong>
      </p>
    </div>
  );
}

function specValue(build: RifleBuild, id: string) {
  if (id === "stock") return stockLabel(build);
  if (id === "action") return actionLabel(build);
  if (id === "barrel") return barrelLabel(build);
  if (id === "trigger") return triggerLabel(build);
  if (id === "glass") return accessoryLabels(build).join(" · ");
  return "";
}

function stepChosen(build: RifleBuild, step: number) {
  if (step === 0) return Boolean(build.stockFamily);
  if (step === 1) return Boolean(build.actionBrand);
  if (step === 2) return Boolean(build.barrelBrand);
  if (step === 3) return Boolean(build.triggerKind);
  if (step === 4) return accessoryLabels(build).length > 0;
  return false;
}

/** House photo for the active choice, or the latest earlier choice. Empty well until then. */
function housePhoto(build: RifleBuild, step: number) {
  for (let index = Math.min(step, CPQ_STEPS.length - 1); index >= 0; index -= 1) {
    if (stepChosen(build, index)) return buildHero(build, index);
  }
  return "";
}

/** Shared sale and staff configurator. Same builder, company-2 price, and quote as customise. */
export function CpqShell() {
  const { client, terms } = useConfiguratorSession();
  const [step, setStep] = useState(0);
  const [build, setBuild] = useState<RifleBuild>(emptyBuild());
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ id: string } | null>(null);
  const [startedAt] = useState(() => Date.now());
  const [priceBook, setPriceBook] = useState<unknown[]>([]);

  const signedIn = signedInConfiguratorClient(client);

  useEffect(() => {
    if (!client || client.id === "guest") return;
    setFullName((current) => current || client.name || "");
    setEmail((current) => current || client.email || "");
    setPhone((current) => current || client.phone || "");
    setCity((current) => current || client.city || "");
  }, [client]);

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

  const lines = useMemo(() => buildLines(build), [build]);
  const price = useMemo(() => priceForBuild(build, priceBook), [build, priceBook]);
  const hero = housePhoto(build, step);
  const active = CPQ_STEPS[step] ?? CPQ_STEPS[0];
  const quoteReason = quoteRequestReason({
    signedIn,
    termsAccepted: acceptTerms,
    stockReady: stockReady(build),
  });
  const canRequest = quoteReason === "" && !busy;

  function patch(next: Partial<RifleBuild>) {
    setBuild((prev) => ({ ...prev, ...next }));
    setError("");
  }

  async function submit() {
    if (!signedIn) {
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
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cpq-shell">
      <div className="cpq-stage">
        <section className="cpq-panel cpq-visual" aria-label="House photo">
          <p className="eyebrow">
            <span className="red-line" />
            Visual
          </p>
          <div className="cpq-photo-well" aria-hidden="true">
            {hero ? <img src={hero} alt="" /> : null}
          </div>
        </section>
        <aside className="cpq-panel cpq-price" aria-label="Price">
          <p className="eyebrow">
            <span className="red-line" />
            Price
          </p>
          <CpqPriceCard totalZar={price.state === "live" ? price.totalZar : null} />
          {done ? (
            <div className="cpq-received">
              <p className="eyebrow">
                <span className="red-line" />
                Quote received
              </p>
              <strong>With the team.</strong>
              <p>Ref {done.id.slice(0, 8).toUpperCase()}</p>
            </div>
          ) : (
            <>
              {signedIn ? (
                <div className="cpq-quote-fields">
                  <label className="field">
                    Full name
                    <input value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" />
                  </label>
                  <label className="field">
                    Email
                    <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" />
                  </label>
                  <label className="field">
                    Mobile
                    <input value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" />
                  </label>
                  <label className="field">
                    City
                    <input value={city} onChange={(event) => setCity(event.target.value)} autoComplete="address-level2" />
                  </label>
                  <label className="field">
                    Note <span className="field-help">(optional)</span>
                    <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={2000} />
                  </label>
                  <label className="sr-only" aria-hidden="true">
                    Company website
                    <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
                  </label>
                  <div className="configurator-terms">
                    <div className="eyebrow">Terms</div>
                    <div className="configurator-terms-body">{terms}</div>
                    <label className="checkbox-label">
                      <input type="checkbox" checked={acceptTerms} onChange={(event) => setAcceptTerms(event.target.checked)} />
                      I accept the terms.
                    </label>
                  </div>
                </div>
              ) : (
                <p className="field-help cpq-signin" role="status">
                  Prices stay visible. {quoteReason} <Link href="/account">Client login</Link>
                </p>
              )}
              {signedIn && quoteReason ? (
                <p className="field-help cpq-quote-reason" role="status">
                  {quoteReason}
                </p>
              ) : null}
              {error ? (
                <div className="notice error" role="alert">
                  {error}
                </div>
              ) : null}
              <button
                className="button red cpq-submit"
                type="button"
                disabled={!canRequest}
                onClick={() => void submit()}
                title={quoteReason || undefined}
              >
                {busy ? "Sending…" : "Request quote"}
              </button>
            </>
          )}
        </aside>
      </div>
      <section className="cpq-panel" aria-label="Options">
        <p className="eyebrow">
          <span className="red-line" />
          Options
        </p>
        <div className="cpq-scroller" role="tablist">
          {CPQ_STEPS.map((item, index) => {
            const value = specValue(build, item.id);
            return (
              <button
                className={index === step ? "cpq-step is-on" : "cpq-step"}
                role="tab"
                type="button"
                aria-selected={index === step}
                key={item.id}
                onClick={() => setStep(index)}
              >
                <small>{String(index + 1).padStart(2, "0")}</small>
                <strong>{item.label}</strong>
                <span className={value ? "is-set" : undefined}>{value || "Not chosen"}</span>
              </button>
            );
          })}
        </div>
        <div className="cpq-step-editor">
          <BuilderStepFields stepId={active.builder} build={build} patch={patch} />
        </div>
      </section>
      <section className="cpq-panel" aria-label="Selected specs">
        <p className="eyebrow">
          <span className="red-line" />
          Specs
        </p>
        <ol className="cpq-specs">
          {CPQ_STEPS.map((item) => {
            const value = specValue(build, item.id);
            return (
              <li key={item.id}>
                <span>{item.label}</span>
                <strong>{value || "Not chosen"}</strong>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
