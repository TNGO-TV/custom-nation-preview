import { useEffect, useState } from "react";
import { Link } from "@/components/site-chrome";
import {
  arcCoupHeading,
  arcCoupIntro,
  arcCoupPhotos,
  arcCoupSpecs,
  arcCta,
  arcGallery,
  arcHero,
  arcHeroLabel,
  arcHeroLede,
  arcHeroLine,
  arcLogo,
  arcMission,
  arcStoryHeading,
  arcTitleBandLine,
  arcXyloHeading,
  arcXyloIntro,
  arcXyloPhotos,
  arcXyloSpecs,
  type HousePhoto,
} from "@/lib/arc-house";
import type { Brand } from "@/lib/catalogue";

function ArcModelSlider({
  photos,
  label,
}: {
  photos: readonly HousePhoto[];
  label: string;
}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (photos.length < 2) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % photos.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [photos.length]);
  const frame = photos[index] ?? photos[0];
  if (!frame) return null;
  return (
    <div className="arc-model-slider" role="region" aria-label={label}>
      <div className="arc-model-slider-frame">
        <img src={frame.src} alt={frame.caption} width={640} height={480} />
      </div>
    </div>
  );
}

export function ArcHouse({ brand }: { brand: Brand }) {
  return (
    <main id="main" className="brand-house house-arc">
      <section className="brand-cinematic" aria-label={brand.name}>
        <img
          className="brand-cinematic-image"
          src={arcHero}
          alt={brand.heroAlt || brand.name}
          fetchPriority="high"
          width={1440}
          height={682}
        />
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {arcHeroLabel}
          </p>
          <h1>{arcHeroLine}</h1>
          <p className="arc-hero-lede">{arcHeroLede}</p>
          <Link className="button sage" href={arcCta.href}>
            {arcCta.label}
          </Link>
        </div>
      </section>

      <section className="arc-title-band" aria-label="American Rifle Company">
        <div className="wrap arc-title-band-inner">
          <div className="arc-title-band-copy">
            <h2>AMERICAN RIFLE COMPANY</h2>
            <p>{arcTitleBandLine}</p>
          </div>
          <div className="arc-logo-card">
            <img src={arcLogo} alt={brand.name} width={280} height={140} />
          </div>
        </div>
      </section>

      <section className="arc-story wrap" aria-label={arcStoryHeading}>
        <h2>{arcStoryHeading}</h2>
        <p>{arcMission}</p>
      </section>

      <section className="arc-model wrap" aria-labelledby="arc-xylo-heading">
        <div className="arc-model-copy">
          <h2 id="arc-xylo-heading">
            <span className="title-rule" aria-hidden="true" />
            {arcXyloHeading}
          </h2>
          {arcXyloIntro.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
          <ul className="arc-spec-list">
            {arcXyloSpecs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <ArcModelSlider photos={arcXyloPhotos} label="Xylo photos" />
      </section>

      <div className="arc-charcoal-strip wrap" aria-hidden="true" />

      <section className="arc-model arc-model-flip wrap" aria-labelledby="arc-coup-heading">
        <ArcModelSlider photos={arcCoupPhotos} label="Coup de Grâce photos" />
        <div className="arc-model-copy">
          <h2 id="arc-coup-heading">
            <span className="title-rule" aria-hidden="true" />
            {arcCoupHeading}
          </h2>
          {arcCoupIntro.map((paragraph) => (
            <p key={paragraph.slice(0, 24)}>{paragraph}</p>
          ))}
          <ul className="arc-spec-list">
            {arcCoupSpecs.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="arc-hotspot-slot wrap" aria-label="Hotspot" />

      <section className="arc-gallery wrap" aria-label="American Rifle Company models">
        <div className="arc-gallery-grid">
          {arcGallery.map((photo) => (
            <figure className="arc-gallery-tile" key={`${photo.caption}::${photo.src}`}>
              <div className="arc-gallery-photo">
                <img src={photo.src} alt="" width={419} height={390} />
              </div>
              <figcaption>{photo.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="arc-newsletter" aria-label="Contact">
        <div className="wrap arc-newsletter-inner">
          <a href="mailto:info@customnation.co.za">info@customnation.co.za</a>
          <a href="tel:+27686373249">+27 68 637 3249</a>
        </div>
      </section>
    </main>
  );
}
