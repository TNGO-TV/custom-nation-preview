import type { ComponentType } from "react";
import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { ArcHouse } from "@/components/arc-house";
import { FalconHouse } from "@/components/falcon-house";
import { GrayboeHouse } from "@/components/grayboe-house";
import { HardyHouse } from "@/components/hardy-house";
import { HstHouse } from "@/components/hst-house";
import { IbiHouse } from "@/components/ibi-house";
import { KrosegHouse } from "@/components/kroseg-house";
import { MdtHouse } from "@/components/mdt-house";
import { VoereHouse } from "@/components/voere-house";
import { seoForBrand } from "@/lib/brand-seo";
import { brands as catalogBrands, type Brand } from "@/lib/catalogue";
import { BRANDS_LIVE, COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { brandPageJsonLd, pageHead } from "@/lib/seo";
import { usePublishedContent } from "@/lib/use-published-content";
import { TngoPlayer } from "@/components/tngo-player";

/** Short aliases → canonical exclusive brand slugs (no invented pages). */
const BRAND_SLUG_ALIASES: Record<string, string> = {
  arc: "american-rifle-company",
  ibi: "international-barrels",
  falcon: "falcon-optics",
  hst: "hst-mechanik",
  "kroseg-precision": "kroseg",
};

const HOUSES: Record<string, ComponentType<{ brand: Brand }>> = {
  "american-rifle-company": ArcHouse,
  "falcon-optics": FalconHouse,
  grayboe: GrayboeHouse,
  hardy: HardyHouse,
  "hst-mechanik": HstHouse,
  "international-barrels": IbiHouse,
  kroseg: KrosegHouse,
  mdt: MdtHouse,
  voere: VoereHouse,
};

export const Route = createFileRoute("/brands_/$slug")({
  loader: ({ params, context }) => {
    const aliasTarget = BRAND_SLUG_ALIASES[params.slug];
    if (aliasTarget) {
      throw redirect({ to: "/brands/$slug", params: { slug: aliasTarget }, statusCode: 301 });
    }
    const published = context.publishedContent?.brands ?? [];
    const brand =
      published.find((item) => item.slug === params.slug) ||
      catalogBrands.find((item) => item.slug === params.slug);
    if (!brand) throw notFound();
    if (brand.relationship === "associated") {
      throw notFound();
    }
    const cmsBrand = context.publishedContent?.cmsBrands?.[brand.slug];
    return {
      brand,
      cmsSeoTitle: typeof cmsBrand?.seoTitle === "string" && cmsBrand.seoTitle.trim() ? cmsBrand.seoTitle.trim() : "",
      cmsSeoDescription:
        typeof cmsBrand?.seoDescription === "string" && cmsBrand.seoDescription.trim() ? cmsBrand.seoDescription.trim() : "",
    };
  },
  head: ({ loaderData }) => {
    const brand = loaderData?.brand;
    const seo = brand ? seoForBrand(brand.slug) : undefined;
    const title = loaderData?.cmsSeoTitle || seo?.title || `${brand?.name ?? "Brand"} rifles in South Africa | Custom Nation`;
    const description =
      loaderData?.cmsSeoDescription ||
      seo?.description ||
      brand?.description ||
      "Custom Nation represents this manufacturer in South Africa. Ask the house for a quote.";
    const path = `/brands/${brand?.slug ?? ""}`;
    const image = seo?.image || brand?.heroImage;
    return pageHead(title, description, path, {
      index: !COMING_SOON_ONLY && BRANDS_LIVE,
      image,
      imageAlt: seo?.imageAlt || (brand ? `${brand.name} at Custom Nation` : title),
      lcp: seo?.lcp,
      crumbs: [
        { name: "Home", path: "/" },
        { name: "Our Brands", path: "/brands" },
        { name: brand?.name ?? "Brand", path },
      ],
      // BreadcrumbList + Brand CollectionPage only — no Product schema, no prices in structured data.
      jsonLd: brand ? [brandPageJsonLd(brand, { title, description, image })] : [],
    });
  },
  component: BrandPage,
});

function BrandPage() {
  const { brand: baseBrand } = Route.useLoaderData();
  const { cmsBrands, tngoVideos } = usePublishedContent();
  const brandOverride = cmsBrands?.[baseBrand.slug];
  const brand: Brand = brandOverride
    ? {
        ...baseBrand,
        ...(typeof brandOverride.name === "string" && brandOverride.name ? { name: brandOverride.name } : {}),
        ...(typeof brandOverride.headline === "string" && brandOverride.headline ? { headline: brandOverride.headline } : {}),
        ...(typeof brandOverride.heroImage === "string" && brandOverride.heroImage ? { heroImage: brandOverride.heroImage } : {}),
        ...(typeof brandOverride.heroAlt === "string" && brandOverride.heroAlt ? { heroAlt: brandOverride.heroAlt } : {}),
        ...(typeof brandOverride.description === "string" && brandOverride.description ? { description: brandOverride.description } : {}),
        ...(Array.isArray(brandOverride.story) && brandOverride.story.length ? { story: brandOverride.story.map(String) } : {}),
      }
    : baseBrand;
  const brandVideos = (tngoVideos ?? []).filter((v) => Array.isArray(v.placements) && v.placements.includes(`brand:${brand.slug}`));
  const House = HOUSES[brand.slug];
  if (!House) throw notFound();
  return (
    <>
      <SiteHeader overlay />
      <nav className="hb-crumbs" aria-label="Breadcrumb">
        <a href="/">Home</a>
        <span aria-hidden="true">/</span>
        <a href="/brands">Our Brands</a>
        <span aria-hidden="true">/</span>
        <span>{brand.name}</span>
      </nav>
      <House brand={brand} />
      {brandVideos.map((video) => (
        <TngoPlayer key={video.slug} video={video} storeVisible={false} />
      ))}
      <SiteFooter />
    </>
  );
}
