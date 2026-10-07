import { useState } from "react";
import { HouseQuote } from "@/components/house-quote";
import { Link } from "@/components/site-chrome";
import type { Brand } from "@/lib/catalogue";

const HERO = "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg";

function shot(folder: "endura" | "s40i", file: string, caption: string): Frame {
  return { src: `/images/brands/falcon/${folder}/${file}`, caption };
}

type Frame = { src?: string; caption: string; missing?: string };
type Fact = { label: string; value: string };
type FalconTab = "intro" | "specs" | "dimensions" | "reticles";

type FalconScope = {
  id: string;
  name: string;
  href: string;
  intro: string;
  marks?: string[];
  specs: Fact[];
  dimensions: Fact[];
  photos: Frame[];
  reticles: Frame[];
  reticleNote?: string;
};

const TABS: { id: FalconTab; label: string }[] = [
  { id: "intro", label: "Intro" },
  { id: "specs", label: "Specifications" },
  { id: "dimensions", label: "Dimensions" },
  { id: "reticles", label: "Reticles" },
];

const SCOPES: FalconScope[] = [
  {
    id: "x40i-ultra",
    name: "X40i Ultra ELR 5-40x56i FFP ED MRAD",
    href: "https://www.falconoptics.com/x40i-ultra-elr-5-40x56i-ffp-ed-riflescope-mrad",
    intro:
      "Long Range / Extreme Long Range / Benchrest / PRS. Top tier optical system with Dense Fluo-Crown ED Glass, developed in the United Kingdom and hand-built in Japan.",
    marks: ["Japanese ED glass", "No time limit warranty", "40mm tube, 40x, 40+ MRAD", "42 MRAD zero stop"],
    specs: [
      { label: "Magnification", value: "5-40x" },
      { label: "Field of view at 100m", value: "7.2m–0.9m" },
      { label: "Eye relief", value: "95mm" },
      { label: "Parallax", value: "from 10m" },
      { label: "Elevation", value: "+42.0 MRAD" },
      { label: "Windage", value: "+20.0 MRAD" },
      { label: "Click", value: "0.1 MRAD" },
      { label: "Turn", value: "10.0 MRAD" },
    ],
    dimensions: [
      { label: "Length", value: "425mm" },
      { label: "Weight", value: "1140g" },
      { label: "Tube", value: "40mm" },
      { label: "Construction", value: "1 piece tube/saddle/objective" },
      { label: "Objective", value: "56mm" },
      { label: "Outer objective", value: "66mm" },
      { label: "Outer ocular", value: "46.5mm" },
    ],
    photos: [
      { src: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg", caption: "Front" },
      { src: "/images/brands/falcon/x40i/X40iA-Right-scaled.jpg", caption: "Right" },
      { src: "/images/brands/falcon/x40i/X40iA-Stock-w-Covers-scaled.jpg", caption: "With covers" },
      { src: "/images/brands/falcon/x40i/X40iA-Stock-Rear-scaled.jpg", caption: "Rear" },
      { src: "/images/brands/falcon/x40i/X40iA-Stock-Rear-w-Rings-and-Covers-scaled.jpg", caption: "Rear with covers" },
    ],
    reticles: [
      { src: "/images/brands/falcon/x40i/MP2-Full-Illumination-Heavy-10x-scaled.jpg", caption: "10×" },
      { src: "/images/brands/falcon/x40i/MP2-Full-Illumination-Heavy-30x-scaled.jpg", caption: "30×" },
    ],
  },
  {
    id: "endura-s10i",
    name: "Endura S10i+ 1-10×24 MRAD with side focus",
    href: "https://www.falconoptics.com/endura-s10i-plus-1-10x24i-sfp-riflescope-mrad",
    intro: "Competition crossover with side focus. 3-Gun, HFT, Gallery Rifle. No charge, no time limit warranty.",
    specs: [
      { label: "Magnification", value: "1-10x" },
      { label: "Field of view at 100m", value: "37.2m–3.8m" },
      { label: "Eye relief", value: "85mm" },
      { label: "Parallax", value: "7m to infinity" },
      { label: "Elevation", value: "30.0 MRAD" },
      { label: "Click", value: "0.1 MRAD" },
      { label: "Turn", value: "10.0 MRAD" },
    ],
    dimensions: [
      { label: "Length", value: "282mm" },
      { label: "Weight", value: "711g" },
      { label: "Tube", value: "30mm" },
      { label: "Construction", value: "1 piece" },
      { label: "Objective", value: "24mm" },
      { label: "Outer objective", value: "30mm" },
      { label: "Outer ocular", value: "45mm" },
    ],
    photos: [
      shot("endura", "Stock-Left.jpg", "Left"),
      shot("endura", "Stock-Right.jpg", "Right"),
      shot("endura", "Stock.jpg", "Turrets"),
      shot("endura", "Stock-Top.jpg", "Top"),
      shot("endura", "Stock-Rear.jpg", "Rear"),
      shot("endura", "Stock-Rear-Full.jpg", "Eyepiece"),
      shot("endura", "Stock-Sunshade.jpg", "Sunshade"),
      shot("endura", "S10i-Leaves-LG400.jpg", "Field"),
      shot("endura", "S10i-Snow-LG400.jpg", "Snow"),
    ],
    reticles: [
      shot("endura", "MP1-SFP-Reticle.jpg", "MP1"),
      shot("endura", "MP1-SFP-Reticle-Diagram.jpg", "Diagram"),
      shot("endura", "P22-MP1-Ret-Comparison.jpg", "Comparison"),
    ],
  },
  {
    id: "s30i",
    name: "S30i+ 3-30x56i FFP ED",
    href: "https://www.falconoptics.com/s30i-3-30x56i-ed-riflescope-mrad",
    intro:
      "3-30x FFP with HOYA FCD1A ED glass and a fully illuminated reticle. 34mm tube, unrestricted zero stop, over 39 MRAD elevation. Side parallax 10m to infinity.",
    specs: [
      { label: "Magnification", value: "3-30x" },
      { label: "Field of view at 100m", value: "13.1–1.31m" },
      { label: "Eye relief", value: "103mm at 3x, 99mm at 30x" },
      { label: "Parallax", value: "from 10m" },
      { label: "Elevation", value: "+39.0 MRAD" },
      { label: "Click", value: "0.1 MRAD" },
      { label: "Turn", value: "10.0 MRAD" },
    ],
    dimensions: [
      { label: "Length", value: "365mm" },
      { label: "Weight", value: "1050g" },
      { label: "Tube", value: "34mm" },
      { label: "Construction", value: "1 piece" },
      { label: "Objective", value: "56mm" },
      { label: "Outer objective", value: "66.5mm" },
      { label: "Outer ocular", value: "47.5mm" },
    ],
    photos: [
      { src: "/images/brands/falcon/s30i/Top-scaled.jpg", caption: "Top" },
      { src: "/images/brands/falcon/s30i/Stock-Rear-scaled.jpg", caption: "Rear" },
      { src: "/images/brands/falcon/s30i/Rear-scaled.jpg", caption: "Eyepiece" },
      { src: "/images/brands/falcon/s30i/Right-scaled.jpg", caption: "Right" },
    ],
    reticles: [
      { src: "/images/brands/falcon/s30i/MP2-Fine-Grid-10x-scaled.jpg", caption: "10×" },
      { src: "/images/brands/falcon/s30i/MP2-Fine-Grid-40x-scaled.jpg", caption: "40×" },
    ],
  },
  {
    id: "s40i",
    name: "S40i+ 4-40x58i FFP ED",
    href: "https://www.falconoptics.com/s40i-4-40x58i-ed-riflescope-mrad",
    intro:
      "High magnification FFP with HOYA FCD1A ED glass. 34mm tube, unrestricted zero stop, 30 MRAD elevation. Side parallax 10m to infinity.",
    specs: [
      { label: "Magnification", value: "4-40x" },
      { label: "Field of view at 100m", value: "9.72m–0.99m" },
      { label: "Eye relief", value: "112mm at 4x, 100mm at 40x" },
      { label: "Parallax", value: "from 10m" },
      { label: "Elevation", value: "29.0 MRAD" },
      { label: "Click", value: "0.1 MRAD" },
      { label: "Turn", value: "10.0 MRAD" },
    ],
    dimensions: [
      { label: "Length", value: "356mm" },
      { label: "Weight", value: "1120g" },
      { label: "Tube", value: "34mm" },
      { label: "Construction", value: "1 piece" },
      { label: "Objective", value: "58mm" },
      { label: "Outer objective", value: "68.5mm" },
      { label: "Outer ocular", value: "47.5mm" },
    ],
    photos: [
      shot("s40i", "S40i-Left.jpg", "Left"),
      shot("s40i", "S40i-Right.jpg", "Right"),
      shot("s40i", "S40i-Top.jpg", "Top"),
      shot("s40i", "S40i-Rear.jpg", "Rear"),
      shot("s40i", "S40i-Stock.jpg", "Side"),
      shot("s40i", "S40i-Stock-Rear.jpg", "Stock rear"),
      shot("s40i", "S40i-Stock-Shade.jpg", "Sunshade"),
      shot("s40i", "S40i-Metal-Flips.jpg", "Flip caps"),
      shot("s40i", "S40i-Metal-Flips-Stock.jpg", "With flip caps"),
      shot("s40i", "S40i-Zero-Stop.jpg", "Zero stop"),
      shot("s40i", "S40i-ZeroStop-Installed-Stock.jpg", "Zero stop fitted"),
      shot("s40i", "S40i-Kit-Stock-copy.jpg", "Kit"),
      shot("s40i", "S40i-Promo-Hoya-Left.jpg", "Hoya glass"),
      shot("s40i", "S40i-Promo-Hoya-Right.jpg", "Profile"),
      shot("s40i", "IMG_6469.jpg", "On the rifle"),
      shot("s40i", "IMG_6473.jpg", "Mounted"),
      shot("s40i", "1000002526-Reduced-copy.jpg", "At the range"),
    ],
    reticles: [
      shot("s40i", "2-Mil-Grid-10x-Revised-Heavy-Bahnschrift.jpg", "10×"),
      shot("s40i", "Point2-Mil-Grid-Bahnschrift-Heavy.jpg", "Grid"),
      shot("s40i", "S40i-Promo-Point-2-MRAD-Grid.jpg", "0.2 mil"),
    ],
  },
  {
    id: "x60i-ultra",
    name: "X60i Ultra 10-60x56i SFP ED",
    href: "https://www.falconoptics.com/x60i-ultra-10-60x56i-sfp-ed-riflescope-moa",
    intro: "Long Range / Field Target / Benchrest. Built in Japan. 4th generation competition optic.",
    specs: [
      { label: "Magnification", value: "10-60x" },
      { label: "Field of view at 100m", value: "3.47–0.64m" },
      { label: "Eye relief", value: "100–87mm" },
      { label: "Parallax", value: "from 8.0m" },
      { label: "Elevation", value: "+70 MOA" },
      { label: "Click", value: "1/8 MOA" },
      { label: "Turn", value: "10.0 MOA" },
    ],
    dimensions: [
      { label: "Length", value: "424mm" },
      { label: "Weight", value: "1020g" },
      { label: "Tube", value: "34mm" },
      { label: "Construction", value: "1 piece" },
      { label: "Objective", value: "56mm" },
      { label: "Outer objective", value: "66mm" },
      { label: "Outer ocular", value: "45.5mm" },
    ],
    photos: [
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Stock-Front-scaled.jpg", caption: "Front" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Full-Front-scaled.jpg", caption: "Objective" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Right-Angle-scaled.jpg", caption: "Right" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Stock-Rear-scaled.jpg", caption: "Rear" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Full-Rear-scaled.jpg", caption: "Eyepiece" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Top-scaled.jpg", caption: "Top" },
    ],
    reticles: [],
    // The only file on hand is a T50i reticle image, so it is not shown.
    reticleNote: "A T50i reticle image is on file, so it is not shown.",
  },
];

