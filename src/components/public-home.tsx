import { useState } from "react";
import { GeneralEnquiryForm } from "@/components/general-enquiry-form";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { Link, SiteFooter, SiteHeader, SiteSocials } from "@/components/site-chrome";
import { HOUSE_HERO } from "@/lib/brand-house";
import { usePublishedContent } from "@/lib/use-published-content";

export const PUBLIC_HEADLINE = "CUSTOM NATION. BUILT ON EXCELLENCE.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon.";

const PUBLIC_MANTRA = [
  "Our mantra has not changed no matter who tries to deter us: Break the market. Positively.",
  "Custom Nation is here to provide our customers with the opportunity to have their dream rifle built using the best components from the leading and most innovative manufacturers across the globe. All the products offered here are from manufacturers whose reputation and quality of work is impeccable and are trusted by leading shooting professionals and hunters worldwide.",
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

const PUBLIC_MARKET = [
  "1 Million Product SKU's. One API. The Best Price Available",
  "Custom Nation as part of The Tactical Nation, Inc has been nominated to lead an ambitious international collaboration that provides South Africa the opportunity to purchase directly from the USA. We have API keys from 19 of the largest distributors in the USA and through our collaboration with Tervory AI will launch a LIVE and up to date store front right here.",
  "All prices will factor in delivery, duties, logistics and will present a set price which we are aiming to be 15-35% cheaper at any given time.",
] as const;

const PUBLIC_MARKET_PUNCH = "NO MIDDLE ANYONE. NO PRICE GOUGING. NO MONOPOLY.";
const PUBLIC_NEWS_SLOTS = 3;
const PUBLIC_PRETORIA = "71 Louis Trichardt Street, Parktown Estates, Pretoria";

const PUBLIC_BRAND_TILES = [
  { slug: "hardy", name: "Hardy", photo: "/images/brand-photography/hardy/carbon-hunter.jpg" },
  { slug: "grayboe", name: "Grayboe", photo: "/images/brands/heroes/Grayboe.jpeg" },
  { slug: "kroseg", name: "Kroseg", photo: "/images/kroseg/kroseg-precision-stock-colour-hero.jpg" },
  { slug: "mdt", name: "MDT", photo: "/images/brands/mdt/drt/DRT-Lifestyle.webp" },
  { slug: "american-rifle-company", name: "ARC", photo: "/images/brand-heroes/american-rifle-company.jpeg" },
  { slug: "international-barrels", name: "IBI", photo: "/images/ibi/deuce-hero.jpg" },
  { slug: "voere", name: "VOERE", photo: "/images/brand-heroes/voere-rifles.jpeg" },
  { slug: "hst-mechanik", name: "HST", photo: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg" },
  { slug: "falcon-optics", name: "Falcon", photo: "/images/brand-photography/falcon/falcon-s10i-leaves-custom-nation.jpg" },
] as const;

const READY_TILES = [
  { name: "Full Rifle", href: "/customise", photo: "/images/brands/hardy/hybrid/Hardy_CASO_SamY_2024-18.jpg" },
  { name: "Barrelled Actions", href: "/go-custom/barreled-actions", photo: "/images/ibi/deuce-hero.jpg" },
  { name: "Rifle Stocks", href: "", photo: "/images/brands/heroes/Grayboe.jpeg" },
] as const;

const MARKET_PHOTO = "/images/brand-photography/grayboe/halo-field.jpg";
const CONNECT_PHOTO = "/images/brand-photography/hardy/carbon-hunter.jpg";
const PUBLIC_CONNECT =
  "Exclusive partnerships. A South African identity.";
const PUBLIC_PORTAL_NEXT = "Awaiting Flights";

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="public-section-title">
      <span className="title-rule" aria-hidden="true" />
      {children}
    </h2>
  );
}

function JourneyStages({ className }: { className?: string }) {
  return (
    <div className={className ? `public-journey-stages ${className}` : "public-journey-stages"}>
      {PUBLIC_JOURNEY_STAGES.map((stage) => (
        <div key={stage.id} className={stage.flash ? "public-stage is-flash" : "public-stage"}>
          <span className="public-stage-mark" aria-hidden="true">
            {stage.flash ? <span className="public-flash-dot" /> : null}
          </span>
          <span>{stage.label}</span>
        </div>
      ))}
    </div>
  );
}

