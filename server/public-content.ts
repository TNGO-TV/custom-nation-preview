import { env } from "cloudflare:workers";
import { readPublished } from "../scripts/cms-store.ts";
import { editorialSeeds } from "./editorial";
import { loadPublishedCmsBundle } from "./cms-v2";
import { staticPublishedContent } from "../src/lib/static-published-content";
import { asPublishedHotspotBanners, withSeedPins } from "../src/lib/hotspot-banner";
import { normalizeCmsHotspotBanner, normalizeCmsSpecial } from "../src/lib/cms-normalizers";
import type { Article } from "../src/lib/news";
import type { SpecialPublic } from "../src/lib/catalogue";
import type { CmsRecord, PublishedContent } from "../src/lib/published-content";

/**
 * Real D1-backed public content loader (CMS v2).
 * Overlays published D1 documents (or drafts when signed-in staff previews with `?preview=1`)
 * cleanly over verified code defaults for every public surface:
 * Homepage, all 9 Brands, Go Custom, Specials, Hotspot banners, News, SA–USA, Legal/Static pages, and TNGO Videos.
 */
export async function publicPublishedContent(options: { previewDrafts?: boolean } = {}): Promise<PublishedContent> {
  const files = staticPublishedContent();
  try {
    const bundle = await loadPublishedCmsBundle(env.DB, options);

    // Merge legacy published editorial rows as fallback if not yet in CMS v2
    let legacyArticles: Article[] = [];
    let legacyHotspots: unknown[] = [];
    try {
      const legacyRows = await readPublished(
        env.DB,
        editorialSeeds().filter((seed) => seed.kind !== "article"),
      );
      legacyArticles = legacyRows.filter((row) => row.kind === "article").map((row) => row.content as Article);
      legacyHotspots = legacyRows.filter((row) => row.kind === "hotspot-banner").map((row) => row.content);
    } catch {
      // Legacy editorial table optional
    }

    // Deduplicate news articles (CMS v2 wins over legacy)
    const articleBySlug = new Map<string, Article>();
    for (const a of legacyArticles) if (a?.slug) articleBySlug.set(a.slug, a);
    for (const a of bundle.news) if (a?.slug) articleBySlug.set(String(a.slug), a as unknown as Article);
    const articles = [...articleBySlug.values()].sort((a, b) =>
      String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")),
    );

    // Merge brands with CMS v2 overrides
    const brands = files.brands.map((brand) => {
      const override = bundle.brands[brand.slug];
      if (!override) return brand;
      return {
        ...brand,
        ...(typeof override.name === "string" && override.name ? { name: override.name } : {}),
        ...(typeof override.headline === "string" && override.headline ? { headline: override.headline } : {}),
        ...(typeof override.description === "string" && override.description ? { description: override.description } : {}),
        ...(typeof override.heroImage === "string" && override.heroImage ? { heroImage: override.heroImage } : {}),
        ...(typeof override.heroAlt === "string" && override.heroAlt ? { heroAlt: override.heroAlt } : {}),
        ...(Array.isArray(override.story) && override.story.length ? { story: override.story.map(String) } : {}),
      };
    });

    // Merge specials (CMS v2 published specials overlay / add to static specials, converting priceZar -> priceCents)
    const specialMap = new Map<string, SpecialPublic>();
    for (const s of files.specials) if (s.slug) specialMap.set(s.slug, s);
    for (const s of bundle.specials) {
      const slug = String(s.slug || "");
      if (!slug) continue;
      const existing = specialMap.get(slug);
      specialMap.set(slug, normalizeCmsSpecial(s, existing));
    }
    const specials = [...specialMap.values()];

    // Merge hotspot banners (CMS v2 normalized + legacy)
    const hotspotRaw = bundle.hotspotBanners.length
      ? bundle.hotspotBanners.map((b, i) => normalizeCmsHotspotBanner(b, i)).filter(Boolean)
      : legacyHotspots;
    const hotspotBanners = withSeedPins(asPublishedHotspotBanners(hotspotRaw));

    return {
      ...files,
      brands,
      exclusiveBrands: brands.filter((b) => b.relationship === "exclusive"),
      associatedBrands: brands.filter((b) => b.relationship === "associated"),
      articles,
      specials,
      hotspotBanners,
      // Bundle fields are JSON.parse'd from D1, so they are JSON values.
      cmsHomepage: bundle.homepage as CmsRecord | null,
      cmsBrands: bundle.brands as Record<string, CmsRecord>,
      cmsGoCustom: bundle.goCustom as Record<string, CmsRecord>,
      cmsUsa: bundle.usa as CmsRecord | null,
      cmsPages: bundle.pages as Record<string, CmsRecord>,
      tngoVideos: bundle.tngoVideos,
      isDraftPreview: Boolean(options.previewDrafts),
    };
  } catch {
    return { ...files, articles: [], tngoVideos: [] };
  }
}
