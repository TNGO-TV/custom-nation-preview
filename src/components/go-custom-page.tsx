import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { QuoteGateLink, useClientSession } from "@/components/client-auth";
import { BarHeading, HouseHero, HouseNewsletter, ResponsiveImg, useHashScroll } from "@/components/house-blocks";
import { HouseQuote } from "@/components/house-quote";
import { Link } from "@/components/site-chrome";
import {
  GO_CUSTOM_CARDS,
  GO_CUSTOM_PAGES,
  cardQuoteRequest,
  cardsFor,
  fieldOptions,
  formatRand,
  missingChoices,
  type GoCustomCard,
  type GoCustomKind,
  type Selections,
} from "@/lib/go-custom-cards";

/**
 * Go Custom pages (Barreled Actions, Actions, Barrels) and the Specials barreled actions.
 * Figma: "Go Custom — … • Desktop — DESIGN (12 Oct 2026)" 441:476 / 441:1088 / 441:1734, Specials 443:476.
 * One showcase band per product: photo (+ part photos), copy, "From" price, options, Request a quote.
 */

/** Neutral hero per page (no single brand's logo across a multi-brand page). */
const HERO: Record<GoCustomKind, { src: string; alt: string }> = {
  "barreled-actions": { src: "/images/heroes/gc-barreled-actions-hero.jpg", alt: "Hardy precision rifle on a bipod, studio light" },
  actions: { src: "/images/heroes/gc-actions-hero.jpg", alt: "American Rifle Company chassis rifles on a tripod in the field" },
  barrels: { src: "/images/heroes/gc-barrels-hero.jpg", alt: "Row of fluted precision rifle barrels" },
  specials: { src: "/images/heroes/specials-hero-rock.jpg", alt: "Hardy Project X rifle on a bipod against a rock outcrop" },
  builds: { src: "/images/heroes/specials-hero-rock.jpg", alt: "A complete Custom Nation rifle build" },
};
export const GO_CUSTOM_HERO = HERO;
const WHATSAPP = "https://wa.me/27839224211";
const TABS: Array<{ kind: GoCustomKind; label: string }> = [
  { kind: "barreled-actions", label: "Barreled Actions" },
  { kind: "actions", label: "Actions" },
  { kind: "barrels", label: "Barrels" },
];
const HOW: Record<GoCustomKind, Array<[string, string]>> = {
  "barreled-actions": [
    ["Choose your build", "Pick the combination below."],
    ["Set your options", "Length, hand, bolt face, calibre, contour and trigger."],
    ["We price it by hand", "Your quotation arrives in your client space."],
  ],
  actions: [
    ["Choose your action", "Nine actions from five makers."],
    ["Set your options", "Length, hand, bolt face and finish."],
    ["We price it by hand", "Your quotation arrives in your client space."],
  ],
  barrels: [
    ["Choose your barrel", "IBI, Lothar Walther or Proof Research."],
    ["Set your options", "Fit, rifle, calibre, contour, length, twist and muzzle."],
    ["We price it by hand", "Your quotation arrives in your client space."],
  ],
  specials: [
    ["Choose a special", "Barreled actions on special."],
    ["Add your trigger", "TriggerTech or Timney, single or two stage."],
    ["We price it by hand", "Your quotation arrives in your client space."],
  ],
  builds: [
    ["Choose your build", "A complete rifle around one of our partner chassis or stocks."],
    ["Set your options", "Stock, colour, barrel and trigger."],
    ["We price it by hand", "Your quotation arrives in your client space."],
  ],
};
const PART_LABEL = ["Action", "Barrel", "Trigger"];

/** "From" prices for every card, from Odoo via /api/go-custom/prices. */
export function useGoCustomPrices() {
  const [prices, setPrices] = useState<Record<string, number | null> | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/go-custom/prices", { signal: controller.signal })
      .then((r) => r.json())
      .then((data: { prices?: Record<string, number | null> }) => setPrices(data.prices || {}))
      .catch(() => setPrices({}));
    return () => controller.abort();
  }, []);
  return prices;
}

