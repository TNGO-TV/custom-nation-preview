/**
 * Public news (GET /api/news). Reads published & due-scheduled CMS v2 articles plus any legacy
 * published articles in `cn_editorial_records` (deduplicated by slug; CMS v2 takes precedence).
 */
import { env } from "cloudflare:workers";
import { readPublished } from "../scripts/cms-store.ts";
import { loadPublishedCmsBundle } from "./cms-v2";
import type { Article } from "../src/lib/news";

export async function publishedArticles(db: D1Database = env.DB): Promise<Article[]> {
  const bySlug = new Map<string, Article>();
  try {
    const legacy = await readPublished(db, []);
    for (const row of legacy) {
      if (row.kind !== "article") continue;
      const article = row.content as Article;
      if (article?.slug && article?.name) bySlug.set(article.slug, article);
    }
  } catch {
    // Legacy table optional
  }
  try {
    const bundle = await loadPublishedCmsBundle(db);
    for (const raw of bundle.news) {
      const slug = String(raw.slug || "");
      const name = String(raw.name || raw.title || "");
      if (slug && name) bySlug.set(slug, { ...(raw as unknown as Article), slug, name });
    }
  } catch {
    // Fallback to legacy if CMS v2 unavailable
  }
  return [...bySlug.values()].sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));
}

export async function handleNewsApi(path: string, request: Request): Promise<Response | null> {
  if (path !== "/api/news") return null;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }
  try {
    return Response.json(
      { articles: await publishedArticles() },
      { headers: { "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" } },
    );
  } catch {
    return Response.json({ articles: [] }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
