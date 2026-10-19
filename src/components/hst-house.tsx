import {
  BarHeading,
  GearBand,
  HouseButton,
  HouseHero,
  HouseNewsletter,
  HouseOverview,
  HousePageIndex,
  HouseWell,
  OrderJourneyBand,
  RichCopy,
  SpecTabs,
  TileRow,
  useHashScroll,
} from "@/components/house-blocks";
import { HouseQuote } from "@/components/house-quote";
import type { Brand } from "@/lib/catalogue";
import { HST_SLUG, hstPage } from "@/lib/hst-page";

/** HST Mechanik — Figma draft 306:306 (ARC template) with Jonathan's HST brief, 10 Oct 2026. */
export function HstHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  const { hero, overview, a30, a30s, barreled } = hstPage;
  const slug = brand.slug || HST_SLUG;
  return (
    <main id="main" className="hb-page hb-hst">
      <HouseHero {...hero} />
      <HousePageIndex slug={slug} current={hero.title} />
      <HouseOverview {...overview} />

      <GearBand
        id={a30.id}
        tone="dark"
        label={a30.heading}
        copy={
          <>
            <BarHeading>{a30.heading}</BarHeading>
            <RichCopy text={a30.intro} className="is-justified" />
            <SpecTabs label={`${a30.heading} details`} tabs={a30.tabs} />
          </>
        }
        media={
          <>
            <HouseWell img={a30.main} className="hb-media-panel is-a30" />
            <TileRow tiles={a30.tiles} cols={2} ratio="18 / 11" className="is-flush" />
          </>
        }
      />

      <OrderJourneyBand />

      <GearBand
        id={a30s.id}
        tone="dark"
        flip
        label={a30s.heading}
        copy={
          <>
            <BarHeading>{a30s.heading}</BarHeading>
            <RichCopy text={a30s.intro} className="is-justified hb-lead-first" />
            <SpecTabs label={`${a30s.heading} details`} tabs={a30s.tabs} />
            <div className="hb-ctas">
              {a30s.ctas.map((c) => (
                <HouseButton key={c.label} href={c.href} tone={c.tone}>
                  {c.label}
                </HouseButton>
              ))}
            </div>
          </>
        }
        media={
          <>
            <HouseWell img={a30s.main} className="hb-media-panel is-a30s" />
            <TileRow tiles={a30s.tiles} cols={2} ratio="6 / 5" className="is-flush" />
          </>
        }
      />

      {/* New product card: barreled actions, photo on the right */}
      <GearBand
        id={barreled.id}
        tone="white"
        className="is-edge"
        label="Barreled actions"
        copy={
          <>
            <BarHeading>{barreled.heading}</BarHeading>
            <RichCopy text={barreled.intro} className="is-justified" />
          </>
        }
        media={<HouseWell img={{ ...barreled.photo, fit: undefined }} className="hb-media-main" />}
      />

      {/* Grey area: contour diagram left, Lothar Walther contours right */}
      <GearBand
        tone="light"
        flip
        label="Recommended barrel contours"
        copy={
          <div className="hb-contours">
            <p className="hb-contours-lead">{barreled.lead}</p>
            {barreled.groups.map((group) => (
              <section key={group.title} aria-label={group.title}>
                <h3>{group.title}</h3>
                {group.contours.map((c) => (
                  <article key={c.name}>
                    <p className="hb-contour-name">
                      <strong>{c.name}</strong> <span>{c.nickname}</span>
                    </p>
                    <p>{c.text}</p>
                    {"note" in c && c.note ? <p className="hb-contour-note">{c.note}</p> : null}
                  </article>
                ))}
              </section>
            ))}
          </div>
        }
        media={
          <div className="hb-contour-stack">
            <HouseWell img={barreled.barrels} className="hb-contour-photo" />
            <HouseWell img={barreled.diagram} className="hb-contour-diagram" />
          </div>
        }
      />

      <div className="hb-quote-wrap">
        <HouseQuote
          brandSlug={slug}
          source="hst-house"
          specFamily="hst-mechanik"
          models={hstPage.quoteModels}
          builderHref={hero.cta.href}
          builderLabel="Build your rifle"
        />
      </div>
      <HouseNewsletter />
    </main>
  );
}
