import { useState, type FormEvent } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import { krosegHero } from "@/lib/kroseg-house";
import type { Brand } from "@/lib/catalogue";

const INTRO = [
  "Outstanding quality and customer service at the heart of all that we do, we are dedicated and extremely proud to bring a new standard of premium carbon fibre rifle stocks to the world and further New Zealand’s reputation of being a world class manufacturer in the firearms industry.",
  "Leveraging off our established supply and distribution network we aim to lead the way with extensive knowledge of the industry together with significant experience in producing products that represent only the finest in firearms and accessories.",
  "We look forward to engaging with you for your requirements and feedback about what truly makes a world class rifle stock.",
] as const;

const TECHNOLOGY = [
  "Kroseg Precision bring you the new standard in carbon fibre rifle stocks. Product designed for the hunter or competitive shooter that want a lightweight, yet rigid, platform.",
  "Each stock is hand laminated with prepreg carbon including structural layers of unidirectional carbon running the length of the stock, dramatically stiffening the construction. All stocks are laid up inside CNC cut aluminium moulds and cured at high temperatures to ensure quality and consistency.",
  "We use two different types of fill inside each stock. A lightweight closed cell in the forend and butt, and a structural closed cell in the action bedding area. Using a closed cell fill is extremely important to stop oils and other moisture getting in. The choice to use two different fills ensures that we manufacture a product with optimised weight characteristics without sacrificing strength.",
  "Each stock comes with a microcell recoil pad as well as your choice of flush cups or sling studs. We can fit a bipod picatinny rail or Spartan mounts by request. We also offer a range of functional paint options, accompanied with a soft touch coating.",
] as const;

const VERTICALS = [
  { src: "/images/kroseg/vertical-1.png", alt: "Kroseg Precision stock" },
  { src: "/images/kroseg/vertical-2.png", alt: "Kroseg Precision stock" },
  { src: "/images/kroseg/vertical-3.png", alt: "Kroseg Precision stock" },
] as const;

const MODELS = [
  {
    id: "hunter",
    label: "HUNTER",
    photos: [
      { src: "/images/kroseg/hunter/hunter-rem-700-right.avif", alt: "Kroseg Precision Rem 700 Hunter Right" },
      { src: "/images/kroseg/hunter/hunter-rem-700-front-side.avif", alt: "Kroseg Precision Hunter Rem 700 Front Side" },
      { src: "/images/kroseg/hunter/hunter-rem-700-back-side.avif", alt: "Kroseg Precision Hunter Rem 700 Back Side" },
      { src: "/images/kroseg/hunter/hunter-rem-700-top-side.avif", alt: "Kroseg Precision Hunter Rem 700 Top Side" },
      { src: "/images/kroseg/hunter/hunter-rem-700-bottom.avif", alt: "Kroseg Precision Hunter Rem 700 Bottom" },
      { src: "/images/kroseg/hunter/hunter-tikka-black.avif", alt: "Kroseg Precision TIKKA HUNTER Black" },
      { src: "/images/kroseg/hunter/hunter-detail.avif", alt: "Kroseg Precision Hunter" },
    ],
  },
  {
    id: "tactical",
    label: "TACTICAL",
    photos: [
      { src: "/images/kroseg/tactical/tactical-remington-black.avif", alt: "Kroseg Precision REMINGTON TACTICAL Black" },
      { src: "/images/kroseg/tactical/tactical-tikka-black.avif", alt: "Kroseg Precision TIKKA TACTICAL Black" },
      { src: "/images/kroseg/tactical/tactical-rem-700-left-side-black.avif", alt: "Kroseg Precision Rem 700 Left Side Black" },
      { src: "/images/kroseg/tactical/tactical-rem-700-top.avif", alt: "Kroseg Precision Rem 700 Top View" },
      { src: "/images/kroseg/tactical/tactical-rem-700-bottom-black.avif", alt: "Kroseg Precision rem 700 Bottom View Black" },
      { src: "/images/kroseg/tactical/tactical-rem-700-back-side-black.avif", alt: "Kroseg Precision Rem 700 Back side Black" },
    ],
  },
  {
    id: "competition",
    label: "COMPETITION",
    photos: [
      { src: "/images/kroseg/competition/competition-remington-black.avif", alt: "Kroseg Precision REMINGTON COMPETITION Black" },
      { src: "/images/kroseg/competition/competition-tikka-side.avif", alt: "Kroseg Precision Competition Tikka Side" },
      { src: "/images/kroseg/competition/competition-tikka-front-right.avif", alt: "Kroseg Precision Competition Tikka Front Right Side" },
      { src: "/images/kroseg/competition/competition-tikka-back-side.avif", alt: "Kroseg Precision Competition Tikka Back Side" },
      { src: "/images/kroseg/competition/competition-tikka-top.avif", alt: "Kroseg Precision Competition Tikka Top" },
      { src: "/images/kroseg/competition/competition-tikka-bottom.avif", alt: "Kroseg Precision Competition Tikka Bottom" },
      { src: "/images/kroseg/competition/competition-tikka-cheek-rise-right.avif", alt: "Kroseg Precision Competition Tikka Cheek Rise Right" },
      { src: "/images/kroseg/competition/competition-tikka-cheek-riser-top-right.avif", alt: "Kroseg Precision Competition Tikka Cheek Riser Top Right" },
    ],
  },
] as const;

