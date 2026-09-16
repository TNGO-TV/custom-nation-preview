import { Link, SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { specials } from "@/lib/catalogue";
import { usePublishedContent } from "@/lib/use-published-content";
import { HomeBuilder } from "@/components/home-builder";
import { NewsSidebar } from "@/components/news-sidebar";

export function FullHome() {
  const { exclusiveBrands: exclusive, homepage: copy } = usePublishedContent();
  if (!copy) return <><SiteHeader /><main className="wrap"><h1>Page unavailable</h1></main><SiteFooter /></>;
  const heroLines = copy.heroBody.split("\n").filter((line) => line.length);
  return (
    <>
      <SiteHeader overlay />
      <main id="main">
        <section className="hero">
          <img
            className="hero-image"
            src="/images/veld-dawn.webp"
            alt="Dawn light across a South African inspired mountain landscape"
            fetchPriority="high"
            width="1672"
            height="941"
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
              <span className="red-dot">■</span>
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
              <Link className="button red" href="/brands">
                Meet our exclusive partners <ArrowUpRight size={19} />
              </Link>
              <Link className="button red" href="/usa">
                Explore SA–USA <ArrowUpRight size={19} />
              </Link>
              <Link className="button red" href="/customise">
                Custom-build service <ArrowUpRight size={19} />
              </Link>
            </div>
          </div>
        </section>

        <section id="collection" className="section wrap home-brand-directory">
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
              <p>
                {copy.brandsIntro.replace("{count}", String(exclusive.length))}
              </p>
              <Link className="text-link" href="/brands">
                Our exclusive partners <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
          <ul className="brand-grid home-brand-links">
            {exclusive.map((brand) => (
              <li key={brand.slug}>
                <Link className="brand-entry" href={`/brands/${brand.slug}`}>
                  <span
                    className={`home-brand-logo ${brand.logoDark ? "dark-logo" : ""}`}
                  >
                    {brand.logo ? (
                      <img
                        src={brand.logo}
                        alt={`${brand.name} logo`}
                        width={brand.logoWidth}
                        height={brand.logoHeight}
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <strong className="brand-wordmark">
                        {brand.shortName}
                      </strong>
                    )}
                  </span>
                  <div className="home-brand-caption">
                    <div>
                      <small>{brand.origin}</small>
                      <h3>{brand.name}</h3>
                    </div>
                    <ArrowUpRight size={20} aria-hidden="true" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="section wrap why-choose" aria-label="Why choose us">
          <div className="directory-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                TOP REASONS
              </div>
              <h2>WHY CHOOSE US?</h2>
            </div>
          </div>
          <ul className="why-choose-grid why-choose-reasons">
            <li>
              <strong>THE LATEST TRENDS</strong>
              <span>Innovation in precision shooting. New brands when they earn a place on the rifle.</span>
            </li>
            <li>
              <strong>PREMIUM QUALITY</strong>
              <span>Brands, gunsmiths and relationships that hold the work to the highest standard.</span>
            </li>
            <li>
              <strong>NO PRICE WAR</strong>
              <span>Against exorbitant pricing. Fair value and transparency. Zero compromise.</span>
            </li>
          </ul>
          <p className="why-choose-line">
            Why Custom Nation? You get it cheaper. You get premium products. You get better delivery times.
          </p>
        </section>

        <section className="section wrap stand-board" aria-label="Know where you stand">
          <div className="stand-copy">
            <div className="eyebrow">
              <span className="red-line" />
              THE TRADE
            </div>
            <h2>KNOW WHERE YOU STAND.</h2>
            <p>
              Eighteen months in a queue, or a licensed US FFL and a licensed South African company.
              Direct access. No extra dealer stack.
            </p>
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
          <section
            className="section wrap specials-home-band"
            aria-label="Current specials"
          >
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="red-line" />
                  CURRENT SPECIALS
                </div>
                <h2>
                  LIMITED
                  <br />
                  <span className="muted-heading">PACKAGES.</span>
                </h2>
              </div>
              <div className="section-intro">
                <p>Introductions from the Custom Nation catalogue.</p>
                <Link className="text-link" href="/specials">
                  View all current specials <ArrowUpRight size={18} />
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
                      <img
                        src={special.image}
                        alt={special.name}
                        loading="lazy"
                      />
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
                SA → USA
              </div>
              <h2>
                THE RULEBOOK
                <br />
                <span className="muted-heading">IS OPEN.</span>
              </h2>
            </div>
            <div className="section-intro">
              <p>
                South African customers buying straight from a licensed US FFL.
                A licensed South African company on this side. Direct access. No extra dealer stack.
              </p>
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
              <h2>LET’S TALK.</h2>
              <ArrowUpRight strokeWidth={1} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
