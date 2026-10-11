import { createIsomorphicFn } from "@tanstack/react-start";
import type { Article } from "./news";

/**
 * Published news for /news and /news/$slug. On the server it reads D1 directly; in the
 * browser it calls GET /api/news. Seed drafts in news-data.json are never shown.
 */
export const loadNewsArticles = createIsomorphicFn()
  .server(async (): Promise<Article[]> => {
    try {
      const { publishedArticles } = await import("../../server/news-api");
      return await publishedArticles();
    } catch {
      return [];
    }
  })
  .client(async (): Promise<Article[]> => {
    try {
      const response = await fetch("/api/news", { headers: { accept: "application/json" } });
      if (!response.ok) return [];
      const json = (await response.json()) as { articles?: Article[] };
      return json.articles ?? [];
    } catch {
      return [];
    }
  });
