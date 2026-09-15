import catalogue from "../src/lib/catalogue-data.json";
import home from "../src/lib/homepage-data.json";
import usa from "../src/lib/usa-data.json";
import news from "../src/lib/news-data.json";
import { parseContent, type EditorialKind } from "../scripts/cms-schema.ts";
import { readPublished, type SeedRecord } from "../scripts/cms-store.ts";
import type { PublishedContent } from "../src/lib/published-content";
import type { Brand, CollectionItem } from "../src/lib/catalogue";
import type { Article } from "../src/lib/news";
import type { SitePage } from "../src/lib/content-types";
import type { UsaPage } from "../src/lib/usa";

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
    .map((r) => r.content as Brand)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  const home = records.find((r) => r.kind === "page" && r.slug === "home")
    ?.content as SitePage | undefined;
  const usa = records.find((r) => r.kind === "page" && r.slug === "usa")
    ?.content as UsaPage | undefined;
  return {
    brands,
    exclusiveBrands: brands.filter((b) => b.relationship === "exclusive"),
    associatedBrands: brands.filter((b) => b.relationship === "associated"),
    collection: records
      .filter((r) => r.kind === "collection")
      .map((r) => r.content as CollectionItem)
      .filter((c) => brands.some((b) => b.slug === c.brandSlug)),
    articles: records
      .filter((r) => r.kind === "article")
      .map((r) => r.content as Article)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)),
    homepage: home ?? null,
    usa: usa ?? null,
  };
}
