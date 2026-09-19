import { Link, SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { specials } from "@/lib/catalogue";
import { usePublishedContent } from "@/lib/use-published-content";
import { HomeBuilder } from "@/components/home-builder";
import { HomeFrame } from "@/components/home-frame";
import { NewsSidebar } from "@/components/news-sidebar";
import { brandHousePhoto, HOUSE_HERO } from "@/lib/brand-house";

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
            alt="Rifle in country"
            fetchPriority="high"
            width="1600"
            height="1067"
          />
          <div className="hero-shade" />
          <div className="hero-content wrap">
            <div className="eyebrow">
              <span className="red-line" />
              {copy.heroEyebrow}
            </div>
            <h1>
              {copy.heroTitleLine1}
              {copy.heroTitleLine2 ? (
                <>
                  <br />
                  {copy.heroTitleLine2}
                </>
              ) : null}
            </h1>
            {heroLines.length ? (
              <p>
                {heroLines.map((line, index) => (
                  <span key={`${index}-${line.slice(0, 12)}`}>
                    {index > 0 ? <br /> : null}
                    {line}
                  </span>
                ))}
              </p>
            ) : null}
            <div className="actions">
              <Link className="button red" href="/customise">
                Build a rifle <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        <section id="collection" className="brand-strips home-houses" aria-label="Our brands">
          <div className="wrap">
            <header className="home-band-head">
              <div className="eyebrow">
                <span className="red-line" />
                {copy.brandsEyebrow}
              </div>
              <h2>{copy.brandsTitle}</h2>
              {copy.brandsIntro ? <p>{copy.brandsIntro}</p> : null}
            </header>
            <div className="home-houses-grid">
              {exclusive.map((brand) => {
                const photo = brandHousePhoto(brand.slug, brand.logo);
                return (
                  <article className="home-house" key={brand.slug}>
                    <Link className="home-house-card" href={`/brands/${brand.slug}`}>
                      <HomeFrame src={photo} fallback={brand.logo} alt="" width={640} height={400} />
                      <span className="home-house-copy">
                        <small>{brand.origin}</small>
                        <strong>{brand.shortName}</strong>
                      </span>
                    </Link>
                  </article>
                );
              })}
            </div>
            <p className="home-houses-more">
              <Link className="text-link" href="/brands/associated">
                Associated names <ArrowUpRight size={16} />
              </Link>
            </p>
          </div>
        </section>

        <section className="usa-home" aria-label="SA to USA pipeline">
          <div className="wrap usa-home-inner">
            <div className="usa-home-copy">
              <div className="eyebrow">
                <span className="red-line" />
                {copy.usaEyebrow}
              </div>
              <h2>{copy.usaTitle}</h2>
              <p>{copy.usaBody}</p>
              <div className="actions">
                <Link className="button red" href="/usa">
                  Open the pipeline <ArrowUpRight size={18} />
                </Link>
                <Link className="button dark" href="/customise">
                  Build a rifle <ArrowUpRight size={18} />
                </Link>
              </div>
            </div>
            <dl className="usa-home-split">
              <div>
                <dt>Fair priced</dt>
                <dd>Live USA feeds, on this site</dd>
              </div>
              <div>
                <dt>Less wait</dt>
                <dd>The only direct SA–USA sales pipeline</dd>
              </div>
            </dl>
          </div>
        </section>

        {specials.length > 0 && (
          <section className="section wrap specials-home-band" aria-label="Current specials">
            <header className="home-band-head">
              <div className="eyebrow">
                <span className="red-line" />
                Now
              </div>
              <h2>Current specials.</h2>
            </header>
            <div className="collection-grid specials-grid home-specials-grid">
              {specials.slice(0, 3).map((special, index) => (
                <Link
                  key={special.slug}
                  className="product-card special-card"
                  href={`/specials/${special.slug}`}
                >
                  <div className="product-visual home-special-photo">
                    <span className="product-index">
                      {String(index + 1).padStart(2, "0")}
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
                      <h3>{special.name}</h3>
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

        <section className="section wrap news-home">
          <NewsSidebar />
        </section>

        <section className="closing">
          <div className="wrap closing-inner">
            <div className="eyebrow">{copy.closingEyebrow}</div>
            <Link href="/customise">
              <h2>Build a rifle.</h2>
              <ArrowUpRight strokeWidth={1} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