function PartnershipTalk() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="button sage" type="button" onClick={() => setOpen(true)}>
        Talk partnerships
      </button>
      {open ? (
        <div className="public-enquiry-layer">
          <button
            className="public-enquiry-scrim"
            type="button"
            aria-label="Close enquiry"
            onClick={() => setOpen(false)}
          />
          <div
            className="public-enquiry-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="partnership-enquiry-title"
          >
            <div className="public-enquiry-head">
              <h3 id="partnership-enquiry-title">Talk partnerships</h3>
              <button className="text-link" type="button" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <GeneralEnquiryForm compact embedded defaultSubject="Partnerships" />
          </div>
        </div>
      ) : null}
    </>
  );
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
        <img src={photo} alt="" width={640} height={400} />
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
          <div className="public-hero-copy">
            <h1>
              CUSTOM NATION.
              <br />
              BUILT ON
              <br />
              EXCELLENCE.
            </h1>
            <Link className="button sage" href="/customise">
              Build a rifle
            </Link>
          </div>
        </section>

        <section className="public-section public-standard" aria-label="A shared standard">
          <SectionTitle>A SHARED STANDARD.</SectionTitle>
          <div className="public-standard-copy">
            {PUBLIC_MANTRA.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className="public-section public-brands" aria-label="Our brands">
          <SectionTitle>OUR BRANDS</SectionTitle>
          <div className="public-brand-grid">
            {PUBLIC_BRAND_TILES.map((tile) => (
              <PhotoTile
                key={tile.slug}
                name={tile.name}
                photo={tile.photo}
                href={`/brands/${tile.slug}`}
              />
            ))}
          </div>
        </section>

        <section className="public-section public-ready" aria-label="Get ready for 2027: Great Specials Now Available">
          <SectionTitle>GET READY FOR 2027: Great Specials Now Available</SectionTitle>
          <div className="public-brand-grid public-ready-grid">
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

        <section className="public-section public-journey" aria-label="The client journey">
          <div className="public-journey-copy">
            <SectionTitle>CLIENT JOURNEY</SectionTitle>
            <p>{PUBLIC_JOURNEY}</p>
            <JourneyStages />
          </div>
          <div className="public-journey-frame">
            <article className="public-portal-card" aria-label="Client portal">
              <dl className="public-portal-meta">
                <div>
                  <dt>Order number</dt>
                  <dd>CN-0001</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>Order at LAX</dd>
                </div>
              </dl>
              <JourneyStages className="public-portal-stages" />
              <dl className="public-portal-next">
                <div>
                  <dt>Next update</dt>
                  <dd>{PUBLIC_PORTAL_NEXT}</dd>
                </div>
              </dl>
            </article>
          </div>
        </section>

        <section className="public-section public-market" aria-label="A market now open">
          <div className="public-market-frame">
            <img className="public-market-photo" src={MARKET_PHOTO} alt="" width={960} height={640} />
          </div>
          <div className="public-market-inner">
            <SectionTitle>A MARKET NOW OPEN</SectionTitle>
            {PUBLIC_MARKET.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
            <p className="public-market-punch">{PUBLIC_MARKET_PUNCH}</p>
            <Link className="button sage" href="/news">
              READ MORE
            </Link>
          </div>
        </section>

        <section className="public-section public-connect" aria-label="Let’s build a connection">
          <div className="public-connect-copy">
            <SectionTitle>LETS BUILD A CONNECTION</SectionTitle>
            <p>{PUBLIC_CONNECT}</p>
            <ul className="public-connect-lines">
              <li>Brand and distribution enquiries</li>
              <li>Retail and business enquiries</li>
            </ul>
            <PartnershipTalk />
          </div>
          <div className="public-connect-frame">
            {CONNECT_PHOTO ? (
              <img className="public-connect-photo" src={CONNECT_PHOTO} alt="" width={960} height={640} />
            ) : null}
          </div>
        </section>

        {/* BEYOND THE GEAR stays off the page. */}
        <section className="public-section public-beyond" hidden aria-hidden="true" />

        <section className="public-section public-everyday" aria-label="Out there. In everyday">
          <SectionTitle>OUT THERE. IN EVERYDAY</SectionTitle>
          <div className="public-brand-grid">
            {newsSlots.map((article, index) =>
              article ? (
                <Link key={article.slug} className="home-brand-tile" href={`/news/${article.slug}`}>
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
