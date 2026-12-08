import {
  BarHeading,
  FieldGallery,
  HouseHero,
  HouseNewsletter,
  HousePageIndex,
  PhotoCarousel,
  YouTubeCard,
  useHashScroll,
  type HouseImg,
} from "@/components/house-blocks";
import { HouseQuote, selectHouseQuoteModel } from "@/components/house-quote";
import type { Brand } from "@/lib/catalogue";
import { grayboeIntro, grayboeModels, type GrayboeModel } from "@/lib/grayboe-house";
import { BrandBuildHotspots } from "@/components/build-hotspot";

/** Grayboe — Figma "Grayboe • Desktop — DRAFT (MDT template)" (310:306), 11 Oct 2026. */

const L = "/images/grayboe-house";
const RIFLE_LOGOS = [
  { src: `${L}/tikka.jpg`, alt: "Tikka" },
  { src: `${L}/ruger.png`, alt: "Ruger" },
  { src: `${L}/mossberg.png`, alt: "Mossberg" },
  { src: `${L}/remington.png`, alt: "Remington" },
  { src: `${L}/howa.png`, alt: "Howa" },
  { src: `${L}/savage.png`, alt: "Savage" },
  { src: `${L}/weatherby.png`, alt: "Weatherby" },
] as const;

const VISION =
  "We are for American values, for American traditions, for American families, for American veterans, for American gun rights, for American religious freedoms, for the American Constitution, for the American dream, for Americans, for America.";

const COLOURS: Record<string, string> = {
  flagstaff: "Colours: Black · Timber · Sonoran · Alpine · Pine",
  halo: "Colours: Black · Timber · Sonoran · Alpine",
  "phoenix-2": "Colours: Black Web · Olive Web · Tan Web · Woodland · Hunter Orange",
  core: "Colours: Dune · GAP · Hunter Orange · Ranger Green · Kodiak · Gunner Gray",
};

/** Quote-form choice for the Universal Mini Chassis. */
const UMC_MODEL = "UNIVERSAL MINI CHASSIS (UMC)";

const UMC_SLIDES: HouseImg[] = [
  { src: `${L}/umc-right.jpg`, alt: "Universal Mini Chassis, right side", fit: "contain" },
  { src: `${L}/umc-left.png`, alt: "Universal Mini Chassis, left side", fit: "contain" },
  { src: `${L}/umc-top.png`, alt: "Universal Mini Chassis, top view", fit: "contain" },
  { src: `${L}/umc-bottom.png`, alt: "Universal Mini Chassis, bottom view", fit: "contain" },
];

const FIELD: HouseImg[] = [
  { src: "/images/brand-photography/grayboe/flagstaff-field-b.jpg", alt: "Grayboe Flagstaff in the field" },
  { src: "/images/brand-photography/grayboe/halo-field-b.jpg", alt: "Grayboe Halo in the field" },
  { src: "/images/brand-photography/grayboe/phoenix-field-b.jpg", alt: "Grayboe Phoenix 2 on the range" },
];

function videoId(url: string) {
  return url.match(/(?:youtu\.be\/|v=)([\w-]{6,})/)?.[1] || "";
}

