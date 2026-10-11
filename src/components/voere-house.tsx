import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  BarHeading,
  HouseHero,
  HouseNewsletter,
  HouseOverview,
  HousePageIndex,
  HouseWell,
  PhotoCarousel,
  TileRow,
  useHashScroll,
} from "@/components/house-blocks";
import { HouseQuote } from "@/components/house-quote";
import type { Brand } from "@/lib/catalogue";
import {
  voereCornerstones,
  voereCornerstonesHeading,
  voereHeroBlock,
  voereHuntingBody,
  voereHuntingHeading,
  voereHuntingPhotos,
  voereModels,
  voereOverview,
  voereQuoteModels,
  type VoereModel,
  type VoereSpecColumn,
} from "@/lib/voere-house";

/**
 * VOERE — Figma "VOERE • Desktop — DRAFT (MDT template)" (310:1661), Jonathan 11 Oct 2026.
 * Every model band is white so white-backed product photos sit on white, never on cream.
 */

function RifleSlider({ model }: { model: VoereModel }) {
  const [index, setIndex] = useState(0);
  const count = model.slides.length;
  const current = model.slides[index] ?? model.slides[0];
  if (!current) return null;
  const go = (delta: number) => setIndex((i) => (i + delta + count) % count);
  return (
    <div className="vh-slider" role="region" aria-roledescription="carousel" aria-label={`${model.name} photos`}>
      <HouseWell img={current} className="vh-slider-photo" />
      <div className="vh-slider-controls">
        <p className="vh-slider-caption" aria-live="polite">
          {current.caption}
        </p>
        {count > 1 ? (
          <p className="vh-slider-count">
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span>
              {index + 1} / {count}
            </span>
            <button type="button" aria-label="Next photo" onClick={() => go(1)}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </p>
        ) : null}
      </div>
      {model.colours ? (
        <div className="vh-colours" role="group" aria-label={`${model.name} colours`}>
          {model.slides.map((slide, i) => (
            <button
              key={slide.src ?? i}
              type="button"
              className={i === index ? "is-active" : undefined}
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              <span className="vh-colour-photo">{slide.src ? <img src={encodeURI(slide.src)} alt="" loading="lazy" decoding="async" /> : null}</span>
              <span className="vh-colour-label">{slide.colour}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function SpecLine({ text }: { text: string }) {
  const colon = text.indexOf(":");
  if (colon > 0 && colon < 28) {
    return (
      <>
        <strong>{text.slice(0, colon + 1)}</strong>
        {text.slice(colon + 1)}
      </>
    );
  }
  return <>{text}</>;
}

function SpecColumn({ column }: { column: VoereSpecColumn }) {
  return (
    <div className="vh-spec-column">
      {column.label ? <p className="vh-spec-label">{column.label}</p> : <p className="vh-spec-label is-blank" aria-hidden="true" />}
      {column.subheading ? <p className="vh-spec-subheading">{column.subheading}</p> : null}
      <ul>
        {column.lines.map((line) => (
          <li key={line.text}>
            <SpecLine text={line.text} />
            {line.sub?.length ? (
              <ul>
                {line.sub.map((sub) => (
                  <li key={sub}>{sub}</li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

function ModelBand({ model }: { model: VoereModel }) {
  return (
    <section id={model.id} className="vh-model" aria-label={model.name}>
      <div className="vh-model-row">
        <div className="vh-model-copy">
          <BarHeading>{model.name}</BarHeading>
          <p className="vh-model-title">{model.title}</p>
          <p className="vh-model-body">{model.body}</p>
        </div>
        <RifleSlider model={model} />
      </div>
      {model.specs?.length ? (
        <div className="vh-specs">
          {model.specs.map((column, i) => (
            <SpecColumn key={column.label || i} column={column} />
          ))}
        </div>
      ) : null}
      <TileRow tiles={model.tiles} cols={model.cols} ratio="1 / 1" className="vh-tiles" />
    </section>
  );
}

function RedStrip({ id, children }: { id: string; children: string }) {
  return (
    <section className="vh-strip" aria-labelledby={id}>
      <h2 id={id}>{children}</h2>
    </section>
  );
}

export function VoereHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  return (
    <main id="main" className="hb-page hb-voere">
      <HouseHero {...voereHeroBlock} />
      <HousePageIndex slug={brand.slug || "voere"} current={voereHeroBlock.title} />
      <HouseOverview {...voereOverview} />

      <section className="vh-cornerstones" aria-labelledby="vh-cornerstones-heading">
        <h2 id="vh-cornerstones-heading">{voereCornerstonesHeading}</h2>
        <div className="vh-cornerstone-grid">
          {voereCornerstones.map((item) => (
            <div key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <RedStrip id="vh-precision-heading">Precision rifles</RedStrip>
      {voereModels.map((model) => (
        <ModelBand key={model.id} model={model} />
      ))}

      <RedStrip id="vh-hunting-heading">{voereHuntingHeading}</RedStrip>
      <section className="vh-hunting" aria-label={voereHuntingHeading}>
        <div className="vh-hunting-copy">
          {voereHuntingBody.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>
        <PhotoCarousel slides={voereHuntingPhotos} label="VOERE hunting rifles" />
      </section>

      <div className="hb-quote-wrap">
        <HouseQuote
          brandSlug={brand.slug}
          source="voere-house"
          specFamily="voere"
          models={[...voereQuoteModels]}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
      </div>
      <HouseNewsletter />
    </main>
  );
}
