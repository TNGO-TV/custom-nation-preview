import { Link, SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { specials } from "@/lib/catalogue";
import { usePublishedContent } from "@/lib/use-published-content";
import { HomeBuilder } from "@/components/home-builder";
import { NewsSidebar } from "@/components/news-sidebar";
import { brandHousePhoto, brandHouseFit, HOUSE_HERO } from "@/lib/brand-house";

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

        <section id="collection" className="brand-strips" aria-label="Our brands">
          <div className="wrap brand-strips-inner">
            {exclusive.map((brand) => {
              const photo = brandHousePhoto(brand.slug, brand.logo);
              const brief = brand.description.split(/(?<=\.)\s/)[0];
              const fit = brandHouseFit(brand.slug);
              return (
                <article className="brand-strip" key={brand.slug}>
                  <Link
                    className={`brand-strip-photo${fit === "cover" ? " fit-cover" : ""}`}
                    href={`/brands/${brand.slug}`}
                    tabIndex={-1}
                  >
                    <img
                      src={photo}
                      alt=""
                      width={640}
                      height={400}
                      loading="lazy"
                      decoding="async"
                    />
                  </Link>
                  <div className="brand-strip-id">
                    <small>{brand.origin}</small>
                    <p>{brief}</p>
                    {brand.logo ? (
                      <img
                        className="brand-strip-logo"
                        src={brand.logo}
                        alt={brand.name}
                        width={brand.logoWidth || 200}
                        height={brand.logoHeight || 80}
                      />
                    ) : (
                      <strong className="brand-wordmark">{brand.shortName}</strong>
                    )}
                    <Link className="button red" href={`/brands/${brand.slug}`}>
                      Meet {brand.shortName} <ArrowUpRight size={18} />
                    </Link>
                  </div>
                </article>
              );
            })}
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
            <div className="collection-grid specials-grid home-specials-grid">
              {specials.slice(0, 3).map((special, index) => (
                <Link
                  key={special.slug}
                  className="product-card special-card"
                  href={`/specials/${special.slug}`}
                >
                  <div className="product-visual">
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