const ACTIONS = [
  {
    src: "/images/kroseg/logos/remington.png",
    alt: "Remington",
    caption: "Available for all Remington 700 / Clone’s",
  },
  {
    src: "/images/kroseg/logos/tikka.jpg",
    alt: "Tikka",
    caption: "Available for Tikka Hunter & T3X",
  },
  {
    src: "/images/kroseg/logos/howa.png",
    alt: "Howa",
    caption: "Available for Howa 1500 and Superlite",
  },
  {
    src: "/images/kroseg/logos/sako.png",
    alt: "Sako",
    caption: "Available for 85 and 75 III",
  },
] as const;

const QUOTE_MODELS = ["Hunter", "Tactical", "Competition"] as const;
const QUOTE_INLETS = [
  "Rem 700",
  "Rem 700 Clone",
  "Howa 1500",
  "Howa Superlite",
  "Tikka Hunter",
  "Tikka T3X",
  "Sako 85",
  "Sako 75 III",
] as const;
const QUOTE_COLOURS = ["Carbon Black", "Hybrid", "Tundra", "Forest"] as const;

function KrosegSlider({
  label,
  photos,
}: {
  label: string;
  photos: readonly { src: string; alt: string }[];
}) {
  const [index, setIndex] = useState(0);
  const count = photos.length;
  const frame = photos[index] ?? photos[0];
  if (!frame) return null;
  const step = (delta: number) => setIndex((current) => (current + delta + count) % count);

  return (
    <div className="kroseg-model-slider" role="region" aria-roledescription="carousel" aria-label={label}>
      <h3>{label}</h3>
      <div className="kroseg-slider-frame">
        <img src={frame.src} alt={frame.alt} />
        {count > 1 ? (
          <>
            <button
              type="button"
              className="kroseg-slider-arrow is-prev"
              aria-label={`Previous ${label} photo`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(-1)}
            >
              <ChevronLeft size={22} />
            </button>
            <button
              type="button"
              className="kroseg-slider-arrow is-next"
              aria-label={`Next ${label} photo`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => step(1)}
            >
              <ChevronRight size={22} />
            </button>
          </>
        ) : null}
      </div>
      <p className="kroseg-slider-count">
        {index + 1} of {count}
      </p>
    </div>
  );
}

