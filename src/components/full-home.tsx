import { Link, SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { specials } from "@/lib/catalogue";
import { usePublishedContent } from "@/lib/use-published-content";
import { HomeBuilder } from "@/components/home-builder";
import { NewsSidebar } from "@/components/news-sidebar";
import { brandHousePhoto, HOUSE_HERO } from "@/lib/brand-house";

const houseReasons = [
  {
    title: "Global brands",
    body: "Built in the USA, Europe and New Zealand. Exclusive representation in South Africa.",
  },
  {
    title: "Expert gunsmiths",
    body: "The standard is excellence without compromise. Pretoria quotes the rifle.",
  },
  {
    title: "Fair pricing",
    body: "Direct from the source. No extra dealer stack. Zero compromise on the parts.",
  },
  {
    title: "Delivered",
    body: "Global partnerships and a licensed South African company on this side.",
  },
  {
    title: "Performance",
    body: "Load development, range data and the rifle set up to shoot.",
  },
  {
    title: "Training local",
    body: "Work that stays with South African gunsmiths — not a catalogue drop-ship.",
  },
];

export function FullHome() {
  const { exclusiveBrands: exclusive, homepage: copy } = usePublishedContent();
  if (!copy)
    return (
      <>
        <SiteHeader />
        <main className="wrap">
          <h1>Page unavailable</h1>
        </main>
        <SiteFooter />
      </>
    );
  const heroLines = copy.heroBody.split("\n").filter((line) => line.length);
  return (
    <>
      <SiteHeader overlay />
      <main id="main">
        <section className="hero house-hero">
          <img
            className="hero-image"
            src={HOUSE_HERO}
            alt="Hardy rifle in the field"
            fetchPriority="high"
            width="1600"
            height="1067"
          />
          <div className="hero-shade" />
          <div className="hero-content wrap">
            <div className="eyebrow light">
              <span className="red-line" />
              {copy.heroEyebrow}
            </div>
            <h1>
              {copy.heroTitleLine1}
              <br />
              {copy.heroTitleLine2}
            </h1>
            <p>
              {heroLines.map((line, index) => (
                <span key={`${index}-${line.slice(0, 12)}`}>
                  {index > 0 ? <br /> : null}
                  {line}
                </span>
              ))}
            </p>
            <div className="actions">
              <Link className="button red" href="/customise">
                Build a rifle <ArrowUpRight size={18} />
              </Link>
              <Link className="button white" href="/brands">
                Exclusive brands <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        <section id="collection" className="section wrap house-brands">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {copy.brandsEyebrow}
              </div>
              <h2>
                {copy.brandsTitle}
                <br />
                <span className="muted-heading">{copy.brandsSubtitle}</span>
              </h2>
            </div>
            <div className="section-intro">
              <p>{copy.brandsIntro.replace("{count}", String(exclusive.length))}</p>
              <Link className="text-link" href="/brands">
                All exclusive partners <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
          <ul className="house-brand-grid">
            {exclusive.map((brand) => {
              const photo = brandHousePhoto(brand.slug, brand.logo);
              return (
                <li key={brand.slug}>
                  <Link className="house-brand-card" href={`/brands/${brand.slug}`}>
                    <span className="house-brand-photo">
                      <img
                        src={photo}
                        alt=""
                        width={640}
                        height={420}
                        loading="lazy"
                        decoding="async"
                      />
                    </span>
                    <span className="house-brand-copy">
                      <small>{brand.origin}</small>
                      <strong>{brand.name}</strong>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="section wrap why-choose house-reasons" aria-label="Why Custom Nation">
          <div className="directory-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                The house
              </div>
              <h2>Why this line.</h2>
            </div>
          </div>
          <ul className="why-choose-grid why-choose-reasons">
            {houseReasons.map((reason) => (
              <li key={reason.title}>
                <strong>{reason.title}</strong>
                <span>{reason.body}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="section wrap stand-board" aria-label="Know where you stand">
          <div className="stand-copy">
            <div className="eyebrow">
              <span className="red-line" />
              {copy.experienceEyebrow}
            </div>
            <h2>{copy.experienceTitle}</h2>
            <p>{copy.experienceBody1}</p>
          </div>
          <dl className="stand-contrast">
            <div>
              <dt>The old habit</dt>
              <dd>18-month wait</dd>
              <dd>Dealer on dealer</dd>
              <dd>Shelf price as gospel</dd>
            </div>
            <div>
              <dt>This line</dt>
              <dd>You deal with the source</dd>
              <dd>One SA company on this side</dd>
              <dd>20–30% under the usual shelf</dd>
            </div>
          </dl>
        </section>

        {specials.length > 0 && (
          <section className="section wrap specials-home-band" aria-label="Current specials">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="red-line" />
                  Current specials
                </div>
                <h2>
                  Limited
                  <br />
                  <span className="muted-heading">packages.</span>
                </h2>
              </div>
              <div className="section-intro">
                <p>Introductions from the Custom Nation catalogue.</p>
                <Link className="text-link" href="/specials">
                  View current specials <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
            <div className="collection-grid specials-grid home-specials-grid">
              {specials.slice(0, 3).map((special, index) => (
                <Link
                  key={special.slug}
                  className="product-card special-card"
                  href={`/specials/${special.slug}`}
                >
                  <div className="product-visual">
                    <span className="product-index">
                      {String(index + 1).padStart(2, "0")} / SPECIAL
                    </span>
                    <ArrowUpRight className="product-arrow" size={20} />
                    {special.image ? (
                      <img src={special.image} alt={special.name} loading="lazy" />
                    ) : (
                      <strong className="brand-wordmark">CN</strong>
                    )}
                  </div>
                  <div className="product-description">
                    <div>
                      <span className="eyebrow">Current special</span>
                      <h3>{special.name}</h3>
                      <span className="product-brand-name">
                        {special.summary || special.description}
                      </span>
                    </div>
                    <span className="round-arrow">
                      <ArrowRight size={18} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <HomeBuilder />

        <section className="section wrap usa-home-cta" aria-label="SA to USA">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {copy.usaEyebrow}
              </div>
              <h2>
                {copy.usaTitle}
                <br />
                <span className="muted-heading">{copy.usaSubtitle}</span>
              </h2>
            </div>
            <div className="section-intro">
              <p>{copy.usaBody}</p>
              <Link className="button red" href="/usa">
                Open the SA → USA path <ArrowUpRight size={19} />
              </Link>
            </div>
          </div>
        </section>

        <section className="section wrap news-home">
          <NewsSidebar />
        </section>

        <section className="closing">
          <div className="wrap closing-inner">
            <div className="eyebrow light">{copy.closingEyebrow}</div>
            <Link href="/contact">
              <h2>Let’s talk.</h2>
              <ArrowUpRight strokeWidth={1} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
