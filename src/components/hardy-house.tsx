import {
  useState,
  type FormEvent } from "react";
import { FilmPlayer } from "@/components/brand-editorial";
import { QuoteGateLink, useClientSession } from "@/components/client-auth";
import {
  BarHeading,
  GearBand,
  HouseHero,
  HouseNewsletter,
  HousePageIndex,
  ResponsiveImg,
  SpecTabs,
  useHashScroll,
} from "@/components/house-blocks";
import {
  hardyDifference,
  hardyDifferencePhoto,
  hardyFilms,
  hardyHero,
  hardyHeroImage,
  hardyCamoFinishes,
  hardyHybridBanner,
  hardyImageSize,
  hardyModels,
  hardyOverviewHeading,
  hardyQuoteAccessories,
  hardyQuoteActions,
  hardyQuoteColours,
  hardyQuoteModels,
  hardySlogan,
  hardyYouTube,
  type HardyModel,
} from "@/lib/hardy-house";
import type { Brand } from "@/lib/catalogue";

/** Hardy Rifle — Figma "Hardy Rifle • Desktop — DRAFT (MDT template)" (311:306), 11 Oct 2026. */

function ModelBand({ model, tone, mediaLeft = false }: { model: HardyModel; tone: "white" | "light"; mediaLeft?: boolean }) {
  const photos = model.photos.filter((frame) => frame.src);
  const banner = photos[0];
  const tiles = photos.slice(1, 5);
  return (
    <section id={model.id} className={`hh-model is-${tone}${mediaLeft ? " is-media-left" : ""}`} aria-label={model.headline}>
      <div className="hh-model-copy">
        <img className="hh-model-logo" src={encodeURI(model.logo)} alt="" aria-hidden="true" loading="lazy" decoding="async" {...hardyImageSize(model.logo)} />
        <BarHeading>{model.headline}</BarHeading>
        {model.chips?.length ? (
          <ul className="hh-chips">
            {model.chips.map((chip) => (
              <li key={chip}>{chip}</li>
            ))}
          </ul>
        ) : null}
        <div className="hb-copy">
          {model.intro.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
        </div>
        {model.film ? (
          <a className="hb-button is-red hh-film-button" href={model.film.url} target="_blank" rel="noopener noreferrer">
            {model.film.label}
          </a>
        ) : null}
      </div>
      <div className="hh-model-media">
        {banner?.src ? (
          <div className="hh-lifestyle">
            <ResponsiveImg className="hh-lifestyle-banner" src={banner.src} alt={model.headline} width={624} height={400} sizes="(max-width: 900px) 100vw, 624px" />
            {tiles.length ? (
              <div className="hh-lifestyle-tiles">
                {tiles.map((frame) => (
                  <ResponsiveImg key={frame.src} src={frame.src!} alt="" width={304} height={228} sizes="(max-width: 900px) 45vw, 304px" />
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="hh-model-facts">
        <div className="hh-specs">
          <p className="hh-label">SPECIFICATIONS</p>
          <dl>
            {model.specs.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="hh-features">
          <p className="hh-label">FEATURES</p>
          {model.features.map((feature) => (
            <article key={feature.title}>
              <h4>{feature.title}</h4>
              <p>{feature.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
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
              <QuoteGateLink user={user} />
            </p>
          )}
          {error ? (
            <p className="hardy-quote-status" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="button red" disabled={!signedIn || loading || busy}>
            {busy ? "Sending…" : "SUBMIT NOW"}
          </button>
        </form>
      )}
    </div>
  );
}

export function HardyHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  return (
    <main id="main" className="hb-page hb-hardy">
      <HouseHero
        country="NEW ZEALAND"
        title={hardyHero.headline}
        tagline=""
        cta={{ label: "Build with Hardy", href: "/customise?lock=hardy" }}
        image={{ src: hardyHeroImage, alt: hardyHero.headline }}
      />
      <HousePageIndex slug={brand.slug || "hardy"} current={hardyHero.headline} />

      <section className="hb-overview hh-overview" aria-labelledby="hh-heading">
        <div className="hb-overview-head">
          <img className="hb-overview-logo hh-logo" src="/images/brands/hardy.png" alt="Hardy Rifles" width={220} height={80} />
          <p className="hh-eyebrow">{hardyOverviewHeading.eyebrow}</p>
          <h2 id="hh-heading">{hardyOverviewHeading.heading}</h2>
        </div>
        <div className="hb-overview-copy">
          <p>{hardyHero.body}</p>
        </div>
      </section>

      <p className="hh-slogan">“{hardySlogan}”</p>

      <GearBand
        id="difference"
        tone="dark"
        label="The Hardy difference"
        copy={
          <>
            <h2 className="hh-band-heading">THE HARDY DIFFERENCE</h2>
            <SpecTabs label="The Hardy difference" tabs={hardyDifference.map((item) => ({ label: item.label, body: item.body }))} />
          </>
        }
        media={
          <img
            className="hh-difference-photo"
            src={encodeURI(hardyDifferencePhoto)}
            alt="Hardy rifle in the forest"
            loading="lazy"
            decoding="async"
            {...hardyImageSize(hardyDifferencePhoto)}
          />
        }
      />

      <section className="hh-lineup-head" aria-label="The Hardy rifle line up">
        <h2 className="hh-band-heading is-ink">THE HARDY RIFLE LINE UP</h2>
      </section>
      {hardyModels.map((model, index) => (
        <div key={model.id}>
          <ModelBand model={model} tone={index % 2 === 0 ? "white" : "light"} mediaLeft={index % 2 === 1} />
          {model.id === "hybrid" ? (
            <figure className="hh-banner">
              <ResponsiveImg src={hardyHybridBanner} alt="Hardy Hybrid" sizes="(max-width: 900px) 100vw, 656px" {...hardyImageSize(hardyHybridBanner)} />
            </figure>
          ) : null}
        </div>
      ))}

      <section className="hh-class" aria-labelledby="hh-class-heading">
        <h2 id="hh-class-heading" className="hh-band-heading">CLASS HARDY</h2>
        <div className="hh-films hardy-films">
          {hardyFilms.map((film) => (
            <FilmPlayer key={film.url} item={film} />
          ))}
        </div>
        <p className="hh-class-more">
          <a href={hardyYouTube.url} target="_blank" rel="noopener noreferrer">
            {hardyYouTube.label} ↗
          </a>
        </p>
      </section>

      <section className="hh-camo" aria-labelledby="hh-camo-heading">
        <h2 id="hh-camo-heading" className="sr-only">Camo finishes</h2>
        <img
          src={hardyCamoFinishes}
          alt="Hardy camo: high-tech ceramic based paints in Carbon, Hybrid, Forest, Tundra and Dusky"
          loading="lazy"
          decoding="async"
          {...hardyImageSize(hardyCamoFinishes)}
        />
        <a className="hb-button is-red" href="#quote">
          Choose your finish
        </a>
      </section>

      <section id="quote" className="hh-quote-wrap" aria-label="Get your quote">
        <HardyQuote brandSlug={brand.slug} />
      </section>
      <HouseNewsletter />
    </main>
  );
}
