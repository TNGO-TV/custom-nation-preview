import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { BrandHouseClose, FilmPlayer } from "@/components/brand-editorial";
import { HouseQuote } from "@/components/house-quote";
import { salesFor } from "@/lib/brand-sales";
import {
  grayboeHero,
  grayboeIntro,
  grayboeModels,
  type GrayboeColour,
} from "@/lib/grayboe-house";
import type { Brand } from "@/lib/catalogue";

function GrayboeColourSlider({
  photos,
  label,
}: {
  photos: readonly GrayboeColour[];
  label: string;
}) {
  const [index, setIndex] = useState(0);
  const count = photos.length;
  const frame = photos[index] ?? photos[0];
  if (!frame) return null;
  const step = (delta: number) =>
    setIndex((current) => (current + delta + count) % count);

  return (
    <div
      className="grayboe-colour-slider"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
    >
      <div className="grayboe-colour-slider-frame">
        <img src={frame.src} alt={frame.caption} />
        {count > 1 ? (
          <>
            <button
              type="button"
              className="grayboe-colour-slider-arrow is-prev"
              aria-label="Previous colour"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="grayboe-colour-slider-arrow is-next"
              aria-label="Next colour"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(1)}
            >
              <ChevronRight size={22} />
            </button>
          </>
        ) : null}
      </div>
      <p className="grayboe-colour-slider-caption">{frame.caption}</p>
      {count > 1 ? (
        <p className="grayboe-colour-slider-count">
          {index + 1} of {count}
        </p>
      ) : null}
    </div>
  );
}

function GrayboeModelBlock({
  model,
}: {
  model: (typeof grayboeModels)[number];
}) {
  return (
    <section
      className="grayboe-model"
      id={`grayboe-${model.id}`}
      aria-labelledby={`grayboe-${model.id}-title`}
    >
      <div className="grayboe-model-info">
        <div className="grayboe-model-intro">
          <p className="eyebrow">
            <span className="red-line" />
            Grayboe
          </p>
          <h2 id={`grayboe-${model.id}-title`}>| {model.name}</h2>
          {model.kicker ? <h3>{model.kicker}</h3> : null}
          <p>{model.intro}</p>
        </div>
        <div className="grayboe-model-features">
          <p className="eyebrow">
            <span className="red-line" />
            Features
          </p>
          <ul>
            {model.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grayboe-model-media">
        <div className="grayboe-model-video">
          <FilmPlayer
            item={{
              title: `${model.name} film`,
              url: model.video,
              description: `${model.name} film`,
            }}
          />
        </div>
        <div className="grayboe-model-colours">
          <p className="eyebrow">
            <span className="red-line" />
            Colours
          </p>
          <GrayboeColourSlider
            photos={model.colours}
            label={`${model.name} colours`}
          />
        </div>
      </div>
    </section>
  );
}

export function GrayboeHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brand.heroImage || grayboeHero;
  const cta = sales?.cta ?? {
    label: "Build on a Grayboe",
    href: "/customise?lock=grayboe",
  };

  return (
    <main id="main" className="brand-house house-grayboe fit-cover">
      <section className="brand-cinematic grayboe-hero">
        <img
          className="brand-cinematic-image"
          src={heroSrc}
          alt={brand.heroAlt || "Grayboe rifle stocks"}
          fetchPriority="high"
        />
        <img
          className="house-hero-wordmark is-light"
          src={brand.logo}
          alt=""
          aria-hidden="true"
        />
      </section>

      <p className="house-tagline-band">
        <span className="wrap">The People's Riflestock.</span>
      </p>

      <div className="wrap brand-house-body">
        <section className="grayboe-brand-story" aria-label="About Grayboe">
          <div className="house-logo-slot">
            <img
              className="grayboe-story-logo"
              src={brand.logo}
              alt="Grayboe logo"
            />
          </div>
          <div className="grayboe-story-copy house-opening">
            {grayboeIntro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className="grayboe-models" aria-label="Grayboe rifle stocks">
          {grayboeModels.map((model) => (
            <GrayboeModelBlock key={model.id} model={model} />
          ))}
        </section>
        <HouseQuote
          brandSlug={brand.slug}
          source="grayboe-house"
          specFamily="grayboe"
          models={grayboeModels.map((model) => model.name)}
          builderHref={cta.href}
          builderLabel="Build your rifle"
        />
      </div>
      <BrandHouseClose href={cta.href} label={cta.label} />
    </main>
  );
}
