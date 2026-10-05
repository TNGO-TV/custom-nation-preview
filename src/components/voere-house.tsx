import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HouseQuote } from "@/components/house-quote";
import {
  voereBody,
  voereCornerstones,
  voereCornerstonesHeading,
  voereHero,
  voereHeroLine,
  voereHuntingBody,
  voereHuntingHeading,
  voereHuntingPhotos,
  voereLogo,
  voereM2Body,
  voereM2Heading,
  voereM2Photos,
  voereM2Title,
  voerePrecisionHeading,
  voereQuoteModels,
  voereTagline,
  voereX3Body,
  voereX3Heading,
  voereX3Photos,
  voereX3Tiles,
  voereX3Title,
  voereX5Body,
  voereX5Heading,
  voereX5Photos,
  voereX5Tiles,
  voereX5Title,
  type HousePhoto,
} from "@/lib/voere-house";
import type { Brand } from "@/lib/catalogue";

/** Large featured product slider — ARC Coupe pattern. */
function VoerePhotoSlider({
  photos,
  label,
}: {
  photos: readonly HousePhoto[];
  label: string;
}) {
  const [index, setIndex] = useState(0);
  const count = photos.length;
  const frame = photos[index] ?? photos[0];
  if (!frame) return null;
  const step = (delta: number) => setIndex((current) => (current + delta + count) % count);

  return (
    <div className="voere-photo-slider" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="voere-photo-slider-frame">
        <img src={frame.src} alt={frame.caption} loading="lazy" decoding="async" />
        {count > 1 ? (
          <>
            <button
              type="button"
              className="voere-photo-slider-arrow is-prev"
              aria-label="Previous photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="voere-photo-slider-arrow is-next"
              aria-label="Next photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(1)}
            >
              <ChevronRight size={22} />
            </button>
          </>
        ) : null}
      </div>
      {frame.caption ? <p className="voere-photo-slider-caption">{frame.caption}</p> : null}
      {count > 1 ? (
        <p className="voere-photo-slider-count">
          {index + 1} of {count}
        </p>
      ) : null}
    </div>
  );
}

function VoereTileRow({ photos, label }: { photos: readonly HousePhoto[]; label: string }) {
  if (!photos.length) return null;
  return (
    <div className="voere-tile-row" role="list" aria-label={label}>
      {photos.map((photo) => (
        <figure className="voere-tile" role="listitem" key={`${photo.caption}::${photo.src}`}>
          <div className="voere-tile-frame">
            <img src={photo.src} alt={photo.caption} loading="lazy" decoding="async" />
          </div>
          {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
        </figure>
      ))}
    </div>
  );
}

/**
 * VOERE house — Zenas brief 2026-10-05.
 * ARC header standard: photo hero, white tagline band, centred logo, | section heads.
 * White page only — no black/cream full-bleed UI bands.
 * Victor 3 / Alpha 3 assets stored under public/images/voere/{victor-3,alpha-3}/; no sections until copy.
 */
export function VoereHouse({ brand }: { brand: Brand }) {
  return (
    <main id="main" className="brand-house house-voere fit-cover">
      <section className="brand-cinematic voere-hero" aria-label="VOERE hero">
        <img
          className="brand-cinematic-image"
          src={voereHero}
          alt={brand.heroAlt || brand.name}
          fetchPriority="high"
        />
      </section>

      <p className="house-tagline-band">
        <span className="wrap">{voereHeroLine}</span>
      </p>

      <div className="wrap brand-house-body voere-body">
        <div className="voere-logo-slot house-logo-slot">
          <img
            src={voereLogo}
            alt={brand.name}
            width={brand.logoWidth || 200}
            height={brand.logoHeight || 100}
          />
        </div>

        <p className="voere-tagline">{voereTagline}</p>

        <section className="voere-opening house-opening" aria-label="About VOERE">
          {voereBody.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        <section className="voere-cornerstones" aria-labelledby="voere-cornerstones-heading">
          <p id="voere-cornerstones-heading">{voereCornerstonesHeading}</p>
          <ul className="voere-cornerstones-list">
            {voereCornerstones.map((item) => (
              <li key={item.title}>
                <strong>{item.title}:</strong>
                {item.body}
              </li>
            ))}
          </ul>
        </section>

        <section className="voere-precision" aria-labelledby="voere-precision-heading">
          <p className="eyebrow">
            <span className="red-line" />
          </p>
          <h2 id="voere-precision-heading">{voerePrecisionHeading}</h2>
        </section>

        <section className="voere-product voere-m2" aria-labelledby="voere-m2-heading">
          <p className="eyebrow">
            <span className="red-line" />
          </p>
          <h2 id="voere-m2-heading">{voereM2Heading}</h2>
          <div className="voere-split">
            <div className="voere-product-copy">
              <p className="voere-product-title">{voereM2Title}</p>
              {voereM2Body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="voere-split-media">
              <VoerePhotoSlider photos={voereM2Photos} label="VOERE M2 photos" />
            </div>
          </div>
        </section>

        <section className="voere-product voere-x3" aria-labelledby="voere-x3-heading">
          <p className="eyebrow">
            <span className="red-line" />
          </p>
          <h2 id="voere-x3-heading">{voereX3Heading}</h2>
          <div className="voere-split">
            <div className="voere-product-copy">
              <p className="voere-product-title">{voereX3Title}</p>
              {voereX3Body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="voere-split-media">
              <VoerePhotoSlider photos={voereX3Photos} label="VOERE X3 photos" />
            </div>
          </div>
          <VoereTileRow photos={voereX3Tiles} label="VOERE X3 detail tiles" />
        </section>

        <section className="voere-product voere-x5" aria-labelledby="voere-x5-heading">
          <p className="eyebrow">
            <span className="red-line" />
          </p>
          <h2 id="voere-x5-heading">{voereX5Heading}</h2>
          <div className="voere-split">
            <div className="voere-product-copy">
              <p className="voere-product-title">{voereX5Title}</p>
              {voereX5Body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="voere-split-media">
              <VoerePhotoSlider photos={voereX5Photos} label="VOERE X5 photos" />
            </div>
          </div>
          <VoereTileRow photos={voereX5Tiles} label="VOERE X5 detail tiles" />
        </section>

        <section className="voere-hunting" aria-labelledby="voere-hunting-heading">
          <p className="eyebrow">
            <span className="red-line" />
          </p>
          <h2 id="voere-hunting-heading">{voereHuntingHeading}</h2>
          <div className="voere-split">
            <div className="voere-hunting-copy">
              {voereHuntingBody.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="voere-split-media">
              <VoerePhotoSlider photos={voereHuntingPhotos} label="VOERE hunting rifles" />
            </div>
          </div>
        </section>

        <HouseQuote
          brandSlug={brand.slug}
          source="voere-house"
          specFamily="voere"
          models={[...voereQuoteModels]}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
      </div>
    </main>
  );
}
