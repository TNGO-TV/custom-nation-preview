import { Link, SiteHeader, SiteFooter } from "@/components/site-chrome";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { specials } from "@/lib/catalogue";
import { usePublishedContent } from "@/lib/use-published-content";
import { HomeBuilder } from "@/components/home-builder";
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
                Build this rifle <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </section>

        <div className="house-stats">
          <div className="wrap house-stats-inner">
            <div>
              <strong>{exclusive.length}</strong>
              <span>Exclusive brands</span>
            </div>
            <div>
              <strong>20–30%</strong>
              <span>Under the usual shelf</span>
            </div>
            <div>
              <strong>18 mo</strong>
              <span>The wait this line cuts</span>
            </div>
            <div>
              <strong>The house</strong>
              <span>Quotes the build</span>
            </div>
          </div>
        </div>

        <section id="collection" className="house-still-band">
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
                        width={1200}
                        height={800}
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

        <section className="section wrap usa-home-cta" aria-label="SA to USA">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="red-line" />
                {copy.usaEyebrow}
              </div>
              <h2>{copy.usaTitle}</h2>
            </div>
            <div className="section-intro">
              <p>{copy.usaBody}</p>
              <Link className="text-link" href="/usa">
                The SA → USA path <ArrowUpRight size={18} />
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
            <Link href="/customise">
              <h2>Build this rifle.</h2>
              <ArrowUpRight strokeWidth={1} />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
