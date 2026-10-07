import { GeneralEnquiryForm } from "@/components/general-enquiry-form";
import { HOME_BRAND_TILES } from "@/components/home-brands-band";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { Link, SiteFooter, SiteHeader, SiteSocials } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";
import { usePublishedContent } from "@/lib/use-published-content";

export const PUBLIC_HEADLINE = "Custom Nation. Precision rifles. South Africa.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, HST, Falcon.";

const PUBLIC_MARK = "/images/custom-nation-logo.png";

const PUBLIC_JOURNEY =
  "We have implemented a complete tracking system right into your own client portal! Every order made will have a trackable journey from the USA, Europe or New Zealand to South Africa. The journey will include immediate updates as we get them so clients are kept up to date. We have also added a stage where client’s can upload ALL paperwork to get your licence applications paperwork going too!";

const PUBLIC_JOURNEY_STAGES = [
  { id: "export-permit", label: "Export Permit Approved, Phoenix, Arizona", flash: false },
  { id: "order-lax", label: "Order at LAX", flash: true },
  { id: "awaiting-flights", label: "Awaiting Flights", flash: false },
  { id: "or-tambo", label: "OR Tambo International", flash: false },
  { id: "waiting-arrival", label: "Waiting for Order Arrival", flash: false },
] as const;

const PUBLIC_MARKET = [
  "1 Million Product SKU's. One API. The Best Price Available",
  "Custom Nation as part of The Tactical Nation, Inc has been nominated to lead an ambitious international collaboration that provides South Africa the opportunity to purchase directly from the USA. We have API keys from 19 of the largest distributors in the USA and through our collaboration with Tervory AI will launch a LIVE and up to date store front right here.",
  "All prices will factor in delivery, duties, logistics and will present a set price which we are aiming to be 15-35% cheaper at any given time.",
] as const;

const PUBLIC_MARKET_PUNCH = "NO MIDDLE ANYONE. NO PRICE GOUGING. NO MONOPOLY.";

const PUBLIC_NEWS_SLOTS = 3;

function photoFor(slug: string) {
  return HOME_BRAND_TILES.find((tile) => tile.slug === slug)?.photo ?? "";
}

const READY_TILES = [
  { name: "Full Rifle", href: "/customise", photo: photoFor("hardy") },
  { name: "Barrelled Actions", href: "/go-custom/barreled-actions", photo: photoFor("international-barrels") },
  { name: "Rifle Stocks", href: "", photo: photoFor("grayboe") },
] as const;

function SectionTitle({ children }: { children: string }) {
  return <h2 className="public-section-title">{children}</h2>;
}

function PhotoTile({
  name,
  photo,
  href,
}: {
  name: string;
  photo: string;
  href?: string;
}) {
  const inner = (
    <>
      <span className="home-brand-photo">
        {photo ? <img src={photo} alt="" width={640} height={400} loading="lazy" /> : null}
      </span>
      <h3>{name}</h3>
    </>
  );
  if (!href) {
    return <div className="home-brand-tile">{inner}</div>;
  }
  return (
    <Link className="home-brand-tile" href={href}>
      {inner}
    </Link>
  );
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
            <section className="public-section public-brands" aria-label="A world of know-how">
              <SectionTitle>A WORLD OF KNOW-HOW</SectionTitle>
              <div className="public-brand-grid">
                {HOME_BRAND_TILES.map((tile) => (
                  <PhotoTile
                    key={tile.slug}
                    name={tile.name}
                    photo={tile.photo}
                    href={`/brands/${tile.slug}`}
                  />
                ))}
              </div>
            </section>

            <section className="public-section public-ready" aria-label="Get ready for 2027">
              <SectionTitle>GET READY FOR 2027.</SectionTitle>
              <div className="public-brand-grid">
                {READY_TILES.map((tile) => (
                  <PhotoTile
                    key={tile.name}
                    name={tile.name}
                    photo={tile.photo}
                    href={tile.href || undefined}
                  />
                ))}
              </div>
            </section>

            <section className="public-section public-split" aria-label="The client journey">
              <div>
                <SectionTitle>CLIENT JOURNEY.</SectionTitle>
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

            <section className="public-section public-market" aria-label="A market now open">
              <SectionTitle>A MARKET NOW OPEN.</SectionTitle>
              {PUBLIC_MARKET.map((paragraph) => (
                <p key={paragraph.slice(0, 24)}>{paragraph}</p>
              ))}
              <p className="public-market-punch">{PUBLIC_MARKET_PUNCH}</p>
              <Link className="button red" href="/news">
                READ MORE
              </Link>
            </section>

            <section className="public-section public-connect" aria-label="Let’s build a connection">
              <SectionTitle>LETS BUILD A CONNECTION.</SectionTitle>
              <GeneralEnquiryForm embedded />
            </section>

            <section className="public-section public-beyond" hidden aria-hidden="true">
              <SectionTitle>BEYOND THE GEAR</SectionTitle>
            </section>

            <section className="public-section public-everyday" aria-label="Out there. In everyday">
              <SectionTitle>OUT THERE. IN EVERYDAY</SectionTitle>
              <div className="public-brand-grid">
                {newsSlots.map((article, index) =>
                  article ? (
                    <Link
                      key={article.slug}
                      className="home-brand-tile"
                      href={`/news/${article.slug}`}
                    >
                      <span className="home-brand-photo">
                        {article.image ? (
                          <img src={article.image} alt="" width={640} height={400} loading="lazy" />
                        ) : null}
                      </span>
                      <h3>{article.name}</h3>
                    </Link>
                  ) : (
                    <div key={`empty-${index}`} className="home-brand-tile is-empty" aria-hidden="true">
                      <span className="home-brand-photo" />
                    </div>
                  ),
                )}
              </div>
            </section>

            <section className="public-section public-newsletter" aria-label="Your next connection">
              <SectionTitle>YOUR NEXT CONNECTION</SectionTitle>
              <NewsletterSignup hideCopy />
              <SiteSocials />
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
