import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandMedia } from "@/components/brand-editorial";
import { salesFor } from "@/lib/brand-sales";
import { bannedMedia } from "@/lib/banned-media";
import { brandHousePhoto, modelHousePhoto } from "@/lib/brand-house";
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
      src: modelHousePhoto(photo.src, photo.src),
      caption: sales?.captionFor(photo.src, photo.caption) || photo.caption || "",
    }));
  const films = brand.films ?? [];
  const headline = sales?.headline ?? brand.headline;
  const description = sales?.description ?? brand.description;
  const story = sales?.story ?? brand.story;
  const collectionTitle = sales?.collectionTitle ?? "";
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, brand.heroImage);
  const heroAlt = brand.heroAlt || brand.name;
  const cta = sales?.cta ?? { label: "Build this rifle", href: "/customise" };

  return (
    <>
      <SiteHeader overlay />
      <main id="main" className="brand-house">
        <section className="brand-cinematic">
          {heroSrc ? (
            <img className="brand-cinematic-image" src={heroSrc} alt={heroAlt} fetchPriority="high" />
          ) : null}
          <div className="brand-cinematic-shade" />
          <div className="wrap brand-cinematic-copy">
            <p className="eyebrow">
              <span className="red-line" />
              {brand.origin}
            </p>
            <h1>{brand.name}</h1>
            <p>{description}</p>
            <Link className="button red" href={cta.href}>
              {cta.label} <ArrowUpRight size={18} />
            </Link>
          </div>
        </section>

        <div className="wrap brand-house-body">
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
                {sales.models.map((model) => {
                  const image = modelHousePhoto(model.slug, model.image);
                  return (
                    <article key={model.slug} className="product-card range-product-image">
                      <div className="product-visual">
                        {image && !bannedMedia(image) ? (
                          <img src={image} alt={model.name} loading="lazy" decoding="async" />
                        ) : (
                          <strong className="brand-wordmark">{model.name}</strong>
                        )}
                      </div>
                      <div className="product-description">
                        <div>
                          <h3>{model.name}</h3>
                          {model.line ? <p>{model.line}</p> : null}
                        </div>
                        <Link className="text-link" href={cta.href}>
                          Add to a build <ArrowUpRight size={16} />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
              <div className="actions" style={{ marginTop: 32 }}>
                <Link className="button red" href={cta.href}>
                  {cta.label} <ArrowUpRight size={19} />
                </Link>
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
