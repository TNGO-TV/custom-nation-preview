import { usePublishedContent } from "@/lib/use-published-content";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandMedia } from "@/components/brand-editorial";
import { ProductCard } from "@/components/product-card";
import { salesFor } from "@/lib/brand-sales";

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
  const { collection } = usePublishedContent();
  const sales = salesFor(brand.slug);
  const catalogueItems = collection.filter((item) => item.brandSlug === brand.slug);
  const gallery = (brand.gallery ?? []).map((photo) => ({
    ...photo,
    caption: sales?.captionFor(photo.src, photo.caption) || photo.caption,
  }));
  const films = brand.films ?? [];
  const headline = sales?.headline ?? brand.headline;
  const description = sales?.description ?? brand.description;
  const story = sales?.story ?? brand.story;
  const collectionTitle = sales?.collectionTitle ?? brand.shortName;
  const heroCover = Boolean(brand.heroImage) && brand.heroFit === "cover";
  const heroAlt =
    brand.heroImage && sales ? sales.captionFor(brand.heroImage, brand.heroAlt) : brand.heroAlt || brand.name;

  return (
    <>
      <SiteHeader />
      <main id="main" className="brand-profile wrap">
        <section className="brand-profile-hero">
          <div className="brand-profile-copy">
            <h1>{brand.name.toUpperCase()}</h1>
            <p className="brand-introduction">{description}</p>
            {sales?.cta ? (
              <Link className="button dark" href={sales.cta.href}>
                {sales.cta.label} <ArrowUpRight size={18} />
              </Link>
            ) : null}
          </div>
          {brand.heroImage ? (
            <div className={`brand-profile-mark${brand.logoDark ? " dark-logo" : ""}${heroCover ? " has-photo" : ""}`}>
              <img className="brand-mark-photo" src={brand.heroImage} alt={heroAlt} />
            </div>
          ) : null}
        </section>

        <section id="brand-story" className="brand-story">
          <h2>{headline}</h2>
          <div>
            {story.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <BrandMedia slug={brand.slug} gallery={gallery} films={films} />

        {sales?.models.length ? (
          <section id="brand-collection" className="brand-range-section">
            <h2>{collectionTitle}</h2>
            <div className="collection-grid">
              {sales.models.map((model, index) => (
                <article
                  key={model.slug}
                  className="product-card range-product-image"
                >
                  <div className="product-visual">
                    {model.image ? (
                      <img src={model.image} alt={model.name} loading="lazy" />
                    ) : (
                      <strong className="brand-wordmark">{model.name}</strong>
                    )}
                  </div>
                  <div className="product-description">
                    <div>
                      <h3>{model.name}</h3>
                      <span className="product-brand-name">{brand.name}</span>
                    </div>
                    <span className="product-index">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                </article>
              ))}
            </div>
            {sales.cta ? (
              <div className="actions" style={{ marginTop: 32 }}>
                <Link className="button red" href={sales.cta.href}>
                  {sales.cta.label} <ArrowUpRight size={19} />
                </Link>
              </div>
            ) : null}
          </section>
        ) : catalogueItems.length ? (
          <section id="brand-collection" className="brand-range-section">
            <h2>{collectionTitle}</h2>
            <div className="collection-grid">
              {catalogueItems.map((item, index) => (
                <ProductCard item={item} index={index} key={item.slug} />
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}