function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="falcon-spec">
      {facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function FalconSlider({ frames, label }: { frames: readonly Frame[]; label: string }) {
  const [index, setIndex] = useState(0);
  const count = frames.length;
  const frame = frames[Math.min(index, Math.max(count - 1, 0))];
  if (!frame) return null;

  const step = (delta: number) => {
    setIndex((current) => (current + delta + count) % count);
  };

  return (
    <div className="falcon-slider" role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="falcon-slider-frame">
        {frame.src ? (
          <img src={frame.src} alt={frame.caption} />
        ) : (
          <p className="falcon-missing">{frame.missing}</p>
        )}
        {count > 1 ? (
          <>
            <button
              type="button"
              className="falcon-slider-arrow is-prev"
              aria-label="Previous photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(-1)}
            >
            </button>
            <button
              type="button"
              className="falcon-slider-arrow is-next"
              aria-label="Next photo"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(1)}
            >
            </button>
          </>
        ) : null}
      </div>
      <p className="falcon-slider-count">
        {index + 1} of {count}
      </p>
    </div>
  );
}

function FalconFrames({ frames, label }: { frames: readonly Frame[]; label: string }) {
  return (
    <div className="house-photo-scroller falcon-scroller" role="region" aria-label={label}>
      <div className="house-photo-track">
        {frames.map((frame) => {
          const key = frame.src || frame.missing || frame.caption;
          return (
            <figure className="house-photo-tile" key={key}>
              <div className="house-photo-frame">
                {frame.src ? (
                  <img src={frame.src} alt={frame.caption} loading="lazy" decoding="async" />
                ) : (
                  <p className="falcon-missing">{frame.missing}</p>
                )}
              </div>
              {frame.src && frame.caption ? <figcaption>{frame.caption}</figcaption> : null}
            </figure>
          );
        })}
      </div>
    </div>
  );
}

