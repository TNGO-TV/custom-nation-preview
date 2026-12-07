import { exclusiveBrands, specials } from "./catalogue";
import { COMING_SOON_ONLY } from "./coming-soon-gate";
import { comingSoonSitemapXml } from "./public-seo";

const SITE = "https://customnation.co.za";
/** Revision date for static routes. Article lastmod uses publishedAt. */
export const SITEMAP_REVISION = "2026-10-26";

const STATIC_PATHS = [
  "/",
  "/about",
  "/contact",
  "/customise",
  "/usa",
  "/privacy",
  "/terms",
  "/brands",
  "/news",
  "/specials",
  "/go-custom/actions",
  "/go-custom/barrels",
  "/go-custom/barreled-actions",
];

function escapeXml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function urlEntry(path: string, lastmod: string) {
  return `  <url><loc>${SITE}${escapeXml(path)}</loc><lastmod>${escapeXml(lastmod)}</lastmod></url>`;
}

/** Public sitemap. Hidden pages, Operations, account and the quote step stay out. While Coming Soon is on, only the homepage is listed. */
export function publicSitemapXml(
  articles: { slug: string; publishedAt?: string; updatedAt?: string }[] = [],
  extraSpecials: { slug: string; updatedAt?: string }[] = [],
) {
  if (COMING_SOON_ONLY) return comingSoonSitemapXml(SITEMAP_REVISION);
  const paths = new Map<string, string>();
  for (const path of STATIC_PATHS) paths.set(path, SITEMAP_REVISION);
  for (const brand of exclusiveBrands) paths.set(`/brands/${brand.slug}`, SITEMAP_REVISION);
  for (const special of specials) {
    if (special.slug) paths.set(`/specials/${special.slug}`, SITEMAP_REVISION);
  }
  for (const special of extraSpecials) {
    if (!special.slug) continue;
    const lastmod = (special.updatedAt || SITEMAP_REVISION).slice(0, 10);
    paths.set(`/specials/${special.slug}`, lastmod);
  }
  let newsLast = SITEMAP_REVISION;
  for (const article of articles) {
    if (!article.slug) continue;
    const lastmod = (article.updatedAt || article.publishedAt || SITEMAP_REVISION).slice(0, 10);
    paths.set(`/news/${article.slug}`, lastmod);
    if (lastmod > newsLast) newsLast = lastmod;
  }
  if (articles.length) paths.set("/news", newsLast);
  const body = [...paths.entries()].map(([path, lastmod]) => urlEntry(path, lastmod)).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
