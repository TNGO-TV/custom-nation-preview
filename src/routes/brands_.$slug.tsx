import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { BrandHouseClose, BrandMedia } from "@/components/brand-editorial";
import { BrandProductLine } from "@/components/brand-product-line";
import { GrayboeHouse } from "@/components/grayboe-house";
import { HardyHouse } from "@/components/hardy-house";
import { IbiHouse } from "@/components/ibi-house";
import { MdtHouse } from "@/components/mdt-house";
import { salesFor } from "@/lib/brand-sales";
import { bannedMedia } from "@/lib/banned-media";
import { brandHouseFit, brandHousePhoto, modelHousePhoto, photoHouseFit } from "@/lib/brand-house";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

/** Short aliases → canonical exclusive brand slugs (no invented pages). */
const BRAND_SLUG_ALIASES: Record<string, string> = {
  arc: "american-rifle-company",
};

export const Route = createFileRoute("/brands_/$slug")({
  loader: ({ params, context }) => {
    const aliasTarget = BRAND_SLUG_ALIASES[params.slug];
    if (aliasTarget) {
      throw redirect({ to: "/brands/$slug", params: { slug: aliasTarget } });
    }
    const brands = context.publishedContent?.brands ?? [];
    const brand = brands.find((item) => item.slug === params.slug);
    if (!brand) throw notFound();
    if (brand.relationship === "associated") {
      // Associated brands page retired 2026-09-20 — archived under src/archive/associated-brands/
      throw notFound();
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
      {brand.slug === "international-barrels" ? (
        <IbiHouse brand={brand} />
      ) : brand.slug === "grayboe" ? (
        <GrayboeHouse brand={brand} />
      ) : brand.slug === "hardy" ? (
        <HardyHouse brand={brand} />
      ) : brand.slug === "mdt" ? (
        <MdtHouse brand={brand} />
      ) : (
        <main id="main" className={`brand-house house-${brand.slug} fit-${brandHouseFit(brand.slug)}`}>
          {brand.slug === "american-rifle-company" ? (
            /* Jonathan HARD: photography-first — no paragraphs, no floating headlines */
            <section className="arc-hero-band" aria-label="American Rifle Company">
              {heroSrc ? (
                <img className="arc-hero-image" src={heroSrc} alt="American Rifle Company" fetchPriority="high" />
              ) : null}
              <div className="arc-hero-shade" aria-hidden="true" />
              <div className="wrap arc-hero-copy">
                <img
                  className="arc-hero-mark"
                  src="/images/brands/american-rifle-company.png"
                  alt="American Rifle Company"
                />
                <Link className="button red" href={cta.href}>
                  {cta.label} <ArrowUpRight size={18} />
                </Link>
              </div>
            </section>
          ) : (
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
          )}

          <div className="wrap brand-house-body">
            {brand.slug !== "american-rifle-company" ? (
              <section id="brand-story" className="brand-story">
                <h2>{headline}</h2>
                <div>
                  {story.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ) : null}

            {brand.slug !== "american-rifle-company" ? (
              <BrandMedia slug={brand.slug} gallery={gallery} films={films} />
            ) : null}

            {sales?.models.length ? (
              <section id="brand-collection" className="brand-range-section">
                {brand.slug === "american-rifle-company" ? null : <h2>{collectionTitle}</h2>}
                {["american-rifle-company", "grayboe", "international-barrels", "voere"].includes(brand.slug) ? (
                  <div className="brand-photo-scroller house-photo-scroller" role="region" aria-label={collectionTitle || "Brand photography"}>
                    <div className="brand-photo-track house-photo-track">
                      {sales.models.map((model) => {
                        const image = model.image || modelHousePhoto(model.slug);
                        if (!image) return null;
                        return (
                          <figure key={model.slug} className="brand-photo-tile house-photo-tile">
                            <div className={`brand-photo-frame house-frame fit-${photoHouseFit(image)}`}>
                              <img src={image} alt={brand.slug === "american-rifle-company" ? "" : model.name} loading="lazy" decoding="async" />
                            </div>
                            {brand.slug === "american-rifle-company" ? null : <figcaption>{model.name}</figcaption>}
                          </figure>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="brand-range">
                    {sales.models.map((model) => {
                      const image = model.image || modelHousePhoto(model.slug);
                      return (
                        <article key={model.slug} className="brand-range-card">
                          <div className={`brand-range-photo house-frame fit-${image ? photoHouseFit(image) : "contain"}`}>
                            {image ? (
                              <img src={image} alt={model.name} loading="lazy" decoding="async" />
                            ) : null}
                          </div>
                          <h3>{model.name}</h3>
                          {model.line ? <p>{model.line}</p> : null}
                        </article>
                      );
                    })}
                  </div>
                )}
                <div className="brand-range-cta">
                  <Link className="button red" href={cta.href}>
                    {cta.label} <ArrowUpRight size={19} />
                  </Link>
                </div>
              </section>
            ) : null}
            <BrandProductLine brandSlug={brand.slug} />
          </div>
          <BrandHouseClose href={cta.href} />
        </main>
      )}
      <SiteFooter />
    </>
  );
}