function FalconBlock({ scope }: { scope: FalconScope }) {
  const [tab, setTab] = useState<FalconTab>("intro");

  return (
    <section id={scope.id} className="falcon-block" aria-label={scope.name}>
      <div>
        <h2>
          <a href={scope.href} rel="noreferrer">
            {scope.name}
          </a>
        </h2>
        <div className="house-tablist" role="tablist" aria-label={`${scope.name} details`}>
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${scope.id}-${item.id}-tab`}
              aria-selected={tab === item.id}
              aria-controls={`${scope.id}-${item.id}-panel`}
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
          id={`${scope.id}-${tab}-panel`}
          aria-labelledby={`${scope.id}-${tab}-tab`}
        >
          {tab === "intro" ? (
            <>
              <p>{scope.intro}</p>
              {scope.marks?.length ? (
                <ul className="falcon-marks">
                  {scope.marks.map((mark) => (
                    <li key={mark}>{mark}</li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}
          {tab === "specs" ? <FactList facts={scope.specs} /> : null}
          {tab === "dimensions" ? <FactList facts={scope.dimensions} /> : null}
          {tab === "reticles" ? (
            <>
              {scope.reticleNote ? <p className="falcon-reticle-note">{scope.reticleNote}</p> : null}
              {scope.reticles.some((frame) => frame.src) ? (
                <FalconFrames
                  frames={scope.reticles.filter((frame) => frame.src)}
                  label={`${scope.name} reticles`}
                />
              ) : null}
            </>
          ) : null}
        </div>
      </div>
      <FalconSlider frames={scope.photos} label={`${scope.name} photos`} />
    </section>
  );
}

export function FalconHouse({ brand }: { brand: Brand }) {
  return (
    <main id="main" className="brand-house house-falcon-optics">
      <section className="falcon-hero" aria-label={brand.name}>
        <div className="falcon-hero-frame">
          <img src={HERO} alt="X40i Ultra" fetchPriority="high" />
          <div className="falcon-hero-shade" aria-hidden="true" />
        </div>
        <div className="falcon-hero-copy">
          <h1>Competition optics are Falcon Optical Systems.</h1>
        </div>
      </section>
      <div className="wrap falcon-lede">
        <img
          className="falcon-logo"
          src={brand.logo}
          alt={brand.name}
          width={brand.logoWidth}
          height={brand.logoHeight}
        />
        <p>
          From 3-Gun to PRS and HFT to FT and Bench, we make optics that are built to compete. They do exactly that
          but with no gimmicks or fanfare. The priority is great glass and a robust, understated design. Honest
          product, honest price. Best glass we can build, at the best price we can, with service and aftercare
          beyond a standard warranty. From the X50 10-50×60 Field Target scope to the Endura S10i, these scopes are
          built to be in medal position.
        </p>
        <Link className="button red" href="/customise">
          Build a rifle
        </Link>
      </div>
      <div className="wrap falcon-range">
        {SCOPES.map((scope) => (
          <FalconBlock key={scope.id} scope={scope} />
        ))}
        <HouseQuote
          brandSlug={brand.slug}
          source="falcon-house"
          specFamily="falcon-optics"
          models={SCOPES.map((scope) => scope.name)}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
      </div>
    </main>
  );
}
