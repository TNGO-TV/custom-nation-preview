import { useState, type FormEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BrandHouseClose, FilmPlayer } from "@/components/brand-editorial";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import {
  hardyDifference,
  hardyDifferencePhoto,
  hardyFilms,
  hardyHero,
  hardyHeroImage,
  hardyHybridBanner,
  hardyImageSize,
  hardyModels,
  hardyQuoteAccessories,
  hardyQuoteActions,
  hardyQuoteColours,
  hardyQuoteModels,
  hardySlogan,
  type HardyFrame,
  type HardyModel,
} from "@/lib/hardy-house";
import type { Brand } from "@/lib/catalogue";

const MODEL_TABS = [
  { id: "intro", label: "Intro" },
  { id: "specs", label: "Specifications" },
  { id: "features", label: "Features" },
] as const;

type ModelTab = (typeof MODEL_TABS)[number]["id"];
type DifferenceId = (typeof hardyDifference)[number]["id"];

function photoSrc(src: string) {
  return encodeURI(src);
}

function HardySlider({ frames, label, alt }: { frames: readonly HardyFrame[]; label: string; alt: string }) {
  const [index, setIndex] = useState(0);
  const count = frames.length;
  const frame = frames[Math.min(index, Math.max(count - 1, 0))];
  if (!frame) return null;
  const step = (delta: number) => setIndex((current) => (current + delta + count) % count);

  return (
    <div className="hardy-slider" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="hardy-slider-frame">
        {frame.src ? (
          <img
            src={photoSrc(frame.src)}
            alt={alt}
            loading="lazy"
            decoding="async"
            width={frame.width}
            height={frame.height}
          />
        ) : (
          <p className="hardy-missing">{frame.missing}</p>
        )}
        {count > 1 ? (
          <>
            <button
              type="button"
              className="hardy-slider-arrow is-prev"
              aria-label="Previous photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="hardy-slider-arrow is-next"
              aria-label="Next photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(1)}
            >
              <ChevronRight size={22} />
            </button>
          </>
        ) : null}
      </div>
      <p className="hardy-slider-count">
        {index + 1} of {count}
      </p>
    </div>
  );
}

