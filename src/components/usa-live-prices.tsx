import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import { usaLivePriceCopy } from "@/lib/usa-buy-shell";
import { shapePublicUsaPriceItems, usaProductShells, type UsaLivePriceItem, type UsaProductShell } from "@/lib/usa-live-prices";

function formatZar(value: number) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

type Phase = "loading" | "ready" | "unavailable";

export function UsaLivePrices() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [live, setLive] = useState<UsaLivePriceItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/usa/prices")
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as {
          ok?: boolean;
          currency?: string;
          companyId?: number;
          items?: unknown;
        } | null;
        if (cancelled) return;
        if (!response.ok || !data || data.ok !== true || data.currency !== "ZAR" || (data.companyId !== undefined && data.companyId !== 2)) {
          setLive([]);
          setPhase("unavailable");
          return;
        }
        setLive(shapePublicUsaPriceItems(data.items));
        setPhase("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setLive([]);
          setPhase("unavailable");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const shells = usaProductShells(phase === "ready" ? live : []);
  const copy = usaLivePriceCopy;
  return (
    <section id="usa-live-prices" className="wrap usa-launch-block" aria-label="USA product shells" data-usa-prices={phase}>
      <p className="usa-kicker">{copy.eyebrow}</p>
      <h2>
        {copy.title} <em>{copy.subtitle}</em>
      </h2>
      <p className="usa-lead">{copy.body}</p>
      <p className="usa-lead usa-price-aside">{copy.facilitates}</p>
      {phase === "unavailable" ? (
        <p className="usa-price-status" role="status">
          {copy.unavailable}
        </p>
      ) : null}
      <UsaProductShellGrid shells={shells} phase={phase} />
      <p className="usa-price-aside">{copy.aside}</p>
    </section>
  );
}

function UsaProductShellGrid({ shells, phase }: { shells: UsaProductShell[]; phase: Phase }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  return (
    <ul className="usa-price-grid">
      {shells.map((shell) => (
        <UsaProductShellCard
          key={shell.defaultCode}
          shell={shell}
          phase={phase}
          signedIn={signedIn}
          sessionLoading={loading}
        />
      ))}
    </ul>
  );
}

function UsaProductShellCard({
  shell,
  phase,
  signedIn,
  sessionLoading,
}: {
  shell: UsaProductShell;
  phase: Phase;
  signedIn: boolean;
  sessionLoading: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");
  const copy = usaLivePriceCopy;
  const live = shell.listPriceZar != null;
  const priceState = live ? "live" : phase === "loading" ? "loading" : "hold";

  async function requestItem() {
    if (!signedIn) return;
    setBusy(true);
    setError("");
    try {
      const priceNote = live ? ` at ZAR ${shell.listPriceZar!.toFixed(2)}` : "";
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "brand-tile",
          brandSlug: shell.brandSlug,
          lines: [{ name: shell.name, code: shell.defaultCode, qty: 1 }],
          message: `USA product request (${shell.defaultCode})${priceNote}. Custom Nation facilitates the import.`,
          specFamily: shell.brandSlug,
        }),
      });
      const data = (await response.json()) as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="usa-product-shell" data-default-code={shell.defaultCode} data-price-state={priceState} data-list-price={live ? shell.listPriceZar : undefined}>
      <div className={`usa-price-visual${shell.image ? " has-photo" : ""}`}>
        {shell.image ? <img src={shell.image} alt="" loading="lazy" decoding="async" /> : null}
      </div>
      <div className="usa-price-copy">
        <h3>{shell.label}</h3>
        {shell.name !== shell.label ? <p>{shell.name}</p> : null}
        <p className="usa-price-code">Code {shell.defaultCode}</p>
        <p className="usa-price-figure">
          <span>
            {copy.priceLabel} · {copy.currencyName}
          </span>
          {live ? (
            <strong>{formatZar(shell.listPriceZar!)}</strong>
          ) : (
            <strong className="is-hold">{phase === "loading" ? copy.loading : copy.priceHold}</strong>
          )}
        </p>
        {doneId ? (
          <p className="usa-price-note" role="status">
            {copy.received} ({doneId.slice(0, 8).toUpperCase()}).
          </p>
        ) : signedIn ? (
          <>
            <button type="button" className="button red" disabled={busy} onClick={() => void requestItem()}>
              {copy.request} <ArrowUpRight size={18} />
            </button>
            {error ? (
              <p className="usa-price-note" role="alert">
                {error}
              </p>
            ) : null}
          </>
        ) : sessionLoading ? (
          <button type="button" className="button red" disabled>
            {copy.signIn} <ArrowUpRight size={18} />
          </button>
        ) : (
          <Link className="button red" href="/account">
            {copy.signIn} <ArrowUpRight size={18} />
          </Link>
        )}
      </div>
    </li>
  );
}
