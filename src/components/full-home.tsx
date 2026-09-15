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
  const experienceLines = copy.experienceTitle.split("\n").filter((line) => line.length);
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
              {copy.heroTitleLine2}<span className="red-dot">■</span>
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
                SA-USA: Order Now <ArrowUpRight size={19} />
              </Link>
              <Link className="button red" href="/customise">
                Build your rifle <ArrowUpRight size={19} />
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
                  <span className={`home-brand-logo ${brand.logoDark ? "dark-logo" : ""}`}>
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
                      <strong className="brand-wordmark">{brand.shortName}</strong>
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
                THE FACTS
              </div>
              <h2>WHY CHOOSE US?</h2>
            </div>
          </div>
          <ul className="why-choose-grid">
            <li>
              <strong>1000</strong>
              <span>Barrels, barrelled actions & rifles approved</span>
            </li>
            <li>
              <strong>30</strong>
              <span>Days for delivery. Aiming for 14 once a steady base of import permits is approved and ready.</span>
            </li>
            <li>
              <strong>4</strong>
              <span>Year US export permit</span>
            </li>
            <li>
              <strong>3</strong>
              <span>Continents we have established presence</span>
            </li>
            <li>
              <strong>2</strong>
              <span>Dedicated FFL approved entities</span>
            </li>
            <li>
              <strong>0</strong>
              <span>
                Middlemen.
                <br />
                You deal direct with us.
              </span>
            </li>
          </ul>
        </section>

        <section className="studio-feature">
          <div className="studio-feature-inner wrap">
            <div className="studio-feature-copy">
              <div className="eyebrow light">
                <span className="red-line" />
                {copy.experienceEyebrow}
              </div>
              <h2>
                {experienceLines.map((line, index) => (
                  <span key={`${index}-${line.slice(0, 12)}`}>
                    {index > 0 ? <br /> : null}
                    {line}
                  </span>
                ))}
              </h2>
              <p>
                {copy.experienceBody1}
              </p>
              <p>
                {copy.experienceBody2}
              </p>
              <Link href="/account" className="button white">
                Sign up via the portal <ArrowUpRight size={19} />
              </Link>
            </div>
          </div>
        </section>

        {specials.length > 0 && (
          <section className="section wrap specials-home-band" aria-label="Current specials">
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
                <p>Published specials from the Custom Nation catalogue. Prices appear only when staff have set them.</p>
                <Link className="text-link" href="/specials">
                  View all current specials <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
            <div className="collection-grid specials-grid home-specials-grid">
              {specials.slice(0, 3).map((special, index) => (
                <Link key={special.slug} className="product-card special-card" href={`/specials/${special.slug}`}>
                  <div className="product-visual">
                    <span className="product-index">{String(index + 1).padStart(2, "0")} / SPECIAL</span>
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
                      <span className="product-brand-name">{special.summary || special.description}</span>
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

        <section className="section wrap usa-home-cta" aria-label="SA to USA buying">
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
              <p>
                {copy.usaBody}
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
