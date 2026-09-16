import { env } from "cloudflare:workers";
import { readPublished } from "../scripts/cms-store.ts";
import { editorialSeeds } from "./editorial";
import { staticPublishedContent } from "../src/lib/static-published-content";
import type { Article } from "../src/lib/news";
import type { PublishedContent } from "../src/lib/published-content";

/** Files for the house. Published news comes from Operations → News. */
export async function publicPublishedContent(): Promise<PublishedContent> {
  const files = staticPublishedContent();
  try {
    const rows = await readPublished(env.DB, editorialSeeds());
    const articles = rows
      .filter((row) => row.kind === "article")
      .map((row) => row.content as Article)
      .sort((a, b) =>
        String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")),
      );
    return { ...files, articles: articles.length ? articles : files.articles };
  } catch {
    return files;
  }
}
