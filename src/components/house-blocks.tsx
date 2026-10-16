import "../styles/deferred.css";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { Link } from "@/components/site-chrome";
import { NEWSLETTER_SIGNUP_AVAILABLE } from "@/lib/coming-soon-gate";
import { asPublishedHotspotBanners, hotspotBannersFor } from "@/lib/hotspot-banner";
import srcsetManifest from "@/lib/image-srcset.json";
import { usePublishedContent } from "@/lib/use-published-content";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

type SrcVariant = { src: string; width: number; height: number; webp: string; avif?: string };
const SRCSET = srcsetManifest as Record<string, SrcVariant>;

/**
 * Shared brand-page blocks, built to Jonathan's ARC (10:2) and MDT (106:26) Figma masters.
 * Every brand page is assembled from these so they stay consistent.
 */

export type HouseImg = {
  /** null = slot built, image still to be supplied */
  src: string | null;
  alt: string;
  /** short silent loop that plays in place of the still (src stays as its poster) */
  video?: string;
  fit?: "cover" | "contain";
};

export const BRAND_NAV = [
  { slug: "hardy", label: "Hardy" },
  { slug: "grayboe", label: "Grayboe" },
  { slug: "kroseg", label: "Kroseg" },
  { slug: "mdt", label: "MDT" },
  { slug: "american-rifle-company", label: "ARC" },
  { slug: "international-barrels", label: "IBI" },
  { slug: "voere", label: "VOERE" },
  { slug: "hst-mechanik", label: "HST" },
  { slug: "falcon-optics", label: "Falcon" },
] as const;

/* ---------- media ---------- */