function Photo({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  if (!src) {
    return (
      <span className={`gc-photo is-empty ${className || ""}`} role="img" aria-label={`${alt}: photo to come`}>
        Photo to come
      </span>
    );
  }
  return (
    <span className={`gc-photo ${className || ""}`}>
      <ResponsiveImg src={src} alt={alt} sizes="(max-width: 900px) 100vw, 592px" />
    </span>
  );
}

export function GoCustomCardBand({ card, index, price }: { card: GoCustomCard; index: number; price: number | null | undefined }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [sel, setSel] = useState<Selections>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");
  const missing = missingChoices(card, sel);
  const fullBuild = card.kind === "builds";
  const flip = !fullBuild && index % 2 === 1;
  const multi = card.groups.length > 1;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!signedIn || busy) return;
    if (missing.length) {
      setError(`Still to choose: ${missing.join(", ")}.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cardQuoteRequest(card, sel, note)),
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

  return (
    <section id={card.id} className={`gc-band${flip ? " is-flip" : ""}${fullBuild ? " is-build" : ""}`} aria-labelledby={`${card.id}-title`}>
      {fullBuild ? null : (
      <div className="gc-media">
        <Photo src={card.image} alt={card.title} className="gc-hero-photo" />
        {card.thumbs ? (
          <ul className="gc-parts">
            {card.thumbs.map((thumb, i) => (
              <li key={i}>
                {Array.isArray(thumb) ? (
                  <span className="gc-pair">
                    <Photo src={thumb[0]} alt="TriggerTech" />
                    <Photo src={thumb[1]} alt="Timney" />
                  </span>
                ) : (
                  <Photo src={thumb} alt={card.parts[i]?.label || PART_LABEL[i]} />
                )}
                <small>{PART_LABEL[i]}</small>
                <strong>{card.parts[i]?.label || "TriggerTech or Timney"}</strong>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      )}

      <div className="gc-copy">
        <p className="gc-brand">
          {fullBuild ? <span className="gc-special-tag">Full build quote</span> : card.kind === "specials" ? <span className="gc-special-tag">Special</span> : <b aria-hidden="true">{String(index + 1).padStart(2, "0")}</b>}
          {card.brand}
        </p>
        <h2 id={`${card.id}-title`}>{card.title}</h2>
        <p className="gc-blurb">{card.blurb}</p>
        {card.parts.length > 1 ? (
          <div className="gc-included">
            <p>What&rsquo;s included</p>
            <ul>
              {card.parts.map((p) => (
                <li key={p.label}>{p.label}</li>
              ))}
              {card.kind === "specials" ? <li>TriggerTech or Timney trigger (your choice)</li> : null}
            </ul>
          </div>
        ) : null}
        <p className="gc-price" aria-live="polite">
          {price ? (
            <>
              <small>From</small> {formatRand(price)}
            </>
          ) : price === null ? (
            <span className="is-request">Price on request</span>
          ) : (
            <span className="is-loading">&nbsp;</span>
          )}
        </p>

        {doneId ? (
          <div className="gc-done" role="status">
            <strong>Quote request received · {doneId.slice(0, 8).toUpperCase()}</strong>
            <p>We&rsquo;ll price it by hand and send the quotation to your client space.</p>
            <Link className="hb-button is-red" href="/account">
              Open my client space
            </Link>
          </div>
        ) : (
          <form className="gc-panel" onSubmit={(event) => void submit(event)}>
            <p className="gc-panel-title">Your options</p>
            {card.groups.map((group) => (
              <fieldset key={group.title + (group.part ?? "")} className="gc-group">
                {multi ? <legend>{group.title}</legend> : <legend className="sr-only">{group.title}</legend>}
                <div className="gc-fields">
                  {group.fields.map((field) => (
                    <label key={field.key} className="gc-field">
                      <span>{field.label}</span>
                      {fieldOptions(field, sel) ? (
                        <select
                          value={sel[field.key] || ""}
                          disabled={Boolean(field.optionsBy && !sel[field.optionsBy.field])}
                          onChange={(e) => {
                            const next = { ...sel, [field.key]: e.target.value };
                            // A dependent answer (e.g. colour) resets when the answer it depends on changes.
                            for (const other of card.groups.flatMap((g) => g.fields)) if (other.optionsBy?.field === field.key) delete next[other.key];
                            setSel(next);
                          }}
                        >
                          <option value="">{field.optionsBy && !sel[field.optionsBy.field] ? "Choose model first" : "Choose…"}</option>
                          {(fieldOptions(field, sel) || []).map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input value={sel[field.key] || ""} maxLength={60} placeholder="Type…" onChange={(e) => setSel({ ...sel, [field.key]: e.target.value })} />
                      )}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <label className="gc-field gc-note">
              <span>Note (optional)</span>
              <textarea value={note} rows={2} maxLength={1000} onChange={(e) => setNote(e.target.value)} />
            </label>
            {error ? (
              <p className="gc-error" role="alert">
                {error}
              </p>
            ) : null}
            {signedIn ? null : (
              <p className="gc-gate">
                <QuoteGateLink user={user} />
              </p>
            )}
            <div className="gc-ctas">
              <button type="submit" className="hb-button is-red" disabled={!signedIn || loading || busy}>
                {busy ? "Sending…" : "Request a quote"} <ArrowRight size={16} aria-hidden="true" />
              </button>
              <a className="hb-button is-outline" href={`${WHATSAPP}?text=${encodeURIComponent(`Hi Custom Nation, I'd like a quote on: ${card.title}`)}`} target="_blank" rel="noopener noreferrer">
                Ask on WhatsApp
              </a>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}

/** Intro, product index, how it works, and one band per product. Used by Go Custom and Specials. */
export function GoCustomShowcase({ kind, withHow = true, withIndex = true }: { kind: GoCustomKind; withHow?: boolean; withIndex?: boolean }) {
  const page = GO_CUSTOM_PAGES[kind];
  const cards = cardsFor(kind);
  const prices = useGoCustomPrices();
  return (
    <>
      <section className="gc-intro" aria-labelledby={`gc-${kind}-heading`}>
        <BarHeading id={`gc-${kind}-heading`}>{page.heading}</BarHeading>
        <p>{page.intro}</p>
        {withIndex ? <ul className="gc-index" aria-label={`${page.title}: products`}>
          {cards.map((card, i) => (
            <li key={card.id}>
              <a href={`#${card.id}`}>
                <b>{String(i + 1).padStart(2, "0")}</b> {card.title}
              </a>
            </li>
          ))}
        </ul> : null}
      </section>
      {withHow ? (
        <ol className="gc-how" aria-label="How it works">
          {HOW[kind].map(([title, body], i) => (
            <li key={title}>
              <b>{String(i + 1).padStart(2, "0")}</b>
              <strong>{title}</strong>
              <span>{body}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {cards.map((card, i) => (
        <GoCustomCardBand key={card.id} card={card} index={i} price={prices ? (prices[card.id] ?? null) : undefined} />
      ))}
    </>
  );
}

/** Build-out bands for chosen cards (used on brand pages, e.g. IBI). Same bands, options and quote flow as Go Custom. */
export function GoCustomBuildOuts({ ids }: { ids: readonly string[] }) {
  const prices = useGoCustomPrices();
  const cards = ids.map((id) => GO_CUSTOM_CARDS.find((card) => card.id === id)).filter((card): card is GoCustomCard => Boolean(card));
  return (
    <>
      {cards.map((card, i) => (
        <GoCustomCardBand key={card.id} card={card} index={i} price={prices ? (prices[card.id] ?? null) : undefined} />
      ))}
    </>
  );
}

export function GoCustomPage({ kind }: { kind: Exclude<GoCustomKind, "specials"> }) {
  useHashScroll();
  const page = GO_CUSTOM_PAGES[kind];
  return (
    <main id="main" className="hb-page gc-page">
      <HouseHero country="GO CUSTOM" title={page.title} tagline={page.intro.split(". ")[0]} cta={{ label: "Request a quote", href: "#quote" }} image={HERO[kind]} />
      <nav className="hb-index gc-tabs" aria-label="Go Custom">
        <p>CUSTOM NATION / GO CUSTOM / {page.title.toUpperCase()}</p>
        <ul>
          {TABS.map((tab) => (
            <li key={tab.kind}>
              <Link href={GO_CUSTOM_PAGES[tab.kind].href} className={tab.kind === kind ? "is-current" : undefined} aria-current={tab.kind === kind ? "page" : undefined}>
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <GoCustomShowcase kind={kind} />
      <HouseQuote
        brandSlug={kind}
        source={`go-custom-${kind}`}
        specFamily={kind}
        models={cardsFor(kind).map((card) => card.title)}
      />
      <HouseNewsletter />
    </main>
  );
}
