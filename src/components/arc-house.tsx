import {
  BarHeading,
  FieldGallery,
  GearBand,
  HouseButton,
  HouseHero,
  HouseNewsletter,
  HouseOverview,
  HousePageIndex,
  HouseWell,
  OrderJourneyBand,
  SpecTabs,
  TileRow,
  useHashScroll,
} from "@/components/house-blocks";
import { HouseQuote } from "@/components/house-quote";
import { ARC_SLUG, arcPage } from "@/lib/arc-page";
import type { Brand } from "@/lib/catalogue";
import { BrandBuildHotspots } from "@/components/build-hotspot";

/** ARC quote choices: the two products on this page. */
const ARC_QUOTE_MODELS = ["XYLO Chassis", "Coup de Grâce bolt action"] as const;

/** American Rifle Company — built to the Figma master "ARC • Desktop" (node 10:2). */
export function ArcHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  const { hero, overview, xylo, cdg } = arcPage;
  return (
    <main id="main" className="hb-page hb-arc">
      <HouseHero {...hero} />
      <HousePageIndex slug={brand.slug || ARC_SLUG} current={hero.title} />
      <HouseOverview {...overview} />

      <GearBand
        id={xylo.id}
        tone="dark"
        label={xylo.heading}
        copy={
          <>
            <BarHeading>{xylo.heading}</BarHeading>
            <div className="hb-copy is-justified">
              {xylo.intro.map((p) => (
                <p key={p.slice(0, 32)}>{p}</p>
              ))}
            </div>
            <SpecTabs label={`${xylo.heading} details`} tabs={xylo.tabs} />
          </>
        }
        media={
          <>
            <HouseWell img={xylo.main} className="hb-media-main" />
            <TileRow tiles={xylo.tiles} cols={3} ratio="1 / 1" />
          </>
        }
      />

      <OrderJourneyBand />

      <GearBand
        id={cdg.id}
        tone="dark"
        flip
        label={cdg.heading}
        copy={
          <>
            <BarHeading>{cdg.heading}</BarHeading>
            <div className="hb-copy is-justified">
              {cdg.intro.map((p) => (
                <p key={p.slice(0, 32)}>{p}</p>
              ))}
            </div>
            <SpecTabs
              label={`${cdg.heading} details`}
              tabs={[
                ...cdg.tabs,
                { label: "Bolt Face", body: <HouseWell img={cdg.boltFace} className="hb-diagram" /> },
              ]}
            />
            <div className="hb-ctas">
              {cdg.ctas.map((c) => (
                <HouseButton key={c.label} href={c.href} tone={c.tone}>
                  {c.label}
                </HouseButton>
              ))}
            </div>
          </>
        }
        media={
          <>
            <HouseWell img={cdg.main} className="hb-media-main" />
            <TileRow tiles={cdg.tiles} cols={2} ratio="1 / 1" />
          </>
        }
      />

      <BrandBuildHotspots slugs={arcPage.hotspots} />
      <FieldGallery images={arcPage.field} />
      <div className="hb-quote-wrap">
        <HouseQuote
          brandSlug={brand.slug || ARC_SLUG}
          source="arc-house"
          specFamily="american-rifle-company"
          models={ARC_QUOTE_MODELS}
          builderHref={hero.cta.href}
          builderLabel="Build your rifle"
        />
      </div>
      <HouseNewsletter />
    </main>
  );
}