function HardyModelBlock({ model }: { model: HardyModel }) {
  const [tab, setTab] = useState<ModelTab>("intro");
  return (
    <article id={model.id} className="hardy-model" aria-label={model.headline}>
      <div className="hardy-model-copy">
        <div className="hardy-logo-slot">
          <img
            src={photoSrc(model.logo)}
            alt={model.headline}
            loading="lazy"
            decoding="async"
            {...hardyImageSize(model.logo)}
          />
        </div>
        <h3 className="hardy-name">
          <span className="hardy-rule" aria-hidden="true" />
          {model.headline}
        </h3>
        <div className="house-tablist" role="tablist" aria-label={`${model.headline} details`}>
          {MODEL_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${model.id}-${item.id}-tab`}
              aria-selected={tab === item.id}
              aria-controls={`${model.id}-${item.id}-panel`}
              className={tab === item.id ? "selected" : undefined}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div
          className="house-tab-panel"
          role="tabpanel"
          id={`${model.id}-${tab}-panel`}
          aria-labelledby={`${model.id}-${tab}-tab`}
        >
          {tab === "intro" ? (
            <>
              <div className="hardy-intro">
                {model.intro.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {model.circles?.length ? (
                <ul className="hardy-circles">
                  {model.circles.map((circle) => (
                    <li key={circle}>{circle}</li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}
          {tab === "specs" ? (
            <dl className="hardy-spec">
              {model.specs.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {tab === "features" ? (
            <div className="hardy-features">
              {model.features.map((feature) => (
                <article key={feature.title}>
                  <h4>{feature.title}</h4>
                  <p>{feature.body}</p>
                </article>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <HardySlider frames={model.photos} label={model.headline} alt={model.headline} />
    </article>
  );
}

function HardyQuote({ brandSlug }: { brandSlug: string }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [model, setModel] = useState("");
  const [colour, setColour] = useState("");
  const [action, setAction] = useState("");
  const [barrelLength, setBarrelLength] = useState("");
  const [barrelCaliber, setBarrelCaliber] = useState("");
  const [barrelContour, setBarrelContour] = useState("");
  const [extraLength, setExtraLength] = useState("");
  const [extraCaliber, setExtraCaliber] = useState("");
  const [extraContour, setExtraContour] = useState("");
  const [accessory, setAccessory] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");
  const hybrid = model === "Hybrid";

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!signedIn || busy) return;
    setBusy(true);
    setError("");
    const lines = [
      `Model: ${model}`,
      `Colour: ${colour}`,
      `Action: ${action}`,
      hybrid ? "Additional bolt included for second caliber." : "",
      `Barrel: Length ${barrelLength}. Caliber ${barrelCaliber}. Contour ${barrelContour}.`,
      hybrid ? `Additional barrel: Length ${extraLength}. Caliber ${extraCaliber}. Contour ${extraContour}.` : "",
      `Accessories: ${accessory}.`,
      "Bipods included.",
      "Hard case included.",
    ].filter(Boolean);
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "hardy-house",
          brandSlug,
          lines: [{ name: model, qty: 1 }],
          message: lines.join("\n"),
          specFamily: "hardy",
          acceptTerms: true,
          website: "",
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
    <div className="hardy-quote">
      <h2>GET YOUR QUOTE</h2>
      {doneId ? (
        <p className="hardy-quote-status" role="status">
          Quote received ({doneId.slice(0, 8).toUpperCase()}).
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          <label className="field">
            Choose the rifle model
            <select value={model} required onChange={(event) => setModel(event.target.value)}>
              <option value="">Choose the rifle model</option>
              {hardyQuoteModels.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Choose the colour
            <select value={colour} required onChange={(event) => setColour(event.target.value)}>
              <option value="">Choose the colour</option>
              {hardyQuoteColours.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <fieldset className="field">
            <legend>Action</legend>
            <div className="hardy-quote-choice">
              {hardyQuoteActions.map((item) => (
                <label key={item}>
                  <input
                    type="radio"
                    name="hardy-action"
                    value={item}
                    required
                    checked={action === item}
                    onChange={() => setAction(item)}
                  />
                  {item}
                </label>
              ))}
            </div>
          </fieldset>
          {hybrid ? <p className="hardy-quote-note">Additional bolt included for second caliber.</p> : null}
          <fieldset className="field">
            <legend>Barrel</legend>
            <label className="field">
              Length
              <input value={barrelLength} required onChange={(event) => setBarrelLength(event.target.value)} />
            </label>
            <label className="field">
              Caliber
              <input value={barrelCaliber} required onChange={(event) => setBarrelCaliber(event.target.value)} />
            </label>
            <label className="field">
              Contour
              <input value={barrelContour} required onChange={(event) => setBarrelContour(event.target.value)} />
            </label>
          </fieldset>
          {hybrid ? (
            <fieldset className="field">
              <legend>Additional barrel</legend>
              <label className="field">
                Length
                <input value={extraLength} required onChange={(event) => setExtraLength(event.target.value)} />
              </label>
              <label className="field">
                Caliber
                <input value={extraCaliber} required onChange={(event) => setExtraCaliber(event.target.value)} />
              </label>
              <label className="field">
                Contour
                <input value={extraContour} required onChange={(event) => setExtraContour(event.target.value)} />
              </label>
            </fieldset>
          ) : null}
          <fieldset className="field">
            <legend>Accessories</legend>
            <div className="hardy-quote-choice">
              {hardyQuoteAccessories.map((item) => (
                <label key={item}>
                  <input
                    type="radio"
                    name="hardy-accessory"
                    value={item}
                    required
                    checked={accessory === item}
                    onChange={() => setAccessory(item)}
                  />
                  {item}
                </label>
              ))}
            </div>
          </fieldset>
          <p className="hardy-quote-note">Bipods included.</p>
          <p className="hardy-quote-note">Hard case included.</p>
          {signedIn ? null : (
            <p className="field-help">
              <Link href="/account">Sign in</Link> to submit.
            </p>
          )}
          {error ? (
            <p className="hardy-quote-status" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="button red" disabled={!signedIn || loading || busy}>
            {busy ? "Sending…" : "Submit"}
          </button>
        </form>
      )}
    </div>
  );
}

export function HardyHouse({ brand }: { brand: Brand }) {
  const [difference, setDifference] = useState<DifferenceId>("process");
  const panel = hardyDifference.find((item) => item.id === difference) ?? hardyDifference[0];

  return (
    <main id="main" className="brand-house house-hardy">
      <section className="hardy-hero" aria-label={hardyHero.headline}>
        <img
          className="hardy-hero-image"
          src={photoSrc(hardyHeroImage)}
          alt={hardyHero.headline}
          fetchPriority="high"
          {...hardyImageSize(hardyHeroImage)}
        />
        <div className="hardy-hero-shade" aria-hidden="true" />
        <div className="wrap hardy-hero-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {hardyHero.eyebrow}
          </p>
          <h1>{hardyHero.headline}</h1>
          <p>{hardyHero.body}</p>
          <a className="button red" href="#quote">
            Get a quote →
          </a>
        </div>
      </section>

      <p className="hardy-slogan">{hardySlogan}</p>

      <div className="hardy-column hardy-body">
        <section className="hardy-section" aria-label="THE HARDY DIFFERENCE">
          <h2>THE HARDY DIFFERENCE</h2>
          <div className="house-tablist" role="tablist" aria-label="THE HARDY DIFFERENCE">
            {hardyDifference.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`hardy-difference-${item.id}-tab`}
                aria-selected={difference === item.id}
                aria-controls={`hardy-difference-${item.id}-panel`}
                className={difference === item.id ? "selected" : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setDifference(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div
            className="hardy-difference"
            role="tabpanel"
            id={`hardy-difference-${panel.id}-panel`}
            aria-labelledby={`hardy-difference-${panel.id}-tab`}
          >
            <p>{panel.body}</p>
            <figure className="hardy-difference-photo">
              <div className="hardy-slider-frame">
                <img
                  src={photoSrc(hardyDifferencePhoto)}
                  alt="THE HARDY DIFFERENCE"
                  loading="lazy"
                  decoding="async"
                  {...hardyImageSize(hardyDifferencePhoto)}
                />
              </div>
            </figure>
          </div>
        </section>

        <section className="hardy-section" aria-label="THE HARDY RIFLE LINE UP">
          <h2>THE HARDY RIFLE LINE UP</h2>
          {hardyModels.map((model) => (
            <div key={model.id}>
              <HardyModelBlock model={model} />
              {model.id === "hybrid" ? (
                <figure className="hardy-banner">
                  <img
                    src={photoSrc(hardyHybridBanner)}
                    alt={model.headline}
                    loading="lazy"
                    decoding="async"
                    {...hardyImageSize(hardyHybridBanner)}
                  />
                </figure>
              ) : null}
            </div>
          ))}
        </section>

        <section id="quote" className="hardy-section hardy-quote-row" aria-label="GET YOUR QUOTE">
          <HardyQuote brandSlug={brand.slug} />
          <aside className="hardy-class" aria-label="Class Hardy.">
            <h2 className="hardy-name">
              <span className="hardy-rule" aria-hidden="true" />
              Class Hardy.
            </h2>
            <div className="hardy-films">
              {hardyFilms.map((film) => (
                <FilmPlayer key={film.url} item={film} />
              ))}
            </div>
          </aside>
        </section>
      </div>
      <BrandHouseClose href="/customise" label="Build your rifle" />
    </main>
  );
}
