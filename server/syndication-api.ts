/**
 * News syndication endpoints for sister sites (tngo.tv, shotbonus.com, ammosync.com).
 *
 * - GET /api/syndication/news.json?partner=tngo|shotbonus|ammosync
 * - GET /api/syndication/news.xml?partner=tngo|shotbonus|ammosync (RSS 2.0)
 * Every entry carries the canonical `https://customnation.co.za/news/<slug>` link so SEO authority stays on Custom Nation.
 */
import { loadPublishedCmsBundle } from "./cms-v2.ts";

const SITE = "https://customnation.co.za";
const PARTNERS = new Set(["tngo", "shotbonus", "ammosync"]);

function escapeXml(value: string): string {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function handleSyndicationApi(path: string, request: Request, db: D1Database): Promise<Response | null> {
  if (path !== "/api/syndication/news.json" && path !== "/api/syndication/news.xml") return null;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return Response.json({ error: "Method not allowed." }, { status: 405 });
  }

  const url = new URL(request.url);
  const partner = String(url.searchParams.get("partner") || "").trim().toLowerCase();
  const bundle = await loadPublishedCmsBundle(db);

  const filtered = bundle.news
    .filter((article) => {
      if (!partner || !PARTNERS.has(partner)) return true;
      const list = Array.isArray(article.syndication) ? article.syndication.map((s) => String(s).toLowerCase()) : [];
      return list.includes(partner);
    })
    .map((article) => {
      const slug = String(article.slug || "");
      return {
        slug,
        title: String(article.name || article.title || slug),
        summary: String(article.summary || article.excerpt || ""),
        body: Array.isArray(article.body) ? article.body.map(String) : typeof article.body === "string" ? [article.body] : [],
        image: article.image ? (String(article.image).startsWith("http") ? String(article.image) : `${SITE}${String(article.image)}`) : null,
        publishedAt: String(article.publishedAt || ""),
        canonicalUrl: `${SITE}/news/${slug}`,
        syndication: Array.isArray(article.syndication) ? article.syndication : [],
      };
    });

  if (path.endsWith(".json")) {
    return Response.json(
      { source: "Custom Nation", site: SITE, partner: partner || "all", articles: filtered },
      { headers: { "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } },
    );
  }

  const itemsXml = filtered
    .map(
      (a) =>
        `  <item>\n` +
        `    <title>${escapeXml(a.title)}</title>\n` +
        `    <link>${escapeXml(a.canonicalUrl)}</link>\n` +
        `    <guid isPermaLink="true">${escapeXml(a.canonicalUrl)}</guid>\n` +
        `    <description>${escapeXml(a.summary)}</description>\n` +
        (a.publishedAt ? `    <pubDate>${escapeXml(new Date(a.publishedAt).toUTCString())}</pubDate>\n` : "") +
        `  </item>`,
    )
    .join("\n");

  const rss =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0">\n` +
    `<channel>\n` +
    `  <title>Custom Nation News${partner ? ` (${escapeXml(partner)})` : ""}</title>\n` +
    `  <link>${SITE}/news</link>\n` +
    `  <description>Latest precision rifle news, arrivals, and weekend competition roundups from Custom Nation.</description>\n` +
    `${itemsXml}\n` +
    `</channel>\n` +
    `</rss>\n`;

  return new Response(rss, {
    status: 200,
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=300" },
  });
}
