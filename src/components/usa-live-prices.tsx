import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import { usaLivePriceCopy } from "@/lib/usa-buy-shell";
import { shapePublicUsaPriceItems, type UsaLivePriceItem } from "@/lib/usa-live-prices";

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
  const [items, setItems] = useState<UsaLivePriceItem[]>([]);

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
          setItems([]);
          setPhase("unavailable");
          return;
        }
        setItems(shapePublicUsaPriceItems(data.items));
        setPhase("ready");
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
          setPhase("unavailable");
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const copy = usaLivePriceCopy;
  return (
    <section id="usa-live-prices" className="wrap usa-launch-block" aria-label="Live USA prices in rand" data-usa-prices={phase === "ready" && items.length === 0 ? "empty" : phase}>
      <p className="usa-kicker">{copy.eyebrow}</p>
      <h2>
        {copy.title} <em>{copy.subtitle}</em>
      </h2>
      <p className="usa-lead">{copy.body}</p>
      <p className="usa-lead usa-price-aside">{copy.facilitates}</p>
      {phase === "loading" ? <p className="usa-price-status">{copy.loading}</p> : null}
      {phase === "unavailable" ? (
        <p className="usa-price-status" role="status">
          {copy.unavailable}
        </p>
      ) : null}
      {phase === "ready" && items.length === 0 ? (
        <p className="usa-price-status" role="status">
          {copy.empty}
        </p>
      ) : null}
      {phase === "ready" && items.length > 0 ? <UsaLivePriceGrid items={items} /> : null}
      <p className="usa-price-aside">{copy.aside}</p>
    </section>
  );
}

function UsaLivePriceGrid({ items }: { items: UsaLivePriceItem[] }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  return (
    <ul className="usa-price-grid">
      {items.map((item) => (
        <UsaLivePriceCard key={item.defaultCode} item={item} signedIn={signedIn} sessionLoading={loading} />
      ))}
    </ul>
  );
}

function UsaLivePriceCard({
  item,
  signedIn,
  sessionLoading,
}: {
  item: UsaLivePriceItem;
  signedIn: boolean;
  sessionLoading: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");
  const copy = usaLivePriceCopy;

  async function requestItem() {
    if (!signedIn) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "brand-tile",
          brandSlug: item.brandSlug,
          lines: [{ name: item.name, code: item.defaultCode, qty: 1 }],
          message: `USA live price request (${item.defaultCode}) at ZAR ${item.listPriceZar.toFixed(2)}. Custom Nation facilitates the import.`,
          specFamily: item.brandSlug,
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
    <li data-default-code={item.defaultCode} data-list-price={item.listPriceZar}>
      <div className={`usa-price-visual${item.image ? " has-photo" : ""}`}>
        {item.image ? <img src={item.image} alt={item.label} loading="lazy" decoding="async" /> : null}
      </div>
      <div className="usa-price-copy">
        <h3>{item.label}</h3>
        {item.name !== item.label ? <p>{item.name}</p> : null}
        <p className="usa-price-code">Code {item.defaultCode}</p>
        <p className="usa-price-figure">
          <span>
            {copy.priceLabel} · {copy.currencyName}
          </span>
          <strong>{formatZar(item.listPriceZar)}</strong>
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
