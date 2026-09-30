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
import { salesFor } from "@/lib/brand-sales";
import { brands as catalogBrands, type Brand } from "@/lib/catalogue";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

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
      throw redirect({ to: "/brands/$slug", params: { slug: aliasTarget } });
    }
    const published = context.publishedContent?.brands ?? [];
    const brand =
      published.find((item) => item.slug === params.slug) ||
      catalogBrands.find((item) => item.slug === params.slug);
    if (!brand) throw notFound();
    if (brand.relationship === "associated") {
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
  const House = HOUSES[brand.slug];
  if (!House) throw notFound();
  return (
    <>
      <SiteHeader overlay />
      <House brand={brand} />
      <SiteFooter />
    </>
  );
}
