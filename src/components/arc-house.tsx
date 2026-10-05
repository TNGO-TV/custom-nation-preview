import { useState } from "react";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { HotspotBannerView } from "@/components/hotspot-banner";
import {
  ARC_HOTSPOT_SLUG_PREFIX,
  arcBoltFaceImage,
  arcCoupHeading,
  arcCoupIntro,
  arcCoupPhotos,
  arcCoupTabs,
  arcHero,
  arcHeroLine,
  arcHotspotReviewArtwork,
  arcLifestylePhotos,
  arcLogo,
  arcMission,
  arcXyloHeading,
  arcXyloIntro,
  arcXyloPhotos,
  arcXyloTabs,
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

/** One 1600×500 slot. Published arc/arc-* banners win; else the static review JPEG fills the canvas (no pins). */
function ArcHotspotShell() {
  const { hotspotBanners } = usePublishedContent();
  const banners = asPublishedHotspotBanners(hotspotBanners ?? []).filter(
    (banner) =>
      banner.slug === ARC_HOTSPOT_SLUG_PREFIX || banner.slug.startsWith(`${ARC_HOTSPOT_SLUG_PREFIX}-`),
  );
  return (
    <section className="arc-hotspot-shell" aria-label="American Rifle Company featured">
      {banners.length ? (
        banners.map((banner) => <HotspotBannerView key={banner.slug} banner={banner} />)
      ) : (
        <div className="hotspot-banner">
          <div className="hotspot-banner-bar">
            <p>Hero banner</p>
          </div>
          <div
            className="hotspot-canvas"
            style={{ aspectRatio: `${HOTSPOT_BANNER_WIDTH} / ${HOTSPOT_BANNER_HEIGHT}` }}
          >
            <img
              src={arcHotspotReviewArtwork}
              alt=""
              width={HOTSPOT_BANNER_WIDTH}
              height={HOTSPOT_BANNER_HEIGHT}
            />
          </div>
        </div>
      )}
    </section>
  );
}

export function ArcHouse({ brand }: { brand: Brand }) {
  const [xyloTab, setXyloTab] = useState<XyloTab>("general-info");
  const [coupTab, setCoupTab] = useState<CoupTab>("bolt-face");
  const activeXylo = arcXyloTabs.find((tab) => tab.id === xyloTab) ?? arcXyloTabs[0];
  const activeCoup = arcCoupTabs.find((tab) => tab.id === coupTab) ?? arcCoupTabs[0];

  return (
    <main id="main" className="brand-house house-arc fit-cover">
      {/* 1. Hero — image + overlay line */}
      <section className="brand-cinematic arc-hero" aria-label="American Rifle Company hero">
        <img
          className="brand-cinematic-image"
          src={arcHero}
          alt={brand.heroAlt || brand.name}
          fetchPriority="high"
        />
        <div className="wrap brand-cinematic-copy arc-hero-line">
          <p>{arcHeroLine}</p>
        </div>
      </section>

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

        {/* 3. | XYLO Chassis — intro, then slider left / tabs right */}
        <section className="arc-product" aria-labelledby="arc-xylo-heading">
          <h2 id="arc-xylo-heading">{arcXyloHeading}</h2>
          {arcXyloIntro.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          <div className="arc-split arc-split-xylo">
            <div className="arc-split-media">
              <HousePhotoScroller photos={arcXyloPhotos} label="XYLO Chassis photos" />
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
        </section>

        {/* 4. | Coupe De Grâce — intro, then tabs left (half width) / slider right */}
        <section className="arc-product" aria-labelledby="arc-coup-heading">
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
              <HousePhotoScroller photos={arcCoupPhotos} label="Coup De Grâce photos" />
            </div>
          </div>
        </section>

        {/* 5. Hero hotspot banner — static review JPEG until published arc/arc-* banner exists */}
        <ArcHotspotShell />

        {/* 6. Lifestyle image scroller (one image now; array accepts more later) */}
        <section className="arc-lifestyle" aria-label="American Rifle Company lifestyle">
          <HousePhotoScroller photos={arcLifestylePhotos} label="American Rifle Company lifestyle" />
        </section>
      </div>
    </main>
  );
}
