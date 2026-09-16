import catalogue from "../src/lib/catalogue-data.json";
import home from "../src/lib/homepage-data.json";
import usa from "../src/lib/usa-data.json";
import news from "../src/lib/news-data.json";
import { parseContent, type EditorialKind } from "../scripts/cms-schema.ts";
import { readPublished, type SeedRecord } from "../scripts/cms-store.ts";
import type { PublishedContent } from "../src/lib/published-content";
import type { Brand, CollectionItem } from "../src/lib/catalogue";
import { specials as fileSpecials } from "../src/lib/catalogue";
import { homepage as fileHomepage } from "../src/lib/homepage";
import { usa as fileUsa } from "../src/lib/usa";
import { articles as fileArticles } from "../src/lib/news";
import { salesFor } from "../src/lib/brand-sales";

/** Source fallback follows the merged editorial copy. No customer ledgers or draft seed are bundled. */
export function editorialSeeds(): SeedRecord[] {
  const groups: [EditorialKind, unknown[]][] = [
    ["brand", catalogue.brands],
    ["collection", catalogue.collection],
    ["configurator-group", (catalogue as { configuratorGroups?: unknown[] }).configuratorGroups ?? []],
    ["configurator-option", (catalogue as { configuratorOptions?: unknown[] }).configuratorOptions ?? []],
    ["article", news.articles],
    [
      "page",
      [
        { ...home, slug: "home", name: "Homepage" },
        { ...usa, slug: "usa", name: "SA–USA pipeline" },
      ],
    ],
  ];
  return groups.flatMap(([kind, items]) =>
    items.map((value) => {
      const parsed = parseContent(
        kind,
        (value as { slug: string }).slug,
        value,
      );
      return { kind, slug: parsed.slug, draft: parsed, published: parsed };
    }),
  );
}
export async function publishedContent(
  db: D1Database,
): Promise<PublishedContent> {
  const records = await readPublished(db, editorialSeeds());
  const brands = records
    .filter((r) => r.kind === "brand")
    .map((r) => {
      const brand = r.content as Brand;
      const sales = salesFor(brand.slug);
      if (!sales) return brand;
      return {
        ...brand,
        headline: sales.headline,
        description: sales.description,
        story: sales.story,
        heroImage: sales.heroImage || brand.heroImage,
        gallery: sales.gallery?.length ? sales.gallery : brand.gallery,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return {
    brands,
    exclusiveBrands: brands.filter((b) => b.relationship === "exclusive"),
    associatedBrands: brands.filter((b) => b.relationship === "associated"),
    collection: records
      .filter((r) => r.kind === "collection")
      .map((r) => r.content as CollectionItem)
      .filter((c) => brands.some((b) => b.slug === c.brandSlug)),
    articles: fileArticles,
    homepage: fileHomepage,
    usa: fileUsa,
    specials: fileSpecials,
  };
}
