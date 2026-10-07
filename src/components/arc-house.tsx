import { useEffect, useState } from "react";
import { Link } from "@/components/site-chrome";
import {
  arcCoupHeading,
  arcCoupIntro,
  arcCoupPhotos,
  arcCoupSpecs,
  arcCta,
  arcGallery,
  arcGalleryEyebrow,
  arcGalleryHeading,
  arcHero,
  arcHeroLabel,
  arcHeroLede,
  arcHeroLine,
  arcJourneyCta,
  arcJourneyLine,
  arcJourneyTitle,
  arcLogo,
  arcMission,
  arcNewsletterEyebrow,
  arcNewsletterHeading,
  arcNewsletterLine,
  arcStoryHeading,
  arcStoryLabel,
  arcStoryOrigin,
  arcTitleBandEyebrow,
  arcTitleBandLine,
  arcXyloHeading,
  arcXyloIntro,
  arcXyloPhotos,
  arcXyloSpecGroups,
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
            <p className="arc-kicker">{arcTitleBandEyebrow}</p>
            <h2>
              <span>American Rifle</span>
              <span>Company.</span>
            </h2>
            <p>{arcTitleBandLine}</p>
          </div>
          <div className="arc-logo-card">
            <img src={arcLogo} alt={brand.name} width={280} height={140} />
          </div>
        </div>
      </section>

      <section className="arc-story wrap" aria-label={arcStoryHeading}>
        <div className="arc-story-copy">
          <p className="arc-kicker">{arcStoryLabel}</p>
          <h2>{arcStoryHeading}</h2>
        </div>
        <div className="arc-story-body">
          <p>{arcMission}</p>
          <p className="arc-story-origin">{arcStoryOrigin}</p>
        </div>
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
          {arcXyloSpecGroups.map((group) => (
            <div className="arc-spec-group" key={group.label}>
              <h3>{group.label}</h3>
              <ul className="arc-spec-list">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <ArcModelSlider photos={arcXyloPhotos} label="Xylo photos" />
      </section>

      <section className="arc-journey wrap" aria-label={arcJourneyTitle}>
        <div className="arc-journey-card">
          <div>
            <h2>{arcJourneyTitle}</h2>
            <p>{arcJourneyLine}</p>
          </div>
          <Link className="button sage" href={arcJourneyCta.href}>
            {arcJourneyCta.label}
          </Link>
        </div>
      </section>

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

      <section className="arc-gallery wrap" aria-label={arcGalleryHeading}>
        <p className="arc-kicker">{arcGalleryEyebrow}</p>
        <h2>{arcGalleryHeading}</h2>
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

      <section className="arc-newsletter" aria-label={arcNewsletterHeading}>
        <div className="wrap arc-newsletter-inner">
          <div className="arc-newsletter-copy">
            <p className="arc-kicker">{arcNewsletterEyebrow}</p>
            <h2>{arcNewsletterHeading}</h2>
            <p>{arcNewsletterLine}</p>
          </div>
          <div className="arc-newsletter-contact">
            <p className="arc-kicker">Write to us</p>
            <a href="mailto:info@customnation.co.za">info@customnation.co.za</a>
            <p className="arc-kicker">Call us</p>
            <a href="tel:+27686373249">+27 68 637 3249</a>
          </div>
        </div>
      </section>
    </main>
  );
}
