import "../styles/deferred.css";
import { useState } from "react";
import { ArrowDown, ArrowRight } from "lucide-react";
import { HouseNewsletter } from "@/components/house-blocks";
import { HomeConfiguratorBand, HomeFeatureHotspots, HomeGoCustomBand, HomeSaUsaBand } from "@/components/home-story-bands";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { HOME_IMAGES, type HomeBrandSlug, type HomeImage } from "@/lib/home-images";
import type { Article } from "@/lib/news";
import { usePublishedContent } from "@/lib/use-published-content";
import { TngoPlayer } from "@/components/tngo-player";

/**
 * Public homepage (what visitors see while the launch gate is on).
 * Built from Figma "Homepage • Desktop — v2 (22 Oct 2026)" (614:154):
 * Arrival → Mantra → Our brands → SA–USA band (merged) → Rifle configurator → Go Custom
 * → Featured MDT → Featured Grayboe (each with its quote form) → In the news → Newsletter → Footer.
 */

const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon.";

const HERO = {
  eyebrow: "A JOURNEY TO SOUTH AFRICA. 8 COUNTRIES. ONE VISION",
  lines: ["CUSTOM NATION.", "BUILT ON", "EXCELLENCE."],
  lede: "Rooted in South Africa. Connected to the world.",
  strip: ["HARDY", "GRAYBOE", "KROSEG", "MDT", "ARC", "IBI", "VOERE", "HST", "FALCON"],
  stripRight: "Rooted in South Africa. Connected to the world.",
  searchNote: "Live US catalogue · one landed rand price · quoted into your client space",
} as const;

/* Copy: Jonathan's homepage brief, 9 Oct 2026 (verbatim; spelling fixes approved). */
const MANTRA = "Our mantra has not changed no matter who tries to deter us: Break the market. Positively.";
const INTRODUCTION =
  "Custom Nation is here to provide our customers with the opportunity to have their dream rifle built using the best components from the leading and most innovative manufacturers across the globe. All the products offered here are from manufacturers whose reputation and quality of work is impeccable and are trusted by leading shooting professionals and hunters worldwide.";

const BRAND_TILES: { slug: HomeBrandSlug; name: string }[] = [
  { slug: "hardy", name: "Hardy Rifles" },
  { slug: "grayboe", name: "Grayboe Rifle Stocks" },
  { slug: "kroseg", name: "Kroseg Precision" },
  { slug: "mdt", name: "MDT" },
  { slug: "american-rifle-company", name: "American Rifle Company" },
  { slug: "international-barrels", name: "IBI Precision Systems" },
  { slug: "voere", name: "Voere Rifles" },
  { slug: "hst-mechanik", name: "HST Mechanik" },
  { slug: "falcon-optics", name: "Falcon Optical Systems" },
];

/** Figma "Karoo landscape" fill (345:502), exported from the homepage frame. */
const HERO_PHOTO = "/images/heroes/home-hero-mountain.jpg";
const CN_ICON = "/images/custom-nation-precision-rifle-works.png";

function SectionTitle({ children, id }: { children: string; id?: string }) {
  return (
    <h2 className="public-section-title" id={id}>
      <span className="title-rule" aria-hidden="true" />
      {children}
    </h2>
  );
}

/** A picture in a fixed-shape well. Without a file it renders a neutral well of the right shape. */
function ImageWell({ image, className, eager }: { image: HomeImage; className?: string; eager?: boolean }) {
  const cls = className ? `home-well ${className}` : "home-well";
  if (!image.src) return <span className={`${cls} is-empty`} role="img" aria-label={image.alt} />;
  return (
    <span className={cls}>
      <img
        src={encodeURI(image.src)}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    </span>
  );
}

/** Hero USA search — GET /usa?q=<term>#search */
function HeroUsaSearch() {
  const [q, setQ] = useState("");
  function go() {
    const term = q.trim();
    const qs = term ? `?q=${encodeURIComponent(term)}` : "";
    window.location.href = `/usa${qs}#search`;
  }
  return (
    <form
      className="hf-hero-search"
      role="search"
      action="/usa"
      method="get"
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <label htmlFor="hf-hero-search-input" className="sr-only">
        Search anything from the USA
      </label>
      <span className="hf-hero-search-icon" aria-hidden="true">
        ⌕
      </span>
      <input
        id="hf-hero-search-input"
        className="hf-hero-search-input"
        type="search"
        name="q"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        placeholder="Search anything from the USA — brand, model or part"
        autoComplete="off"
        enterKeyHint="search"
        maxLength={80}
      />
      <button type="submit" className="hf-hero-search-button">
        Search
      </button>
    </form>
  );
}

