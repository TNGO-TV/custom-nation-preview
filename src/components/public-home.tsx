import type { ComponentType } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, BadgePercent, Timer, Users, Zap, type LucideProps } from "lucide-react";
import { ClientJourneyTracker } from "@/components/client-journey-tracker";
import { ResponsiveImg, HouseNewsletter } from "@/components/house-blocks";
import { HomeConfiguratorBand, HomeFeatureHotspots, HomeGoCustomBand, HomeWhyUsBand } from "@/components/home-story-bands";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { HOME_IMAGES, type HomeBrandSlug, type HomeImage } from "@/lib/home-images";
import { articleDate, articles as seedArticles, SHOW_PLACEHOLDER_NEWS, type Article } from "@/lib/news";

/**
 * Public homepage (what visitors see while the launch gate is on).
 * Built frame-for-frame from Figma "Homepage • Desktop" (345:486), 12 Oct 2026:
 * Arrival → Mantra → Our brands → Why us v2 → SA – USA → What this means → The client journey
 * → Go Custom → MDT and Grayboe hotspots → In the news → Contact invitation → Newsletter → Footer.
 */

export const PUBLIC_HEADLINE = "CUSTOM NATION. BUILT ON EXCELLENCE.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon.";

const HERO = {
  eyebrow: "A JOURNEY TO SOUTH AFRICA. 8 COUNTRIES. ONE VISION",
  lines: ["CUSTOM NATION.", "BUILT ON", "EXCELLENCE."],
  lede: "Rooted in South Africa. Connected to the world.",
  cta: "Explore our brands",
  strip: ["HARDY", "GRAYBOE", "KROSEG", "MDT", "ARC", "IBI", "VOERE", "HST", "FALCON"],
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

const SA_USA = [
  "The Custom Nation spent 18 months in pursuit of cutting out the middlemen like Easy Export and get our very own FFL registered. We did this so we are able to drive down the costs of goods and continue our pursuit of bringing this market genuinely fair pricing.",
  "We now have our own API keys straight from the USA’s biggest distributors and these feeds will soon be live on the SA – USA page where customers will be able to purchase ANY brand they wish and we will facilitate the import from start to finish.",
];

type Point = { text: string; Icon: ComponentType<LucideProps> };

const WHAT_THIS_MEANS: Point[] = [
  { text: "15-30% lower pricing", Icon: BadgePercent },
  { text: "Rapidly better delivery times", Icon: Timer },
  { text: "The shake up needed in this industry", Icon: Zap },
  { text: "You being part of change", Icon: Users },
];

const CLIENT_JOURNEY =
  "We have implemented a complete tracking system right into your own client portal! Every order made will have a trackable journey from the USA, Europe or New Zealand to South Africa. The journey will include immediate updates as we get them so clients are kept up to date. We have also added a stage where clients can upload ALL paperwork to get your licence applications paperwork going too!";

const CONTACT = {
  eyebrow: "START A CONVERSATION",
  title: ["YOUR NEXT CONNECTION", "STARTS HERE."],
  body: "A question about a partner brand, a build or an order? Tell us what you have in mind.",
  email: "sales@customnation.co.za",
  phone: "+27 68 637 3249",
  tel: "+27686373249",
} as const;

/** Figma "Karoo landscape" fill (345:502), exported from the homepage frame. */
export const HERO_PHOTO = "/images/heroes/home-hero-mountain.jpg";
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
      <ResponsiveImg
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        eager={eager}
        sizes="(max-width: 900px) 90vw, 421px"
      />
    </span>
  );
}

function sameStory(a: Article, b: Article) {
  return a.slug === b.slug || a.name.trim().toLowerCase() === b.name.trim().toLowerCase();
}