function KrosegQuote({ brandSlug }: { brandSlug: string }) {
  const { user, loading } = useClientSession();
  const signedIn = Boolean(user?.phone_verified);
  const [model, setModel] = useState("");
  const [inlet, setInlet] = useState("");
  const [colour, setColour] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [doneId, setDoneId] = useState("");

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
          source: "kroseg-house",
          brandSlug,
          specFamily: "kroseg",
          lines: [{ name: `${model} ${inlet} ${colour}`.trim(), qty: 1 }],
          message: [`Model: ${model}`, `Inlet: ${inlet}`, `Colour: ${colour}`].join("\n"),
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
    <div className="kroseg-quote" id="quote">
      <h2>Quote</h2>
      {doneId ? (
        <p className="kroseg-quote-status" role="status">
          Quote received ({doneId.slice(0, 8).toUpperCase()}).
        </p>
      ) : (
        <form onSubmit={(event) => void submit(event)}>
          <label className="field">
            Model
            <select value={model} required onChange={(event) => setModel(event.target.value)}>
              <option value="">Choose a model</option>
              {QUOTE_MODELS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Inlet
            <select value={inlet} required onChange={(event) => setInlet(event.target.value)}>
              <option value="">Choose an inlet</option>
              {QUOTE_INLETS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Colour
            <select value={colour} required onChange={(event) => setColour(event.target.value)}>
              <option value="">Choose a colour</option>
              {QUOTE_COLOURS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          {signedIn ? null : (
            <p className="kroseg-quote-help">
              <Link href="/account">Sign in</Link> to submit.
            </p>
          )}
          {error ? (
            <p className="kroseg-quote-status" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="button red" disabled={!signedIn || loading || busy}>
            {busy ? "Sending…" : "Submit"}
          </button>
        </form>
      )}
    </div>
  );
}

export function KrosegHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, krosegHero);
  const cta = sales?.cta ?? { label: "Build on a Kroseg", href: "/customise?lock=kroseg-precision" };

  return (
    <main id="main" className={`brand-house house-kroseg fit-${brandHouseFit(brand.slug)}`}>
      <section className="brand-cinematic">
        {heroSrc ? (
          <img className="brand-cinematic-image" src={heroSrc} alt={brand.heroAlt || brand.name} fetchPriority="high" />
        ) : null}
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>Kroseg Precision</h1>
          <p>{sales?.headline ?? "Premium carbon-fibre rifle stocks from New Zealand."}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <img
          className="kroseg-emblem"
          src="/images/kroseg/kroseg-precision-emblem.avif"
          alt="Kroseg Precision emblem"
        />

        <section className="kroseg-intro" aria-label="KROSEG PRECISION">
          <h2>KROSEG PRECISION</h2>
          <div>
            {INTRO.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className="kroseg-split" aria-label="LEADING TECHNOLOGY">
          <div className="kroseg-verticals">
            {VERTICALS.map((photo) => (
              <img key={photo.src} src={photo.src} alt={photo.alt} />
            ))}
          </div>
          <div className="kroseg-copy">
            <h2>LEADING TECHNOLOGY</h2>
            {TECHNOLOGY.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className="kroseg-split" aria-label="THREE DISTINCT MODELS">
          <div>
            <h2>THREE DISTINCT MODELS</h2>
            <div className="kroseg-sliders">
              {MODELS.map((model) => (
                <KrosegSlider key={model.id} label={model.label} photos={model.photos} />
              ))}
            </div>
          </div>
          <div className="kroseg-actions-col">
            <p className="kroseg-actions-intro">Kroseg Precision is available for the following actions:</p>
            <ul className="kroseg-actions">
              {ACTIONS.map((action) => (
                <li key={action.src}>
                  <img src={action.src} alt={action.alt} />
                  <p>{action.caption}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="kroseg-split" aria-label="COLOURS AVAILABLE">
          <div>
            <h2>COLOURS AVAILABLE</h2>
            <img
              className="kroseg-colour-banner"
              src="/images/kroseg/kroseg-precision-stock-colour-hero.avif"
              alt="Kroseg Precision stock colours"
            />
          </div>
          <KrosegQuote brandSlug={brand.slug} />
        </section>
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