/** Figma 346:585 / 614:492: one lead + a stack. Shows the published articles (newest first); nothing is invented when fewer than three exist. */
function NewsBlock({ articles }: { articles: readonly Article[] }) {
  const [lead, ...stacked] = articles.slice(0, 3);
  if (!lead) return null;
  const dateOf = (iso: string) =>
    new Date(iso).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" });
  return (
    <section className="public-section home-news" aria-labelledby="home-news-title">
      <SectionTitle id="home-news-title">IN THE NEWS</SectionTitle>
      <div className="home-news-grid">
        <article className="home-news-lead">
          <Link href={`/news/${lead.slug}`}>
            <ImageWell image={{ src: lead.image || null, alt: lead.name, width: 1600, height: 900 }} className="home-news-lead-photo" />
            <p>{dateOf(lead.publishedAt)}</p>
            <h3>{lead.name}</h3>
            <p>{lead.description}</p>
          </Link>
        </article>
        <div className="home-news-aside">
          {stacked.length > 0 && (
            <ul className="home-news-stack">
              {stacked.map((article) => (
                <li key={article.slug}>
                  <article>
                    <Link href={`/news/${article.slug}`}>
                      <ImageWell image={{ src: article.image || null, alt: article.name, width: 800, height: 534 }} className="home-news-thumb" />
                      <span>
                        <p>{dateOf(article.publishedAt)}</p>
                        <h3>{article.name}</h3>
                        <p>{article.description}</p>
                      </span>
                    </Link>
                  </article>
                </li>
              ))}
            </ul>
          )}
          <Link className="home-news-all hb-button is-outline" href="/news">
            All news <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function PublicHomeView({ articles = [] }: { articles?: readonly Article[] }) {
  const { cmsHomepage, tngoVideos, isDraftPreview } = usePublishedContent();
  const heroEyebrow =
    typeof cmsHomepage?.eyebrow === "string" && cmsHomepage.eyebrow.trim() ? cmsHomepage.eyebrow.trim() : HERO.eyebrow;
  const heroLines =
    Array.isArray(cmsHomepage?.lines) && cmsHomepage.lines.length > 0
      ? cmsHomepage.lines.map((line) => String(line))
      : typeof cmsHomepage?.heroTitle === "string" && cmsHomepage.heroTitle.trim()
        ? cmsHomepage.heroTitle.trim().split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
        : HERO.lines;
  const heroLede =
    typeof cmsHomepage?.lede === "string" && cmsHomepage.lede.trim() ? cmsHomepage.lede.trim() : HERO.lede;
  const heroPhoto =
    typeof cmsHomepage?.heroImage === "string" && cmsHomepage.heroImage.trim() ? cmsHomepage.heroImage.trim() : HERO_PHOTO;
  const mantraText =
    typeof cmsHomepage?.mantra === "string" && cmsHomepage.mantra.trim() ? cmsHomepage.mantra.trim() : MANTRA;
  const introText =
    typeof cmsHomepage?.introduction === "string" && cmsHomepage.introduction.trim()
      ? cmsHomepage.introduction.trim()
      : INTRODUCTION;
  const homeVideos = (tngoVideos ?? []).filter((v) => Array.isArray(v.placements) && v.placements.includes("homepage"));

  return (
    <div className="public-home hf">
      {isDraftPreview ? (
        <div
          role="status"
          style={{
            background: "#ad322c",
            color: "#fcfaf4",
            textAlign: "center",
            padding: "8px 16px",
            fontSize: "13px",
            fontWeight: 600,
          }}
        >
          Staff Draft Preview — showing unpublished CMS changes.
        </div>
      ) : null}
      <SiteHeader overlay />
      <main id="main">
        <section className="hf-hero" aria-labelledby="hf-hero-title">
          <img
            className="hf-hero-image"
            src={heroPhoto}
            alt="Two hunters climbing a mountain ridge with their rifles"
            fetchPriority="high"
            width={2400}
            height={1137}
          />
          <div className="hf-hero-shade" aria-hidden="true" />
          <div className="hf-hero-copy">
            <p className="hf-hero-eyebrow">{heroEyebrow}</p>
            <h1 id="hf-hero-title">
              {heroLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h1>
            <p className="hf-hero-lede">{heroLede}</p>
            <HeroUsaSearch />
            <p className="hf-hero-search-note">{HERO.searchNote}</p>
            <div className="hf-hero-ctas">
              <a className="hf-hero-cta is-red" href="#our-brands">
                Explore our brands <ArrowRight size={16} aria-hidden="true" />
              </a>
              <Link className="hf-hero-cta is-outline" href="/customise">
                Build your rifle <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
            <a className="hf-hero-down" href="#home-mantra-title" aria-label="Scroll down">
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
        <div className="hf-strip" aria-label={PUBLIC_BRAND_LINE}>
          <span className="hf-strip-brands">{HERO.strip.join(" · ")}</span>
          <span className="hf-strip-right">{HERO.stripRight}</span>
        </div>

        <section className="home-mantra" aria-labelledby="home-mantra-title">
          <img className="home-mantra-icon" src={CN_ICON} alt="" width={72} height={72} />
          <h2 id="home-mantra-title">{mantraText}</h2>
          <p>{introText}</p>
        </section>

        <section id="our-brands" className="public-section hf-brands" aria-labelledby="home-brands-title">
          <SectionTitle id="home-brands-title">OUR BRANDS</SectionTitle>
          <ul className="hf-brands-grid">
            {BRAND_TILES.map((tile) => (
              <li key={tile.slug}>
                <Link className="home-brand-card" href={`/brands/${tile.slug}`}>
                  <ImageWell image={HOME_IMAGES.brands[tile.slug]} className="home-brand-card-photo" />
                  <h3>{tile.name}</h3>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <HomeSaUsaBand />

        <HomeConfiguratorBand />
        <HomeGoCustomBand />
        <HomeFeatureHotspots />

        {homeVideos.map((video) => (
          <TngoPlayer key={video.slug} video={video} storeVisible={false} />
        ))}

        <NewsBlock articles={articles} />

        {/* Same newsletter band as the brand pages; .hb-page supplies its tokens. */}
        <div className="hb-page hf-newsletter">
          <HouseNewsletter />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