function NewsBlock({ articles }: { articles: readonly Article[] }) {
  // Figma 346:585 is one lead and three stacked cards. Published stories lead;
  // seed stories fill the empty column and stay off /news/<slug> until published.
  const published = articles.filter((article, index) => articles.findIndex((item) => sameStory(item, article)) === index);
  const fillers = (SHOW_PLACEHOLDER_NEWS ? seedArticles : []).filter((article) => !published.some((item) => sameStory(item, article)));
  const list = [...published, ...fillers].slice(0, 4);
  const [lead, ...rest] = list;
  const stacked = rest.slice(0, 3);
  const hrefFor = (article: Article) => (published.some((item) => item.slug === article.slug) ? `/news/${article.slug}` : "/news");
  if (!lead) return null;
  return (
    <section className="public-section home-news" aria-labelledby="home-news-title">
      <SectionTitle id="home-news-title">IN THE NEWS</SectionTitle>
      <div className="home-news-grid">
        <Link className="home-news-lead" href={hrefFor(lead)}>
          <ImageWell image={{ src: lead.image || null, alt: lead.name, width: 1600, height: 900 }} className="home-news-lead-photo" />
          <time dateTime={lead.publishedAt}>{articleDate(lead.publishedAt)}</time>
          <h3>{lead.name}</h3>
          {lead.description ? <p>{lead.description}</p> : null}
        </Link>
        <ul className="home-news-stack">
          {stacked.map((article) => (
            <li key={article.slug}>
              <Link href={hrefFor(article)}>
                <ImageWell image={{ src: article.image || null, alt: article.name, width: 800, height: 534 }} className="home-news-thumb" />
                <span>
                  <time dateTime={article.publishedAt}>{articleDate(article.publishedAt)}</time>
                  <h3>{article.name}</h3>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function PublicHome({ articles = [] }: { articles?: readonly Article[] }) {
  return (
    <div className="public-home hf">
      <SiteHeader overlay />
      <main id="main">
        <section className="hf-hero" aria-labelledby="hf-hero-title">
          <ResponsiveImg className="hf-hero-image" src={HERO_PHOTO} alt="Two hunters climbing a mountain ridge with their rifles" eager width={2400} height={1137} sizes="100vw" />
          <div className="hf-hero-shade" aria-hidden="true" />
          <div className="hf-hero-copy">
            <p className="hf-hero-eyebrow">{HERO.eyebrow}</p>
            <h1 id="hf-hero-title">
              {HERO.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h1>
            <p className="hf-hero-lede">{HERO.lede}</p>
            <a className="hf-hero-cta" href="#our-brands">
              {HERO.cta} <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="hf-hero-down" href="#home-mantra-title" aria-label="Scroll down">
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
        </section>
        <p className="hf-strip" aria-label={PUBLIC_BRAND_LINE}>
          {HERO.strip.join(" · ")}
        </p>

        <section className="home-mantra" aria-labelledby="home-mantra-title">
          <img className="home-mantra-icon" src={CN_ICON} alt="" width={72} height={72} />
          <h2 id="home-mantra-title">{MANTRA}</h2>
          <p>{INTRODUCTION}</p>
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

        <HomeWhyUsBand />

        <section className="public-section hf-sa-usa" aria-labelledby="home-sa-usa-title">
          <SectionTitle id="home-sa-usa-title">SA – USA</SectionTitle>
          <div className="home-two-col">
            {SA_USA.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className="public-section home-means" aria-labelledby="home-means-title">
          <SectionTitle id="home-means-title">WHAT THIS MEANS</SectionTitle>
          <ul className="home-means-list">
            {WHAT_THIS_MEANS.map(({ text, Icon }) => (
              <li key={text}>
                <span className="home-icon" aria-hidden="true">
                  <Icon size={26} strokeWidth={1.75} />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="public-section home-journey" aria-labelledby="home-journey-title">
          <SectionTitle id="home-journey-title">THE CLIENT JOURNEY</SectionTitle>
          <p className="home-journey-copy">{CLIENT_JOURNEY}</p>
          <ClientJourneyTracker />
        </section>

        <HomeConfiguratorBand />
        <HomeGoCustomBand />
        <HomeFeatureHotspots />

        <NewsBlock articles={articles} />

        <section className="hf-contact" aria-labelledby="hf-contact-title">
          <div className="hf-contact-copy">
            <p className="hf-contact-eyebrow">{CONTACT.eyebrow}</p>
            <h2 id="hf-contact-title">
              {CONTACT.title.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
            <p>{CONTACT.body}</p>
          </div>
          <dl className="hf-contact-lines">
            <div>
              <dt>WRITE TO US</dt>
              <dd>
                <a href={`mailto:${CONTACT.email}`}>
                  {CONTACT.email} <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              </dd>
            </div>
            <div>
              <dt>CALL US</dt>
              <dd>
                <a href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a>
              </dd>
            </div>
          </dl>
        </section>

        {/* Same newsletter band as the brand pages; .hb-page supplies its tokens. */}
        <div className="hb-page hf-newsletter">
          <HouseNewsletter />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
