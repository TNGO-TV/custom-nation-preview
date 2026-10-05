import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { HotspotBannerView } from "@/components/hotspot-banner";
import {
  ARC_HOTSPOT_SLUG_PREFIX,
  arcBoltFaceImage,
  arcCoupHeading,
  arcCoupIntro,
  arcCoupPhotos,
  arcCoupTabs,
  arcHeroLine,
  arcHotspotReviewArtwork,
  arcLifestylePhotos,
  arcLogo,
  arcMission,
  arcXyloHeading,
  arcXyloIntro,
  arcXyloShowcaseRow,
  arcXyloTabs,
  type HousePhoto,
} from "@/lib/arc-house";
import {
  HOTSPOT_BANNER_HEIGHT,
  HOTSPOT_BANNER_WIDTH,
  asPublishedHotspotBanners,
} from "@/lib/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";
import type { Brand } from "@/lib/catalogue";

type XyloTab = (typeof arcXyloTabs)[number]["id"];
type CoupTab = (typeof arcCoupTabs)[number]["id"];

/**
 * ARC hero = the 1600×500 hotspot shell at the top of the page (no "Hero banner" chrome label).
 * Published arc/arc-* banners win (pins stay live); else the static review JPEG fills the canvas.
 * The live-and-let-live line sits directly under the banner (white canvas — no black band).
 */
function ArcHeroHotspot({ alt }: { alt: string }) {
  const { hotspotBanners } = usePublishedContent();
  const banners = asPublishedHotspotBanners(hotspotBanners ?? []).filter(
    (banner) =>
      banner.slug === ARC_HOTSPOT_SLUG_PREFIX || banner.slug.startsWith(`${ARC_HOTSPOT_SLUG_PREFIX}-`),
  );
  return (
    <section className="arc-hero arc-hotspot-shell" aria-label="American Rifle Company hero">
      {banners.length ? (
        banners.map((banner) => <HotspotBannerView key={banner.slug} banner={banner} />)
      ) : (
        <div className="hotspot-banner">
          <div
            className="hotspot-canvas"
            style={{ aspectRatio: `${HOTSPOT_BANNER_WIDTH} / ${HOTSPOT_BANNER_HEIGHT}` }}
          >
            <img
              src={arcHotspotReviewArtwork}
              alt={alt}
              width={HOTSPOT_BANNER_WIDTH}
              height={HOTSPOT_BANNER_HEIGHT}
              fetchPriority="high"
            />
          </div>
        </div>
      )}
      <div className="arc-hero-line">
        <div className="wrap">
          <p>{arcHeroLine}</p>
        </div>
      </div>
    </section>
  );
}

/** Large featured product slider for Coupe — one full-column image at a time. ARC-only. */
function ArcPhotoSlider({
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
    <div className="arc-photo-slider" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="arc-photo-slider-frame">
        <img src={frame.src} alt={frame.caption} loading="lazy" decoding="async" />
        {count > 1 ? (
          <>
            <button
              type="button"
              className="arc-photo-slider-arrow is-prev"
              aria-label="Previous photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="arc-photo-slider-arrow is-next"
              aria-label="Next photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(1)}
            >
              <ChevronRight size={22} />
            </button>
          </>
        ) : null}
      </div>
      {frame.caption ? <p className="arc-photo-slider-caption">{frame.caption}</p> : null}
      {count > 1 ? (
        <p className="arc-photo-slider-count">
          {index + 1} of {count}
        </p>
      ) : null}
    </div>
  );
}

