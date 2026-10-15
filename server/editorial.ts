import catalogue from "../src/lib/catalogue-data.json";
import home from "../src/lib/homepage-data.json";
import hotspots from "../src/lib/hotspot-banner-data.json";
import usa from "../src/lib/usa-data.json";
import news from "../src/lib/news-data.json";
import { parseContent, type EditorialKind } from "../scripts/cms-schema.ts";
import { type SeedRecord } from "../scripts/cms-store.ts";

/** File seeds for Operations. Public news overlays from published D1 articles. */
export function editorialSeeds(): SeedRecord[] {
  const groups: [EditorialKind, unknown[]][] = [
    ["brand", catalogue.brands],
    ["collection", catalogue.collection],
    ["configurator-group", (catalogue as { configuratorGroups?: unknown[] }).configuratorGroups ?? []],
    ["configurator-option", (catalogue as { configuratorOptions?: unknown[] }).configuratorOptions ?? []],
    ["article", news.articles],
    ["hotspot-banner", hotspots.banners ?? []],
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