function Logos({ size }: { size: "large" | "small" }) {
  return (
    <ul className={`gh-logos is-${size}`}>
      {RIFLE_LOGOS.map((logo) => (
        <li key={logo.alt}>
          <img src={logo.src} alt={logo.alt} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
}

function ModelBand({ model, alt }: { model: GrayboeModel; alt: boolean }) {
  const id = videoId(model.video);
  const title = model.name.replace(/^THE /, "The ");
  return (
    <section id={model.id} className={`gh-model${alt ? " is-alt" : ""}`} aria-label={model.name}>
      <div className="gh-model-copy">
        <BarHeading>{model.name}</BarHeading>
        {model.kicker ? <p className="gh-kicker">{model.kicker}</p> : null}
        <p className="gh-intro">{model.intro}</p>
        <a className="hb-button is-red gh-get-quote" href="#quote" onClick={() => selectHouseQuoteModel(model.name)}>
          GET QUOTE
        </a>
      </div>
      <div className="gh-features">
        <p className="gh-label">FEATURES</p>
        <ul>
          {model.features.map((feature) => (
            <li key={feature}>{feature}</li>
          ))}
        </ul>
      </div>
      <div className="gh-video">{id ? <YouTubeCard id={id} title={`Grayboe ${title}`} /> : null}</div>
      <div className="gh-slider">
        <PhotoCarousel
          slides={model.colours.map((colour) => ({ src: colour.src, alt: colour.caption, caption: colour.caption, fit: "contain" as const }))}
          label={`${title} colours`}
        />
        {COLOURS[model.id] ? <p className="gh-colours">{COLOURS[model.id]}</p> : null}
      </div>
    </section>
  );
}

export function GrayboeHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  return (
    <main id="main" className="hb-page hb-grayboe">
      <HouseHero
        country="UNITED STATES"
        title="Grayboe"
        tagline="The People's Rifle Stock"
        cta={{ label: "Build with Grayboe", href: "/customise?lock=grayboe" }}
        image={{ src: "/images/brand-heroes/grayboe-rifle-stocks.jpeg", alt: brand.heroAlt || "Grayboe rifle stocks" }}
      />
      <HousePageIndex slug={brand.slug || "grayboe"} current="Grayboe" />

      <section className="hb-overview gh-overview" aria-labelledby="gh-vision">
        <div className="hb-overview-head">
          <img className="hb-overview-logo gh-logo" src="/images/brands/grayboe.png" alt="Grayboe" width={200} height={100} />
          <h2 id="gh-vision">
            OUR <span>VISION</span>
          </h2>
          <p className="gh-vision">{VISION}</p>
        </div>
        <div className="hb-overview-copy">
          {grayboeIntro.map((paragraph) => (
            <p key={paragraph.slice(0, 32)}>{paragraph}</p>
          ))}
          <p className="hb-overview-origin">Made In Arizona, USA</p>
        </div>
      </section>

      <section className="gh-support" aria-labelledby="gh-support-heading">
        <BarHeading id="gh-support-heading">Grayboe Rifle Stocks Support The Following</BarHeading>
        <Logos size="large" />
      </section>

      {grayboeModels.map((model, index) => (
        <ModelBand key={model.id} model={model} alt={index % 2 === 1} />
      ))}

      <section id="umc" className="gh-umc" aria-labelledby="gh-umc-heading">
        <div className="gh-umc-media">
          <PhotoCarousel slides={UMC_SLIDES} label="Universal Mini Chassis photos" />
        </div>
        <div className="gh-umc-copy">
          <BarHeading id="gh-umc-heading">UNIVERSAL MINI CHASSIS</BarHeading>
          <p>
            The Universal Mini Chassis (UMC) fits into the Flagstaff, Halo, Core and Phoenix 2 stocks. Your rifle bolts to the UMC, then you
            bolt your rifle with the UMC on it, into your Grayboe stock. With a UMC inlet for your rifle, you can interchange different rifles &
            calibers into the same stock.
          </p>
          <p>
            Shoot multiple brands of rifles and calibers out of the same stock. Short or long action, Remington or Howa, it doesn't matter. All
            Universal Mini Chassis (UMC) fit the stock the same. If we have a UMC for it, it fits.
          </p>
          <p className="gh-note">ALL pricing on the website includes a UMC and client’s choose the inlet options that are available.</p>
          <ul className="gh-chips">
            <li>QUICK CHANGE</li>
            <li>ADJUSTABLE MAG RELEASE</li>
            <li>TAKE AICS MAGS</li>
          </ul>
          <p className="gh-label">AVAILABLE FOR THE FOLLOWING RIFLES:</p>
          <Logos size="small" />
          <a className="hb-button is-red gh-get-quote" href="#quote" onClick={() => selectHouseQuoteModel(UMC_MODEL)}>
            GET QUOTE
          </a>
        </div>
      </section>

      <BrandBuildHotspots slugs={["grayboe-hotspot"]} />
      <FieldGallery images={FIELD} />
      <div className="hb-quote-wrap">
        <HouseQuote
          brandSlug={brand.slug}
          source="grayboe-house"
          specFamily="grayboe"
          models={[...grayboeModels.map((model) => model.name), UMC_MODEL]}
          builderHref="/customise?lock=grayboe"
          builderLabel="Build your rifle"
        />
      </div>
      <HouseNewsletter />
    </main>
  );
}
