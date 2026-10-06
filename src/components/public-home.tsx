import { HOME_BRAND_TILES } from "@/components/home-brands-band";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";
import { articleDate } from "@/lib/news";
import { usePublishedContent } from "@/lib/use-published-content";

export const PUBLIC_HEADLINE = "Custom Nation. Precision rifles. South Africa.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, HST, Falcon.";

const PUBLIC_MARK = "/images/custom-nation-logo.png";

const PUBLIC_MANTRA = [
  "Our mantra has not changed no matter who tries to deter us: Break the market. Positively.",
  "Custom Nation is here to provide our customers with the opportunity to have their dream rifle built using the best components from the leading and most innovative manufacturers across the globe. All the products offered here are from manufacturers whose reputation and quality of work is impeccable and are trusted by leading shooting professionals and hunters worldwide.",
] as const;

const PUBLIC_WHY_US = [
  "Registered Firearm Dealers in South Africa",
  "Approved FFL in the USA",
  "1000 Import Permits registered",
  "4 Year US Export Permit",
  "ZERO MIDDLE ANYONE",
] as const;

const PUBLIC_SA_USA = [
  "The Custom Nation spent 18 months in pursuit of cutting out the middlemen like Easy Export and get our very own FFL registered. We did this so we are able to drive down the costs of goods and continue our pursuit of bringing this market genuinely fair pricing.",
  "We now have our own API keys straight from the USA’s biggest distirbutors and these feeds will soon be live on the SA – USA page where customers will be able to purchase ANY brand they wish and we will facilitate the import from start to finish.",
] as const;

const PUBLIC_MEANS = [
  "15-30% lower pricing",
  "Rapidly better delivery times",
  "The shake up needed in this industry",
  "You being part of change",
] as const;

const PUBLIC_JOURNEY =
  "We have implemented a complete tracking system right into your own client portal! Every order made will have a trackable journey from the USA, Europe or New Zealand to South Africa. The journey will include immediate updates as we get them so clients are kept up to date. We have also added a stage where client’s can upload ALL paperwork to get your licence applications paperwork going too!";

const PUBLIC_JOURNEY_STAGES = [
  { id: "export-permit", label: "Export Permit Approved, Phoenix, Arizona", flash: false },
  { id: "order-lax", label: "Order at LAX", flash: true },
  { id: "awaiting-flights", label: "Awaiting Flights", flash: false },
  { id: "or-tambo", label: "OR Tambo International", flash: false },
  { id: "waiting-arrival", label: "Waiting for Order Arrival", flash: false },
] as const;

const PUBLIC_NEWS_SLOTS = 3;
const PUBLIC_SA_PHOTO = "/images/brand-heroes/american-rifle-company.jpeg";
const PUBLIC_MEANS_PHOTO = "/images/brand-photography/hardy/hardy-rifle-hybrid-hero-custom-nation.jpg";
const PUBLIC_TILE_PHOTO: Record<string, string> = {
  kroseg: "/images/kroseg/kroseg-precision-stock-colour-hero.jpg",
};

function SectionTitle({ children }: { children: string }) {
  return <h2 className="public-section-title">{children}</h2>;
}

export function PublicHome() {
  const { articles } = usePublishedContent();
  const newsSlots = Array.from({ length: PUBLIC_NEWS_SLOTS }, (_, index) => articles[index] ?? null);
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
          <div className="public-hero-copy wrap">
            <h1>{PUBLIC_HEADLINE}</h1>
            <p>{PUBLIC_BRAND_LINE}</p>
            <div className="public-hero-actions">
              <Link className="button red" href="/customise">
                Build a rifle
              </Link>
              <Link className="button white" href="/brands">
                See the brands
              </Link>
            </div>
          </div>
        </section>

        <div className="public-below">
          <img
            className="public-mark"
            src={PUBLIC_MARK}
            alt="Custom Nation"
            width={360}
            height={173}
          />

          <div className="public-column">
            <div className="public-mantra">
              {PUBLIC_MANTRA.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
            </div>

            <section className="public-section public-brands" aria-label="Our brands">
              <SectionTitle>OUR BRANDS</SectionTitle>
              <div className="public-brand-grid">
                {HOME_BRAND_TILES.map((tile) => (
                  <Link
                    key={tile.slug}
                    className="home-brand-tile"
                    href={`/brands/${tile.slug}`}
                  >
                    <span className="home-brand-photo">
                      <img src={PUBLIC_TILE_PHOTO[tile.slug] ?? tile.photo} alt="" width={640} height={400} loading="lazy" />
                    </span>
                    <h3>{tile.name}</h3>
                  </Link>
                ))}
              </div>
            </section>

            <section className="public-section" aria-label="Why us">
              <SectionTitle>WHY US?</SectionTitle>
              <div className="public-cards public-cards-red">
                {PUBLIC_WHY_US.map((item) => (
                  <p key={item} className="public-card">{item}</p>
                ))}
              </div>
            </section>

            <section className="public-section public-sa" aria-label="SA to USA">
              <div className="public-sa-copy">
                <SectionTitle>SA – USA</SectionTitle>
                {PUBLIC_SA_USA.map((paragraph) => (
                  <p key={paragraph.slice(0, 24)}>{paragraph}</p>
                ))}
              </div>
              <div className="public-sa-frame">
                <img className="public-sa-photo" src={PUBLIC_SA_PHOTO} alt="" />
              </div>
            </section>

            <section
              className="public-section public-means"
              aria-label="What this means"
              style={{ "--means-photo": `url("${PUBLIC_MEANS_PHOTO}")` } as React.CSSProperties}
            >
              <SectionTitle>WHAT THIS MEANS</SectionTitle>
              <div className="public-cards public-cards-black">
                {PUBLIC_MEANS.map((item) => (
                  <p key={item} className="public-card">{item}</p>
                ))}
              </div>
            </section>

            <section className="public-section public-split" aria-label="The Client Journey">
              <div>
                <SectionTitle>THE CLIENT JOURNEY</SectionTitle>
                <p>{PUBLIC_JOURNEY}</p>
              </div>
              <div className="public-journey-stages">
                {PUBLIC_JOURNEY_STAGES.map((stage) => (
                  <div key={stage.id} className={stage.flash ? "public-stage is-flash" : "public-stage"}>
                    <span className="public-stage-mark" aria-hidden="true">
                      {stage.flash ? <span className="public-flash-dot" /> : null}
                    </span>
                    <span>{stage.label}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="public-section public-split" aria-label="In the news">
              <SectionTitle>In the news.</SectionTitle>
              <ol className="public-news-list">
                {newsSlots.map((article, index) => (
                  <li key={article?.slug ?? `empty-${index}`}>
                    {article ? (
                      <>
                        <time dateTime={article.publishedAt}>{articleDate(article.publishedAt)}</time>
                        <span>{article.name}</span>
                      </>
                    ) : null}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
