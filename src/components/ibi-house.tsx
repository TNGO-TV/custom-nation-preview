import {
  BarHeading,
  FieldGallery,
  GearBand,
  HouseHero,
  HouseNewsletter,
  HouseOverview,
  HousePageIndex,
  HouseWell,
  OrderJourneyBand,
  PhotoCarousel,
  SpecTabs,
  TileRow,
  YouTubeCard,
  useHashScroll,
} from "@/components/house-blocks";
import { GoCustomBuildOuts } from "@/components/go-custom-page";
import { Link } from "@/components/site-chrome";
import type { Brand } from "@/lib/catalogue";
import {
  ibiBarrels,
  ibiCtaTiles,
  ibiDeuce,
  ibiField,
  ibiFitmentHeading,
  ibiFitmentLogos,
  ibiHeadline,
  ibiHero,
  ibiHmbTactical,
  ibiIntro,
  ibiLogo,
  ibiMindset,
  ibiTagline,
} from "@/lib/ibi-house";

/** IBI Precision Systems — Jonathan's brief 12 Oct 2026 on the shared house template. */

/** IBI build-outs shown on this page (Go Custom cards). */
const IBI_BUILD_OUTS = ["hmb-ibi-diamond", "ibi-hmb-tactical", "ibi-deuce", "ibi-centrefire-steel", "ibi-centrefire-carbon", "ibi-rimfire"] as const;

function Bullets({ items }: { items: readonly string[] }) {
  return (
    <ul className="ib-bullets">
      {items.map((item) => {
        const colon = item.indexOf(":");
        return (
          <li key={item}>
            {colon > 0 && colon < 40 ? (
              <>
                <strong>{item.slice(0, colon + 1)}</strong>
                {item.slice(colon + 1)}
              </>
            ) : (
              item
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function IbiHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  const builderHref = "/brands/international-barrels/quote";
  return (
    <main id="main" className="hb-page hb-ibi">
      <HouseHero
        country="CANADA"
        title={ibiMindset}
        tagline={ibiTagline}
        cta={{ label: "Build with IBI", href: builderHref }}
        image={{ src: ibiHero, alt: brand.heroAlt || "IBI Precision Systems" }}
      />
      <HousePageIndex slug={brand.slug || "international-barrels"} current="IBI Precision Systems" />

      <HouseOverview
        logo={{ src: ibiLogo, alt: "IBI Precision Systems", width: 290, height: 60 }}
        heading={ibiHeadline}
        paragraphs={ibiIntro}
      />

      <section className="ib-fitment" aria-labelledby="ib-fitment-heading">
        <p id="ib-fitment-heading" className="ib-fitment-heading">
          {ibiFitmentHeading}
        </p>
        <ul className="ib-logos">
          {ibiFitmentLogos.map((logo) => (
            <li key={logo.alt}>
              <img src={logo.src} alt={logo.alt} loading="lazy" decoding="async" />
            </li>
          ))}
        </ul>
      </section>

      <section id="barrels" className="ib-barrels" aria-labelledby="ib-barrels-heading">
        <div className="ib-barrels-head">
          <div className="ib-barrels-copy">
            <BarHeading id="ib-barrels-heading">{ibiBarrels.heading}</BarHeading>
            {ibiBarrels.paragraphs.map((p) => (
              <p key={p.slice(0, 32)}>{p}</p>
            ))}
          </div>
          <HouseWell img={ibiBarrels.hero} className="ib-barrels-hero" />
        </div>
        <TileRow tiles={ibiBarrels.factory} cols={3} ratio="3 / 2" className="ib-factory" />
        <SpecTabs
          label="Barrel options and contours"
          tone="light"
          tabs={[
            {
              label: "BARREL OPTIONS",
              body: (
                <div className="ib-options">
                  <Bullets items={ibiBarrels.options} />
                  <HouseWell img={{ ...ibiBarrels.optionsImage, fit: "contain" }} className="ib-options-photo" />
                </div>
              ),
            },
            {
              label: "CONTOURS",
              body: (
                <ul className="ib-contours">
                  {ibiBarrels.contours.map((chart) => (
                    <li key={chart.src}>
                      <a href={encodeURI(chart.src)} target="_blank" rel="noopener noreferrer">
                        <img src={encodeURI(chart.src)} alt={chart.alt} loading="lazy" decoding="async" />
                      </a>
                    </li>
                  ))}
                </ul>
              ),
            },
          ]}
        />
      </section>

      <GearBand
        id={ibiHmbTactical.id}
        tone="white"
        flip
        label={ibiHmbTactical.title}
        copy={
          <>
            <BarHeading>{ibiHmbTactical.title}</BarHeading>
            {ibiHmbTactical.paragraphs.map((p) => (
              <p key={p.slice(0, 32)}>{p}</p>
            ))}
            <SpecTabs
              label="HMB Tactical specifications"
              tone="light"
              tabs={ibiHmbTactical.tabs.map((tab) => ({ label: tab.label, body: <Bullets items={tab.items} /> }))}
            />
          </>
        }
        media={
          <div className="ib-white-slider">
            <PhotoCarousel
              slides={ibiHmbTactical.photos.map((photo) => ({ ...photo, fit: "contain" as const }))}
              label="IBI HMB Tactical photos"
            />
          </div>
        }
      />

      <OrderJourneyBand />

      <section id={ibiDeuce.id} className="ib-deuce" aria-labelledby="ib-deuce-heading">
        <div className="ib-deuce-copy">
          <BarHeading id="ib-deuce-heading">{ibiDeuce.title}</BarHeading>
          <p>{ibiDeuce.intro}</p>
          <div className="ib-features">
            <p className="ib-label">FEATURES</p>
            <Bullets items={ibiDeuce.features} />
          </div>
        </div>
        <div className="ib-deuce-media">
          <div className="ib-white-slider">
            <PhotoCarousel
              slides={ibiDeuce.photos.map((photo) => ({ ...photo, fit: "contain" as const }))}
              label="Deuce 2.0 photos"
            />
          </div>
          <YouTubeCard id={ibiDeuce.video} title="IBI Deuce 2.0" />
        </div>
      </section>

      <section className="ib-cta" aria-label="Go Custom">
        {ibiCtaTiles.map((tile) => (
          <Link key={tile.href} className="ib-cta-tile" href={tile.href}>
            <span className="ib-cta-photo">
              <img src={tile.image} alt="" loading="lazy" decoding="async" width={1000} height={1000} />
            </span>
            <span className="ib-cta-title">{tile.title}</span>
            <span className="hb-button is-red">See Options</span>
          </Link>
        ))}
      </section>

      <section id="quote" className="gc-intro ib-buildouts-intro" aria-labelledby="ib-quote-heading">
        <BarHeading id="ib-quote-heading">GET YOUR IBI QUOTE</BarHeading>
        <p>Pick an IBI build below, choose your options and request your quote. Prices are quoted by hand.</p>
      </section>
      <div className="ib-buildouts">
        <GoCustomBuildOuts ids={IBI_BUILD_OUTS} />
      </div>
      <FieldGallery images={ibiField} />
      <section className="gc-intro" aria-labelledby="ib-request-heading">
        <BarHeading id="ib-request-heading">REQUEST A QUOTE</BarHeading>
        <p>
          Choose a barreled action, an action or a barrel, then pick your options step by step. We price it and send the
          quote to your client portal.
        </p>
        <Link className="hb-button is-red" href="/brands/international-barrels/quote">
          Build your IBI quote
        </Link>
      </section>
      <HouseNewsletter />
    </main>
  );
}
