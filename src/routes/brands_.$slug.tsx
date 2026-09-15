import { usePublishedContent } from "@/lib/use-published-content";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandMedia } from "@/components/brand-editorial";
import { ProductCard } from "@/components/product-card";
import { brandPath } from "@/lib/catalogue";

export const Route = createFileRoute("/brands_/$slug")({
  loader: ({ params, context }) => {
    const brands = context.publishedContent?.brands ?? [];
    const brand = brands.find((item) => item.slug === params.slug);
    if (!brand) throw notFound();
    if (brand.relationship === "associated") {
      throw redirect({ to: "/brands/associated", hash: brand.slug });
    }
    return { brand };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.brand.name ?? "Brand"} | Custom Nation` },
      { name: "description", content: loaderData?.brand.description ?? "" },
    ],
  }),
  component: BrandPage,
});

function BrandPage() {
  const { brand } = Route.useLoaderData();
  const { collection, exclusiveBrands } = usePublishedContent();
  const items = collection.filter((item) => item.brandSlug === brand.slug);
  const gallery = brand.gallery ?? [];
  const films = brand.films ?? [];
  const related = exclusiveBrands
    .filter((item) => item.slug !== brand.slug && item.categories.some((c) => brand.categories.includes(c)))
    .slice(0, 3);
  const heroCover = Boolean(brand.heroImage) && brand.heroFit === "cover";

  return (
    <>
      <SiteHeader />
      <main id="main" className="brand-profile wrap">
        <div className="breadcrumb">
          <Link href="/brands">Our Brands</Link>
          <span>/</span>
          {brand.name}
        </div>
        <section className="brand-profile-hero">
          <div className="brand-profile-copy">
            <div className="eyebrow">
              <span className="red-line" />
              {brand.origin} / {brand.categories.join(" & ")}
            </div>
            <h1>{brand.name.toUpperCase()}</h1>
            <p className="brand-introduction">{brand.description}</p>
            <a href="#brand-collection" className="text-link">
              Explore the {brand.shortName} collection <ArrowUpRight size={18} />
            </a>
          </div>
          <div className={`brand-profile-mark${brand.logoDark ? " dark-logo" : ""}${heroCover ? " has-photo" : ""}`}>
            {brand.heroImage ? (
              <img
                className="brand-mark-photo"
                src={brand.heroImage}
                alt={brand.heroAlt || brand.name}
              />
            ) : (
              <div className="brand-slot brand-slot-hero" aria-label="Hero photograph">
                Hero photograph
              </div>
            )}
            <span>OUR BRANDS / EXCLUSIVE PARTNER</span>
          </div>
        </section>

        <nav className="brand-section-nav" aria-label="On this brand page">
          <a href="#brand-story">The manufacturer</a>
          <a href="#brand-gallery">Photography</a>
          <a href="#brand-collection">The collection</a>
          {films.some((film) => film.url) ? <a href="#brand-library">Film</a> : null}
        </nav>

        <section id="brand-story" className="brand-story">
          <div>
            <div className="eyebrow">THE MANUFACTURER</div>
            <h2>{brand.headline}</h2>
          </div>
          <div>
            {brand.story.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <dl className="brand-facts">
              <div>
                <dt>ORIGIN</dt>
                <dd>{brand.origin}</dd>
              </div>
              <div>
                <dt>SPECIALITY</dt>
                <dd>{brand.categories.join(" / ")}</dd>
              </div>
              <div>
                <dt>IN THIS COLLECTION</dt>
                <dd>
                  {items.length} {items.length === 1 ? "range" : "ranges"}
                </dd>
              </div>
            </dl>
          </div>
        </section>

        <BrandMedia gallery={gallery} films={films} />

        <section id="brand-collection" className="brand-range-section">
          <div className="directory-heading">
            <div>
              <div className="eyebrow">EXPLORE {brand.shortName.toUpperCase()}</div>
              <h2>THE COLLECTION.</h2>
            </div>
          </div>
          {items.length ? (
            <div className="collection-grid">
              {items.map((item, index) => (
                <ProductCard item={item} index={index} key={item.slug} />
              ))}
            </div>
          ) : (
            <div className="brand-slot brand-slot-collection">Collection items are added in Website content</div>
          )}
        </section>

        <div className="actions brand-specials-link">
          <Link className="button red" href="/specials">
            Current specials <ArrowUpRight size={19} />
          </Link>
        </div>

        {related.length > 0 && (
          <section className="related-makers">
            <div className="directory-heading">
              <div>
                <div className="eyebrow">CONTINUE EXPLORING</div>
                <h2>OTHER MANUFACTURERS.</h2>
              </div>
              <Link className="text-link" href="/brands/associated">
                Associated Brands <ArrowUpRight size={18} />
              </Link>
            </div>
            <div className="brand-grid">
              {related.map((item) => (
                <Link key={item.slug} className="brand-entry" href={brandPath(item.slug)}>
                  <div>
                    <small>{item.categories.join(" / ")}</small>
                    <h3>{item.name}</h3>
                  </div>
                  <ArrowUpRight size={20} />
                </Link>
              ))}
            </div>
          </section>
        )}

        <Link className="text-link brand-back" href="/brands">
          <ArrowLeft size={17} />
          Our Brands
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
