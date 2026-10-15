import {
  BarHeading,
  GearBand,
  HouseButton,
  HouseHero,
  HouseNewsletter,
  HouseOverview,
  HousePageIndex,
  OrderJourneyBand,
  PhotoCarousel,
  ResponsiveImg,
  SpecTabs,
  useHashScroll,
  type SpecTab,
} from "@/components/house-blocks";
import { HouseQuote } from "@/components/house-quote";
import type { Brand } from "@/lib/catalogue";
import { falconHero, falconOverview, falconQuoteModels, falconScopes, type FalconFact, type FalconScope } from "@/lib/falcon-page";

/** Falcon Optical Systems — Figma "Falcon Optical Systems • Desktop — DRAFT (ARC template)" (309:306), 11 Oct 2026. */

function Facts({ facts }: { facts: readonly FalconFact[] }) {
  return (
    <dl className="fh-facts">
      {facts.map((fact) => (
        <div key={fact.label}>
          <dt>{fact.label}</dt>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function tabsFor(scope: FalconScope): SpecTab[] {
  return [
    {
      label: "Intro",
      body: (
        <div className="fh-intro">
          {scope.lead ? <p className="fh-lead">{scope.lead}</p> : null}
          {scope.intro.split("\n").map((line) => (
            <p key={line.slice(0, 24)}>{line}</p>
          ))}
          {scope.marks?.length ? (
            <ul className="fh-marks">
              {scope.marks.map((mark) => (
                <li key={mark}>{mark}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ),
    },
    { label: "Specifications", body: <Facts facts={scope.specs} /> },
    { label: "Dimensions", body: <Facts facts={scope.dimensions} /> },
    {
      label: "Reticles",
      body: scope.reticles.length ? (
        <div className="fh-reticles">
          {scope.reticles.map((img) => (
            <ResponsiveImg key={img.src} src={img.src || ""} alt={img.alt} />
          ))}
        </div>
      ) : (
        ""
      ),
    },
  ];
}

function ScopeBand({ scope, flip }: { scope: FalconScope; flip: boolean }) {
  return (
    <GearBand
      id={scope.id}
      tone="split"
      flip={flip}
      label={scope.heading}
      copy={
        <>
          <BarHeading>{scope.heading}</BarHeading>
          <SpecTabs label={`${scope.heading} details`} tabs={tabsFor(scope)} />
          {scope.ctas?.length ? (
            <div className="hb-ctas">
              {scope.ctas.map((cta) => (
                <HouseButton key={cta.label} href={cta.href} tone={cta.tone}>
                  {cta.label}
                </HouseButton>
              ))}
            </div>
          ) : null}
        </>
      }
      media={<PhotoCarousel slides={scope.photos} label={`${scope.heading} photos`} />}
    />
  );
}

export function FalconHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  return (
    <main id="main" className="hb-page hb-falcon">
      <HouseHero {...falconHero} />
      <HousePageIndex slug={brand.slug || "falcon-optics"} current={falconHero.title} />
      <HouseOverview {...falconOverview} />
      {falconScopes.map((scope, index) => (
        <div key={scope.id}>
          <ScopeBand scope={scope} flip={index % 2 === 1} />
          {index === 0 ? <OrderJourneyBand /> : null}
        </div>
      ))}
      <div className="hb-quote-wrap">
        <HouseQuote
          brandSlug={brand.slug}
          source="falcon-house"
          specFamily="falcon-optics"
          models={falconQuoteModels}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
      </div>
      <HouseNewsletter />
    </main>
  );
}
