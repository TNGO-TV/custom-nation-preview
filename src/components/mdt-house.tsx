import { Fragment, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { QuoteGateLink, useClientSession } from "@/components/client-auth";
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
  RichCopy,
  SpecTabs,
  TileRow,
  YouTubeCard,
  useHashScroll,
  type SpecTab,
} from "@/components/house-blocks";
import type { Brand } from "@/lib/catalogue";
import {
  MDT_SLUG,
  mdtDrt,
  mdtElite,
  mdtField,
  mdtHeroBlock,
  mdtHnt26,
  mdtHotspots,
  mdtLss,
  mdtOverview,
  mdtPremier,
  mdtTimbr,
  type MdtBlock,
  type MdtTab,
  type MdtVideo,
} from "@/lib/mdt-page";
import { BrandBuildHotspots } from "@/components/build-hotspot";

/**
 * MDT — built to the Figma master "MDT • Desktop — DESIGN COMPLETE" (node 106:26).
 * Product order and copy live in src/lib/mdt-page.ts.
 */

function tabsFor(tabs: readonly MdtTab[]): SpecTab[] {
  return tabs.map((tab) => ({
    label: tab.label,
    body: tab.images?.length ? (
      <>
        {tab.body ? <RichCopy text={tab.body} /> : null}
        <div className="hb-tab-figures">
          {tab.images.map((item) => (
            <figure key={item.img.alt + (item.title ?? "")} className={item.title ? undefined : "is-stacked is-diagram"}>
              <HouseWell img={item.img} />
              <figcaption>
                {item.title ? <strong>{item.title}</strong> : null}
                {item.text ? <RichCopy text={item.text} /> : null}
              </figcaption>
            </figure>
          ))}
        </div>
      </>
    ) : (
      tab.body
    ),
  }));
}

function Films({ videos, spaced = false }: { videos: readonly MdtVideo[]; spaced?: boolean }) {
  if (!videos.length) return null;
  return (
    <div className={spaced ? "hb-films is-spaced" : "hb-films"}>
      {videos.map((v) => (
        <YouTubeCard key={v.id} id={v.id} title={v.title} shape={v.shape} />
      ))}
    </div>
  );
}

function Narrative({ block }: { block: Pick<MdtBlock, "heading" | "intro"> }) {
  return (
    <>
      <BarHeading>{block.heading}</BarHeading>
      <RichCopy text={block.intro} className="is-justified" />
    </>
  );
}

/** One chassis. Three Figma arrangements share the same parts. */
function ChassisBlock({ block }: { block: MdtBlock }) {
  const tabs = <SpecTabs label={`${block.heading} details`} tabs={tabsFor(block.tabs)} tone={block.layout === "hunt" ? "light" : "dark"} />;
  const top = (
    <GearBand
      id={block.id}
      tone="white"
      label={block.heading}
      copy={<Narrative block={block} />}
      media={
        <>
          <PhotoCarousel slides={block.slides} label={`${block.heading} photos`} />
          {block.loops ? <TileRow tiles={block.loops} cols={3} ratio="1 / 1" className="hb-loops" /> : null}
        </>
      }
    />
  );

  if (block.layout === "drt") {
    return (
      <>
        {top}
        <GearBand
          tone="dark"
          label={`${block.heading} details`}
          copy={tabs}
          media={
            <>
              {block.diagram ? <HouseWell img={block.diagram} className="hb-diagram is-framed" /> : null}
              <TileRow tiles={block.tiles} cols={3} ratio="1 / 1" />
            </>
          }
        />
      </>
    );
  }

  if (block.layout === "elite") {
    return (
      <>
        {top}
        <div className="hb-tile-strip">
          <TileRow tiles={block.tiles} cols={6} ratio="1 / 1" />
        </div>
        <GearBand tone="dark" label={`${block.heading} details`} copy={tabs} media={<Films videos={block.videos} spaced={block.id === "acc-premier"} />} />
      </>
    );
  }

  return (
    <>
      {top}
      <div className="hb-tile-strip is-white">
        <TileRow tiles={block.tiles} cols={4} ratio="321 / 211" />
      </div>
      <GearBand tone="white" label={`${block.heading} details`} copy={tabs} media={<Films videos={block.videos} />} />
    </>
  );
}

