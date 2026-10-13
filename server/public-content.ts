import { env } from "cloudflare:workers";
import { readPublished } from "../scripts/cms-store.ts";
import { editorialSeeds } from "./editorial";
import { staticPublishedContent } from "../src/lib/static-published-content";
import { asPublishedHotspotBanners, withSeedPins } from "../src/lib/hotspot-banner";
import type { Article } from "../src/lib/news";
import type { PublishedContent } from "../src/lib/published-content";

/** Files for the house. Published news comes from Operations → News. */
export async function publicPublishedContent(): Promise<PublishedContent> {
  const files = staticPublishedContent();
  try {
    const rows = await readPublished(
      env.DB,
      editorialSeeds().filter((seed) => seed.kind !== "article"),
    );
    const articles = rows
      .filter((row) => row.kind === "article")
      .map((row) => row.content as Article)
      .sort((a, b) =>
        String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")),
      );
    const hotspotBanners = withSeedPins(
      asPublishedHotspotBanners(
        rows.filter((row) => row.kind === "hotspot-banner").map((row) => row.content),
      ),
    );
    return {
      ...files,
      articles,
      hotspotBanners,
    };
  } catch {
    return { ...files, articles: [] };
  }
}
