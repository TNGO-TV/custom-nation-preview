import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandMedia } from "@/components/brand-editorial";
import { salesFor } from "@/lib/brand-sales";
import { bannedMedia } from "@/lib/banned-media";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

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
  head: ({ loaderData }) => {
    const brand = loaderData?.brand;
    const sales = brand ? salesFor(brand.slug) : undefined;
    return pageHead(
      `${brand?.name ?? "Brand"} | Custom Nation`,
      sales?.description ?? brand?.description ?? "",
      `/brands/${brand?.slug ?? ""}`,
      { index: !COMING_SOON_ONLY },
    );
  },
  component: BrandPage,
});

function BrandPage() {
  const { brand } = Route.useLoaderData();
  const sales = salesFor(brand.slug);
  const gallery = (sales?.gallery?.length ? sales.gallery : brand.gallery ?? [])
    .filter((photo) => photo.src && !bannedMedia(photo.src))
    .map((photo) => ({
      ...photo,
      caption: sales?.captionFor(photo.src, photo.caption) || photo.caption || "",
    }));
  const films = brand.films ?? [];
  const headline = sales?.headline ?? brand.headline;
  const description = sales?.description ?? brand.description;
  const story = sales?.story ?? brand.story;
  const collectionTitle = sales?.collectionTitle ?? "";
  const firstModelPhoto = sales?.models.find((model) => model.image && !bannedMedia(model.image))?.image;
  const cmsHero = brand.heroImage && !bannedMedia(brand.heroImage) && !brand.heroImage.startsWith("/images/brands/")
    ? brand.heroImage
    : undefined;
  const heroSrc = sales?.heroImage || (sales && firstModelPhoto) || cmsHero || firstModelPhoto;
  const heroAlt = heroSrc && sales ? sales.captionFor(heroSrc, brand.heroAlt) : brand.heroAlt || brand.name;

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
          {heroSrc ? (
            <div className="brand-profile-mark has-photo">
              <img className="brand-mark-photo" src={heroSrc} alt={heroAlt} />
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
              {sales.models.map((model) => (
                <article key={model.slug} className="product-card range-product-image">
                  <div className="product-visual">
                    {model.image && !bannedMedia(model.image) ? (
                      <img src={model.image} alt={model.name} loading="lazy" decoding="async" />
                    ) : (
                      <strong className="brand-wordmark">{model.name}</strong>
                    )}
                  </div>
                  <div className="product-description">
                    <div>
                      <h3>{model.name}</h3>
                      {model.line ? <p>{model.line}</p> : null}
                    </div>
                    {sales.cta ? (
                      <Link className="text-link" href={sales.cta.href}>
                        {sales.cta.label} <ArrowUpRight size={16} />
                      </Link>
                    ) : null}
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
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}