function LssBlock() {
  return (
    <>
      <GearBand
        id={mdtLss.id}
        tone="white"
        label={mdtLss.heading}
        copy={<Narrative block={mdtLss} />}
        media={<PhotoCarousel slides={mdtLss.slides} label={`${mdtLss.heading} photos`} />}
      />
      {mdtLss.kits.map((kit) => (
        <section key={kit.id} id={kit.id} className="hb-kit" aria-label={kit.heading}>
          <div className="hb-kit-head">
            <div className="hb-gear-copy">
              <BarHeading as="h3">{kit.heading}</BarHeading>
              <RichCopy text={kit.intro} className="is-justified" />
            </div>
            <HouseWell img={kit.build} className="hb-media-main is-contain-soft" />
          </div>
          <div className="hb-kit-points">
            {kit.points.map((p) => (
              <RichCopy key={p.slice(0, 24)} text={p} />
            ))}
          </div>
          <TileRow tiles={kit.tiles} cols={4} ratio="1 / 1" />
        </section>
      ))}
      <GearBand
        tone="dark"
        label={`${mdtLss.heading} details`}
        copy={<SpecTabs label={`${mdtLss.heading} details`} tabs={tabsFor(mdtLss.tabs)} />}
        media={<Films videos={mdtLss.videos} />}
      />
    </>
  );
}

const PRODUCTS: { id: string; render: () => ReactNode }[] = [
  { id: mdtDrt.id, render: () => <ChassisBlock block={mdtDrt} /> },
  { id: mdtElite.id, render: () => <ChassisBlock block={mdtElite} /> },
  { id: mdtPremier.id, render: () => <ChassisBlock block={mdtPremier} /> },
  { id: mdtLss.id, render: () => <LssBlock /> },
  { id: mdtHnt26.id, render: () => <ChassisBlock block={mdtHnt26} /> },
  { id: mdtTimbr.id, render: () => <ChassisBlock block={mdtTimbr} /> },
];

/** Quote form kept from the previous MDT page (posts to /api/quote; sign-in required). */
const MDT_QUOTE_MODELS = [
  "DRT Chassis",
  "ACC Elite Chassis",
  "ACC Premier GEN2",
  "LSS GEN 3 — The Tactical Kit",
  "LSS GEN 3 — The Competitors Kit",
  "HNT26 Chassis",
  "TIMBR CORE",
] as const;

function MdtQuote({ brandSlug }: { brandSlug: string }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [model, setModel] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");

  useEffect(() => {
    if (!user) return;
    setName((current) => current || user.name || "");
    setEmail((current) => current || user.email || "");
    setMobile((current) => current || user.phone || "");
  }, [user]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!signedIn || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "mdt-house",
          brandSlug,
          specFamily: "mdt",
          fullName: name.trim(),
          email: email.trim(),
          phone: mobile.trim(),
          lines: [{ name: model, qty: 1 }],
          message: [`Model: ${model}`, `Name: ${name.trim()}`, `Email: ${email.trim()}`, `Mobile: ${mobile.trim()}`, `Note: ${note.trim()}`].join("\n"),
          acceptTerms: true,
          website: "",
        }),
      });
      const data = (await response.json()) as { ok?: boolean; id?: string; error?: string };
      if (!response.ok || !data.id) throw new Error(data.error || "Please try again.");
      setDoneId(data.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mdt-quote" id="quote" aria-label="Quote">
      <h2>Quote</h2>
      {doneId ? (
        <p className="mdt-quote-status" role="status">
          Quote received ({doneId.slice(0, 8).toUpperCase()}).
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          <label>
            Model
            <select value={model} required onChange={(event) => setModel(event.target.value)}>
              <option value="">Choose a model</option>
              {MDT_QUOTE_MODELS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label>
            Name
            <input value={name} required autoComplete="name" onChange={(event) => setName(event.target.value)} />
          </label>
          <label>
            Email
            <input type="email" value={email} required autoComplete="email" onChange={(event) => setEmail(event.target.value)} />
          </label>
          <label>
            Mobile
            <input type="tel" value={mobile} required autoComplete="tel" onChange={(event) => setMobile(event.target.value)} />
          </label>
          <label>
            Note
            <textarea value={note} rows={4} onChange={(event) => setNote(event.target.value)} />
          </label>
          {signedIn ? null : (
            <p className="mdt-quote-help">
              <QuoteGateLink user={user} />
            </p>
          )}
          {error ? (
            <p className="mdt-quote-status" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="button red" disabled={!signedIn || loading || busy}>
            {busy ? "Sending…" : "Submit"}
          </button>
        </form>
      )}
    </section>
  );
}

export function MdtHouse({ brand }: { brand: Brand }) {
  useHashScroll();
  return (
    <main id="main" className="hb-page hb-mdt">
      <HouseHero {...mdtHeroBlock} />
      <HousePageIndex slug={brand.slug || MDT_SLUG} current={mdtHeroBlock.title} />
      <HouseOverview {...mdtOverview} />

      {PRODUCTS.map((product, index) => (
        <Fragment key={product.id}>
          {product.render()}
          {index < PRODUCTS.length - 1 ? <OrderJourneyBand /> : null}
        </Fragment>
      ))}

      <div className="hb-quote-wrap">
        <MdtQuote brandSlug={brand.slug} />
      </div>
      <BrandBuildHotspots slugs={mdtHotspots} />
      <FieldGallery images={mdtField} />
      <HouseNewsletter />
    </main>
  );
}