function LoopVideo({ src, poster, label }: { src: string; poster: string | null; label: string }) {
  return (
    <video
      ref={(el) => {
        if (!el) return;
        el.muted = true;
        el.defaultMuted = true;
        void el.play().catch(() => undefined);
      }}
      src={encodeURI(src)}
      poster={poster ? encodeURI(poster) : undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
    />
  );
}

const IMAGE_SIZES = "(max-width: 800px) 100vw, 960px";

/** Responsive picture: AVIF and WebP candidates when the build has them, lazy unless it is the first paint. */
export function ResponsiveImg({
  src,
  alt,
  eager,
  width,
  height,
  className,
  sizes,
  decorative,
}: {
  src: string;
  alt: string;
  eager?: boolean;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  decorative?: boolean;
}) {
  const variant = SRCSET[src];
  const file = variant?.src || src;
  const sizeAttr = sizes ?? IMAGE_SIZES;
  return (
    <picture className={className} aria-hidden={decorative ? true : undefined}>
      {variant?.avif ? <source type="image/avif" srcSet={variant.avif} sizes={sizeAttr} /> : null}
      {variant?.webp ? <source type="image/webp" srcSet={variant.webp} sizes={sizeAttr} /> : null}
      <img
        src={encodeURI(file)}
        alt={decorative ? "" : alt}
        width={width ?? variant?.width}
        height={height ?? variant?.height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={eager ? "high" : undefined}
      />
    </picture>
  );
}

/** A picture slot of fixed shape. Empty slots hold their space until the file arrives. */
export function HouseWell({ img, className, eager }: { img: HouseImg; className?: string; eager?: boolean }) {
  const fit = img.fit === "cover" ? "is-cover" : img.fit === "contain" ? "is-contain" : "";
  const cls = ["hb-well", fit, className ?? ""].filter(Boolean).join(" ");
  if (img.video) {
    return (
      <span className={cls}>
        <LoopVideo src={img.video} poster={img.src} label={img.alt} />
      </span>
    );
  }
  // No photo yet: show nothing rather than an empty grey box on a public page.
  if (!img.src) return null;
  return (
    <span className={cls}>
      <ResponsiveImg src={img.src} alt={img.alt} eager={eager} />
    </span>
  );
}

/**
 * Renders copy written the way the Figma sheets are written:
 * blocks split by a blank line; a short ALL-CAPS line is a subheading;
 * lines starting with "•" are a list; other lines keep their breaks.
 */
export function RichCopy({ text, className }: { text: string; className?: string }) {
  const blocks = text
    .replace(/\u200b/g, "")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return (
    <div className={className ? `hb-copy ${className}` : "hb-copy"}>
      {blocks.map((block, i) => {
        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        if (lines.every((l) => l.startsWith("•"))) {
          return (
            <ul key={i}>
              {lines.map((l) => (
                <li key={l}>{l.replace(/^•\s*/, "")}</li>
              ))}
            </ul>
          );
        }
        const firstBullet = lines.findIndex((l) => l.startsWith("•"));
        if (firstBullet > 0 && lines.slice(firstBullet).every((l) => l.startsWith("•"))) {
          /* A lead-in line followed by its list, e.g. "Available in three bolt face sizes:" */
          return (
            <div key={i} className="hb-list-group">
              {lines.slice(0, firstBullet).map((l) => (
                <p key={l} className="hb-list-lead">
                  {l}
                </p>
              ))}
              <ul>
                {lines.slice(firstBullet).map((l) => (
                  <li key={l}>{l.replace(/^•\s*/, "")}</li>
                ))}
              </ul>
            </div>
          );
        }
        if (lines.length === 1 && lines[0].length < 64 && /[A-Z]/.test(lines[0]) && lines[0] === lines[0].toUpperCase()) {
          return <h4 key={i}>{lines[0]}</h4>;
        }
        return (
          <p key={i}>
            {lines.map((l, k) => (
              <span key={k}>
                {k > 0 ? <br /> : null}
                {l}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

/** Product heading: the red "|" bar, then the name. */
export function BarHeading({ children, as: Tag = "h2", id }: { children: string; as?: "h2" | "h3"; id?: string }) {
  return (
    <Tag className="hb-bar-heading" id={id}>
      <span aria-hidden="true">|</span> {children}
    </Tag>
  );
}

/* ---------- page furniture ---------- */

export function HouseHero({
  country,
  title,
  tagline,
  cta,
  image,
}: {
  country: string;
  title: string;
  tagline: string;
  cta: { label: string; href: string };
  image: HouseImg;
}) {
  return (
    <section className="hb-hero" aria-label={title}>
      <HouseWell img={image} className="hb-hero-photo" eager />
      <div className="hb-hero-shade" aria-hidden="true" />
      <div className="hb-hero-copy">
        <p className="hb-hero-country">
          <EyebrowPipe />
          {country}
        </p>
        <h1>{title}</h1>
        <p className="hb-hero-tagline">{tagline}</p>
        <Link className="hb-button is-red" href={cta.href}>
          {cta.label}
        </Link>
      </div>
    </section>
  );
}

export function HousePageIndex({ slug, current }: { slug: string; current: string }) {
  return (
    <nav className="hb-index" aria-label="Partner brands">
      <p>CUSTOM NATION / {current.toUpperCase()}</p>
      <ul>
        {BRAND_NAV.filter((b) => b.slug !== slug).map((b) => (
          <li key={b.slug}>
            <Link href={`/brands/${b.slug}`}>{b.label}</Link>
          </li>
        ))}
        <li>
          <Link href="/news">News</Link>
        </li>
      </ul>
    </nav>
  );
}

export function HouseOverview({
  logo,
  heading,
  paragraphs,
  origin,
}: {
  logo: HouseImg & { width: number; height: number };
  heading: string;
  paragraphs: readonly string[];
  origin?: string;
}) {
  return (
    <section className="hb-overview" aria-labelledby="hb-overview-heading">
      <div className="hb-overview-head">
        {logo.src ? (
          <img className="hb-overview-logo" src={encodeURI(logo.src)} alt={logo.alt} width={logo.width} height={logo.height} />
        ) : null}
        <h2 id="hb-overview-heading">{heading}</h2>
      </div>
      <div className="hb-overview-copy">
        {paragraphs.map((p) => (
          <p key={p.slice(0, 32)}>{p}</p>
        ))}
        {origin ? <p className="hb-overview-origin">{origin}</p> : null}
      </div>
    </section>
  );
}

export function HouseButton({ href, children, tone = "sage" }: { href: string; children: string; tone?: "sage" | "outline" | "red" }) {
  return (
    <Link className={`hb-button is-${tone}`} href={href}>
      {children}
      <ArrowRight size={17} strokeWidth={1.75} aria-hidden="true" />
    </Link>
  );
}

export function OrderJourneyBand({ icon = "/images/custom-nation-precision-rifle-works.png" }: { icon?: string }) {
  return (
    <aside className="hb-journey-band" aria-label="Client portal">
      <img src={icon} alt="" width={64} height={64} loading="lazy" />
      <div>
        <p className="hb-journey-kicker">CLIENT PORTAL / ORDER JOURNEY</p>
        <p className="hb-journey-title">SIGN UP TO TRACK YOUR ORDER JOURNEY</p>
        <p>
          Already a customer? Follow your Order Journey in the client portal, with milestones and progress updates as we
          receive them.
        </p>
      </div>
      <HouseButton href="/account">Client login</HouseButton>
    </aside>
  );
}

/* ---------- interactive pieces ---------- */

export type SpecTab = { label: string; body: string | ReactNode };

export function SpecTabs({ tabs, tone = "dark", label }: { tabs: readonly SpecTab[]; tone?: "dark" | "light"; label: string }) {
  const [active, setActive] = useState(0);
  const base = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const visible = tabs.filter((t) => (typeof t.body === "string" ? t.body.trim() : t.body));
  function onKey(e: React.KeyboardEvent, i: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : -1) + visible.length) % visible.length;
    setActive(next);
    refs.current[next]?.focus();
  }
  return (
    <div className={`hb-tabs is-${tone}`}>
      <div className="hb-tablist" role="tablist" aria-label={label}>
        {visible.map((t, i) => (
          <button
            key={t.label}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-t${i}`}
            aria-selected={i === active}
            aria-controls={`${base}-p${i}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {visible.map((t, i) => (
        <div key={t.label} role="tabpanel" id={`${base}-p${i}`} aria-labelledby={`${base}-t${i}`} hidden={i !== active}>
          {typeof t.body === "string" ? <RichCopy text={t.body} /> : t.body}
        </div>
      ))}
    </div>
  );
}

export type HouseSlide = HouseImg & { caption?: string; colour?: string };

/**
 * One carousel for every brand page.
 * `overlay` puts the arrows on the photo. `strip` puts the caption and arrows in a row under it,
 * with optional colour swatches (VOERE).
 */
export function PhotoCarousel({
  slides,
  label,
  variant = "overlay",
  swatches = false,
}: {
  slides: readonly HouseSlide[];
  label: string;
  variant?: "overlay" | "strip";
  swatches?: boolean;
}) {
  const [i, setI] = useState(0);
  const n = slides.length;
  if (!n) return null;
  const go = (d: number) => setI((c) => (c + d + n) % n);
  const slide = slides[i];
  const previous = (
    <button type="button" className="hb-carousel-arrow is-prev" aria-label="Previous photo" onClick={() => go(-1)}>
      <ChevronLeft size={16} aria-hidden="true" />
    </button>
  );
  const next = (
    <button type="button" className="hb-carousel-arrow is-next" aria-label="Next photo" onClick={() => go(1)}>
      <ChevronRight size={16} aria-hidden="true" />
    </button>
  );
  return (
    <div className={`hb-carousel${variant === "strip" ? " is-strip" : ""}`} role="region" aria-roledescription="carousel" aria-label={label}>
      <div className="hb-carousel-frame">
        <HouseWell img={slide} className="hb-carousel-photo" eager={i === 0} />
        {variant === "overlay" && n > 1 ? (
          <>
            {previous}
            {next}
          </>
        ) : null}
      </div>
      {variant === "strip" ? (
        <div className="hb-carousel-controls">
          <p className="hb-carousel-caption" aria-live="polite">
            {slide.caption}
          </p>
          {n > 1 ? (
            <p className="hb-carousel-count">
              {previous}
              <span>
                {i + 1} / {n}
              </span>
              {next}
            </p>
          ) : null}
        </div>
      ) : (
        <p className="hb-carousel-count" aria-live="polite">
          {i + 1} / {n}
        </p>
      )}
      {swatches ? (
        <div className="hb-carousel-swatches" role="group" aria-label={`${label} colours`}>
          {slides.map((item, index) => (
            <button
              key={item.src ?? index}
              type="button"
              className={index === i ? "is-active" : undefined}
              aria-pressed={index === i}
              onClick={() => setI(index)}
            >
              <span className="hb-carousel-swatch">{item.src ? <ResponsiveImg src={item.src} alt="" /> : null}</span>
              <span className="hb-carousel-swatch-label">{item.colour}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function TileRow({ tiles, cols, ratio, className }: { tiles: readonly HouseImg[]; cols: number; ratio: string; className?: string }) {
  const shown = tiles.filter((t) => Boolean(t.src));
  if (!shown.length) return null;
  const square = ratio.replace(/\s/g, "") === "1/1";
  return (
    <ul
      className={["hb-tiles", `is-cols-${cols}`, square ? "is-square" : "", className ?? ""].filter(Boolean).join(" ")}
      style={{ ["--ratio" as string]: ratio }}
    >
      {shown.map((t, k) => (
        <li key={`${t.src}-${k}`}>
          <HouseWell img={t} />
        </li>
      ))}
    </ul>
  );
}

/** YouTube thumbnail that loads the player only when clicked (fast pages, no tracking until play). */
export function YouTubeCard({ id, title, shape = "wide" }: { id: string; title: string; shape?: "wide" | "tall" }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className={`hb-video is-${shape}`}>
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" width={480} height={360} />
          <span className="hb-video-play" aria-hidden="true">
            <Play size={22} fill="currentColor" />
          </span>
        </button>
      )}
    </div>
  );
}

/* ---------- closing sections ---------- */

export function HouseHotspots({ slugs }: { slugs: readonly string[] }) {
  const { hotspotBanners } = usePublishedContent();
  const published = asPublishedHotspotBanners(hotspotBanners ?? []);
  /* Page order follows the Figma master, not the global sort order. Seed pins/artwork fill any gap. */
  const banners = hotspotBannersFor(slugs, published);
  if (!banners.length) return null;
  return (
    <section className="hb-hotspots" aria-label="Featured">
      {banners.map((b) => (
        <HotspotBannerView key={b.slug} banner={b} />
      ))}
    </section>
  );
}

export function FieldGallery({ images }: { images: readonly HouseImg[] }) {
  if (!images.some((image) => Boolean(image.src))) return null;
  return (
    <section className="hb-field" aria-labelledby="hb-field-heading">
      <h2 id="hb-field-heading">IN THE FIELD ACROSS THE WORLD</h2>
      <TileRow tiles={images} cols={3} ratio="1 / 1" />
    </section>
  );
}

const NEWSLETTER_HOUSES = ["HARDY", "GRAYBOE", "KROSEG", "MDT", "ARC", "IBI", "VOERE", "HST", "FALCON"];

/** Newsletter strip v2 (Figma "Newsletter — v2", Jonathan 10 Oct 2026): ink band, 20% photo, cream sign-up card. */
export function HouseNewsletter() {
  if (!NEWSLETTER_SIGNUP_AVAILABLE) return null;
  return (
    <section className="hb-newsletter" aria-labelledby="hb-newsletter-heading">
      <ResponsiveImg
        className="hb-newsletter-bg"
        src="/images/heroes/newsletter-project-x.jpg"
        alt=""
        decorative
        sizes="100vw"
      />
      <div className="hb-newsletter-copy">
        <span className="hb-newsletter-eyebrow">STAY IN THE KNOW</span>
        <h2 id="hb-newsletter-heading">NEWSLETTER</h2>
        <p>Latest Industry News, Specials and Trends in your inbox once a week.</p>
        <p className="hb-newsletter-houses" aria-label="Our brands">
          {NEWSLETTER_HOUSES.map((h, i) => (
            <span key={h}>
              {i ? <i aria-hidden="true">·</i> : null}
              {h}
            </span>
          ))}
        </p>
      </div>
      <div className="hb-newsletter-card">
        <NewsletterSignup hideCopy />
      </div>
    </section>
  );
}

/** Two-column editorial band; media column is 720 wide on desktop. */
export function GearBand({
  tone,
  flip,
  copy,
  media,
  id,
  label,
  className,
}: {
  tone: "dark" | "white" | "light" | "split";
  flip?: boolean;
  copy: ReactNode;
  media: ReactNode;
  id?: string;
  label: string;
  className?: string;
}) {
  return (
    <section id={id} className={`hb-gear is-${tone}${flip ? " is-flip" : ""}${className ? ` ${className}` : ""}`} aria-label={label}>
      <div className="hb-gear-copy">{copy}</div>
      <div className="hb-gear-media">{media}</div>
    </section>
  );
}

/** Keeps a hash link (e.g. /brands/mdt#hnt26) landing on the right product after hydration. */
export function useHashScroll() {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
}
