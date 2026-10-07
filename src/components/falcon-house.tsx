import { useState } from "react";
import { HouseQuote } from "@/components/house-quote";
import { Link } from "@/components/site-chrome";
import { brandPath, exclusiveBrands, type Brand } from "@/lib/catalogue";

const HERO = "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg";

const FALCON_PARAGRAPH =
  "From 3-Gun to PRS and HFT to FT and Bench, we make optics that are built to compete. They do exactly that but with no gimmicks or fanfare. The priority is great glass and a robust, understated design. Honest product, honest price. Best glass we can build, at the best price we can, with service and aftercare beyond a standard warranty. From the X50 10-50×60 Field Target scope to the Endura S10i, these scopes are built to be in medal position.";

function shot(folder: "endura" | "s40i", file: string, caption: string): Frame {
  return { src: `/images/brands/falcon/${folder}/${file}`, caption };
}

type Frame = { src: string; caption: string };

type FalconScope = {
  id: string;
  name: string;
  intro: string;
  photos: Frame[];
};

const SCOPES: FalconScope[] = [
  {
    id: "x40i-ultra",
    name: "X40i Ultra ELR 5-40x56i FFP ED MRAD",
    intro:
      "Long Range / Extreme Long Range / Benchrest / PRS. Top tier optical system with Dense Fluo-Crown ED Glass, developed in the United Kingdom and hand-built in Japan.",
    photos: [
      { src: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg", caption: "Front" },
      { src: "/images/brands/falcon/x40i/X40iA-Right-scaled.jpg", caption: "Right" },
      { src: "/images/brands/falcon/x40i/X40iA-Stock-w-Covers-scaled.jpg", caption: "With covers" },
      { src: "/images/brands/falcon/x40i/X40iA-Stock-Rear-scaled.jpg", caption: "Rear" },
      { src: "/images/brands/falcon/x40i/X40iA-Stock-Rear-w-Rings-and-Covers-scaled.jpg", caption: "Rear with covers" },
    ],
  },
  {
    id: "endura-s10i",
    name: "Endura S10i+ 1-10×24 MRAD with side focus",
    intro: "Competition crossover with side focus. 3-Gun, HFT, Gallery Rifle. No charge, no time limit warranty.",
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
  },
  {
    id: "s30i",
    name: "S30i+ 3-30x56i FFP ED",
    intro:
      "3-30x FFP with HOYA FCD1A ED glass and a fully illuminated reticle. 34mm tube, unrestricted zero stop, over 39 MRAD elevation. Side parallax 10m to infinity.",
    photos: [
      { src: "/images/brands/falcon/s30i/Top-scaled.jpg", caption: "Top" },
      { src: "/images/brands/falcon/s30i/Stock-Rear-scaled.jpg", caption: "Rear" },
      { src: "/images/brands/falcon/s30i/Rear-scaled.jpg", caption: "Eyepiece" },
      { src: "/images/brands/falcon/s30i/Right-scaled.jpg", caption: "Right" },
    ],
  },
  {
    id: "s40i",
    name: "S40i+ 4-40x58i FFP ED",
    intro:
      "High magnification FFP with HOYA FCD1A ED glass. 34mm tube, unrestricted zero stop, 30 MRAD elevation. Side parallax 10m to infinity.",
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
  },
  {
    id: "x60i-ultra",
    name: "X60i Ultra 10-60x56i SFP ED",
    intro: "Long Range / Field Target / Benchrest. Built in Japan. 4th generation competition optic.",
    photos: [
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Stock-Front-scaled.jpg", caption: "Front" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Full-Front-scaled.jpg", caption: "Objective" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Right-Angle-scaled.jpg", caption: "Right" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Stock-Rear-scaled.jpg", caption: "Rear" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Full-Rear-scaled.jpg", caption: "Eyepiece" },
      { src: "/images/brands/falcon/x60i/X60i-Ultra-Top-scaled.jpg", caption: "Top" },
    ],
  },
];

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
        <img src={frame.src} alt={frame.caption} />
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

function FalconBlock({ scope }: { scope: FalconScope }) {
  return (
    <section id={scope.id} className="falcon-block" aria-label={scope.name}>
      <div className="falcon-block-copy">
        <h2>
          <span className="title-rule" aria-hidden="true" />
          {scope.name}
        </h2>
        <p>{scope.intro}</p>
      </div>
      <FalconSlider frames={scope.photos} label={`${scope.name} photos`} />
    </section>
  );
}

export function FalconHouse({ brand }: { brand: Brand }) {
  const also = exclusiveBrands.filter((item) => item.slug !== brand.slug).slice(0, 3);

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
      <div className="wrap falcon-body">
        <section className="falcon-intro" aria-label={brand.name}>
          <h2>{brand.name}</h2>
          <p>{FALCON_PARAGRAPH}</p>
        </section>
        <div className="falcon-range">
          {SCOPES.map((scope) => (
            <FalconBlock key={scope.id} scope={scope} />
          ))}
        </div>
        <HouseQuote
          brandSlug={brand.slug}
          source="falcon-house"
          specFamily="falcon-optics"
          models={SCOPES.map((scope) => scope.name)}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
        <nav className="falcon-also" aria-label="Other brands">
          {also.map((item) => (
            <Link key={item.slug} href={brandPath(item.slug)}>
              {item.shortName}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
