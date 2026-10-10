import type { ComponentType } from "react";
import {
  BadgeCheck,
  BadgePercent,
  Files,
  Handshake,
  PlaneTakeoff,
  ShieldCheck,
  Timer,
  Users,
  Zap,
  type LucideProps,
} from "lucide-react";
import { ClientJourneyTracker } from "@/components/client-journey-tracker";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { Link, SiteFooter, SiteHeader, SiteSocials } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";
import { HOME_IMAGES, type HomeBrandSlug, type HomeImage } from "@/lib/home-images";
import { articleDate } from "@/lib/news";
import { usePublishedContent } from "@/lib/use-published-content";

export const PUBLIC_HEADLINE = "CUSTOM NATION. BUILT ON EXCELLENCE.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon.";

/* Copy: Jonathan's homepage brief, 9 Oct 2026 (verbatim; spelling fixes approved). */
const MANTRA = "Our mantra has not changed no matter who tries to deter us: Break the market. Positively.";
const INTRODUCTION =
  "Custom Nation is here to provide our customers with the opportunity to have their dream rifle built using the best components from the leading and most innovative manufacturers across the globe. All the products offered here are from manufacturers whose reputation and quality of work is impeccable and are trusted by leading shooting professionals and hunters worldwide.";

const BRAND_TILES: { slug: HomeBrandSlug; name: string; line: string }[] = [
  { slug: "hardy", name: "Hardy Rifles", line: "Precision-crafted hunting rifles." },
  { slug: "grayboe", name: "Grayboe Rifle Stocks", line: "The people’s riflestock." },
  { slug: "kroseg", name: "Kroseg Precision", line: "Carbon-fibre stocks from New Zealand." },
  { slug: "mdt", name: "MDT", line: "DRT, ACC Elite, ACC Premier GEN2, HNT26, and TIMBR CORE." },
  { slug: "american-rifle-company", name: "American Rifle Company", line: "Dispatching the competition." },
  { slug: "international-barrels", name: "IBI Precision Systems", line: "When winning matters." },
  { slug: "voere", name: "Voere Rifles", line: "Tradition. Technology." },
  { slug: "hst-mechanik", name: "HST Mechanik", line: "We don’t just talk about precision — we deliver it." },
  { slug: "falcon-optics", name: "Falcon Optical Systems", line: "Built to compete." },
];

type Point = { text: string; Icon: ComponentType<LucideProps> };

const WHY_US: Point[] = [
  { text: "Registered Firearm Dealers in South Africa", Icon: ShieldCheck },
  { text: "Approved FFL in the USA", Icon: BadgeCheck },
  { text: "1000 Import Permits registered", Icon: Files },
  { text: "4 Year US Export Permit", Icon: PlaneTakeoff },
  { text: "ZERO MIDDLE ANYONE", Icon: Handshake },
];

const SA_USA = [
  "The Custom Nation spent 18 months in pursuit of cutting out the middlemen like Easy Export and get our very own FFL registered. We did this so we are able to drive down the costs of goods and continue our pursuit of bringing this market genuinely fair pricing.",
  "We now have our own API keys straight from the USA’s biggest distributors and these feeds will soon be live on the SA – USA page where customers will be able to purchase ANY brand they wish and we will facilitate the import from start to finish.",
];

const WHAT_THIS_MEANS: Point[] = [
  { text: "15-30% lower pricing", Icon: BadgePercent },
  { text: "Rapidly better delivery times", Icon: Timer },
  { text: "The shake up needed in this industry", Icon: Zap },
  { text: "You being part of change", Icon: Users },
];

const CLIENT_JOURNEY =
  "We have implemented a complete tracking system right into your own client portal! Every order made will have a trackable journey from the USA, Europe or New Zealand to South Africa. The journey will include immediate updates as we get them so clients are kept up to date. We have also added a stage where clients can upload ALL paperwork to get your licence applications paperwork going too!";

const PUBLIC_PRETORIA = "71 Louis Trichardt Street, Parktown Estates, Pretoria";
const CN_ICON = "/images/custom-nation-precision-rifle-works.png";