export function ArcHouse({ brand }: { brand: Brand }) {
  const [xyloTab, setXyloTab] = useState<XyloTab>("general-info");
  const [coupTab, setCoupTab] = useState<CoupTab>("bolt-face");
  const activeXylo = arcXyloTabs.find((tab) => tab.id === xyloTab) ?? arcXyloTabs[0];
  const activeCoup = arcCoupTabs.find((tab) => tab.id === coupTab) ?? arcCoupTabs[0];

  return (
    <main id="main" className="brand-house house-arc fit-cover">
      {/* 1. Hero — hotspot banner shell at top + live-and-let-live line */}
      <ArcHeroHotspot alt={brand.heroAlt || brand.name} />

      <div className="wrap brand-house-body arc-body">
        {/* 2. 40px below: logo + mission */}
        <div className="arc-logo-slot">
          {arcLogo ? (
            <img
              src={arcLogo}
              alt={brand.name}
              width={brand.logoWidth || 200}
              height={brand.logoHeight || 100}
            />
          ) : null}
        </div>
        <section className="arc-mission" aria-label="American Rifle Company mission">
          <p>{arcMission}</p>
        </section>

        {/* 3. XYLO Chassis — red-line, intro+tabs same row, three equal showcase images */}
        <section className="arc-product arc-xylo" aria-labelledby="arc-xylo-heading">
          <p className="eyebrow">
            <span className="red-line" />
          </p>
          <h2 id="arc-xylo-heading">{arcXyloHeading}</h2>
          <div className="arc-xylo-top">
            <div className="arc-xylo-intro">
              {arcXyloIntro.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="arc-split-tabs house-tabs">
              <div className="house-tablist" role="tablist" aria-label="XYLO specifications">
                {arcXyloTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`arc-xylo-tab-${tab.id}`}
                    aria-selected={xyloTab === tab.id}
                    aria-controls={`arc-xylo-panel-${tab.id}`}
                    className={xyloTab === tab.id ? "selected" : undefined}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setXyloTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div
                className="house-tab-panel"
                role="tabpanel"
                id={`arc-xylo-panel-${activeXylo.id}`}
                aria-labelledby={`arc-xylo-tab-${activeXylo.id}`}
              >
                <ul className="arc-spec-list">
                  {activeXylo.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
          <div className="arc-xylo-showcase" role="list" aria-label="XYLO Chassis photos">
            {arcXyloShowcaseRow.map((photo) => (
              <figure className="arc-xylo-showcase-tile" role="listitem" key={`${photo.caption}::${photo.src}`}>
                <div className="arc-xylo-showcase-frame">
                  <img src={photo.src} alt={photo.caption} loading="lazy" decoding="async" />
                </div>
                {photo.caption ? <figcaption>{photo.caption}</figcaption> : null}
              </figure>
            ))}
          </div>
        </section>

        {/* 4. Coupe De Grâce — red-line, tabs + large featured slider */}
        <section className="arc-product arc-coup" aria-labelledby="arc-coup-heading">
          <p className="eyebrow">
            <span className="red-line" />
          </p>
          <h2 id="arc-coup-heading">{arcCoupHeading}</h2>
          {arcCoupIntro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <div className="arc-split arc-split-coup">
            <div className="arc-split-tabs arc-coup-tabs house-tabs">
              <div className="house-tablist" role="tablist" aria-label="Coup De Grâce specifications">
                {arcCoupTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`arc-coup-tab-${tab.id}`}
                    aria-selected={coupTab === tab.id}
                    aria-controls={`arc-coup-panel-${tab.id}`}
                    className={coupTab === tab.id ? "selected" : undefined}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => setCoupTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div
                className="house-tab-panel"
                role="tabpanel"
                id={`arc-coup-panel-${activeCoup.id}`}
                aria-labelledby={`arc-coup-tab-${activeCoup.id}`}
              >
                {activeCoup.kind === "image" ? (
                  <figure className="arc-bolt-face">
                    <img src={arcBoltFaceImage.src} alt={arcBoltFaceImage.alt} loading="lazy" decoding="async" />
                  </figure>
                ) : (
                  <ul className="arc-spec-list">
                    {activeCoup.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="arc-split-media">
              <ArcPhotoSlider photos={arcCoupPhotos} label="Coup De Grâce photos" />
            </div>
          </div>
        </section>

        {/* 5. Lifestyle image scroller (one image now; array accepts more later) */}
        <section className="arc-lifestyle" aria-label="American Rifle Company lifestyle">
          <HousePhotoScroller photos={arcLifestylePhotos} label="American Rifle Company lifestyle" />
        </section>
      </div>
    </main>
  );
}
