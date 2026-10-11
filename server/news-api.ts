/**
 * Public news (GET /api/news). Only articles staff have published in Operations → News
 * (cn_editorial_records with published_json). The file seeds in news-data.json are drafts
 * for staff and never appear here.
 */
import { env } from "cloudflare:workers";
import { readPublished } from "../scripts/cms-store.ts";
import type { Article } from "../src/lib/news";

export async function publishedArticles(db: D1Database = env.DB): Promise<Article[]> {
  const rows = await readPublished(db, []);
  return rows
    .filter((row) => row.kind === "article")
    .map((row) => row.content as Article)
    .filter((article) => article && article.slug && article.name)
    .sort((a, b) => String(b.publishedAt || "").localeCompare(String(a.publishedAt || "")));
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