function SectionTitle({ children, id }: { children: string; id?: string }) {
  return (
    <h2 className="public-section-title" id={id}>
      <span className="title-rule" aria-hidden="true" />
      {children}
    </h2>
  );
}

/** A picture slot. Until the file is supplied it renders a neutral well of the right shape. */
function ImageWell({ image, className, eager }: { image: HomeImage; className?: string; eager?: boolean }) {
  const cls = className ? `home-well ${className}` : "home-well";
  if (!image.src) return <span className={`${cls} is-empty`} role="img" aria-label={image.alt} />;
  return (
    <span className={cls}>
      <img
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
      />
    </span>
  );
}

function NewsBlock() {
  const { articles } = usePublishedContent();
  const [lead, ...rest] = articles;
  const stacked = rest.slice(0, 3);
  if (!lead) return null;
  return (
    <section className="public-section home-news" aria-labelledby="home-news-title">
      <SectionTitle id="home-news-title">IN THE NEWS</SectionTitle>
      <div className="home-news-grid">
        <Link className="home-news-lead" href={`/news/${lead.slug}`}>
          <ImageWell image={{ src: lead.image || null, alt: lead.name, width: 1600, height: 900 }} className="home-news-lead-photo" />
          <time dateTime={lead.publishedAt}>{articleDate(lead.publishedAt)}</time>
          <h3>{lead.name}</h3>
          {lead.description ? <p>{lead.description}</p> : null}
        </Link>
        <ul className="home-news-stack">
          {stacked.map((article) => (
            <li key={article.slug}>
              <Link href={`/news/${article.slug}`}>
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

export function PublicHome() {
  return (
    <div className="public-home">
      <SiteHeader overlay />
      <main id="main">
        <section className="public-hero" aria-label="Custom Nation">
          <img
            className="public-hero-image"
            src={HOUSE_HERO}
            alt="Rifle in country"
            fetchPriority="high"
            width={1600}
            height={1067}
          />
          <div className="public-hero-shade" />
          <div className="public-hero-copy">
            <h1>
              <span className="title-rule" aria-hidden="true" />
              CUSTOM NATION.
            </h1>
            <p className="public-hero-lede">Built on excellence.</p>
            <Link className="button sage" href="/customise">
              Build a rifle
            </Link>
          </div>
        </section>

        <section className="home-mantra" aria-labelledby="home-mantra-title">
          <img className="home-mantra-icon" src={CN_ICON} alt="" width={72} height={72} />
          <h2 id="home-mantra-title">{MANTRA}</h2>
          <p>{INTRODUCTION}</p>
        </section>

        <section className="public-section home-brands" aria-labelledby="home-brands-title">
          <SectionTitle id="home-brands-title">OUR BRANDS</SectionTitle>
          <ul className="home-brands-grid">
            {BRAND_TILES.map((tile) => (
              <li key={tile.slug}>
                <Link className="home-brand-card" href={`/brands/${tile.slug}`}>
                  <ImageWell image={HOME_IMAGES.brands[tile.slug]} className="home-brand-card-photo" />
                  <h3>{tile.name}</h3>
                  <p>{tile.line}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="home-why" aria-labelledby="home-why-title">
          <SectionTitle id="home-why-title">WHY US?</SectionTitle>
          <ul className="home-why-list">
            {WHY_US.map(({ text, Icon }) => (
              <li key={text}>
                <span className="home-icon is-solid" aria-hidden="true">
                  <Icon size={26} strokeWidth={1.75} />
                </span>
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="public-section home-sa-usa" aria-labelledby="home-sa-usa-title">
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

        <NewsBlock />

        <section className="public-section public-next" aria-label="Your next connection">
          <div className="public-next-inner">
            <SectionTitle>YOUR NEXT CONNECTION</SectionTitle>
            <div className="public-next-grid">
              <NewsletterSignup hideCopy />
              <div className="public-next-contact">
                <a href="tel:+27686373249">+27 68 637 3249</a>
                <a href="mailto:info@customnation.co.za">info@customnation.co.za</a>
                <address>{PUBLIC_PRETORIA}</address>
                <SiteSocials />
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
