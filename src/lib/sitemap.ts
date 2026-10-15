import { exclusiveBrands, specials } from "./catalogue";

const SITE = "https://customnation.co.za";
/** Revision date for static routes. Article lastmod uses publishedAt. */
export const SITEMAP_REVISION = "2026-10-15";

const STATIC_PATHS = [
  "/",
  "/about",
  "/contact",
  "/customise",
  "/usa",
  "/privacy",
  "/terms",
  "/terms-of-use",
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

/** Public sitemap. Hidden pages, Operations, account and the quote step stay out. */
export function publicSitemapXml(articles: { slug: string; publishedAt?: string; updatedAt?: string }[] = []) {
  const paths = new Map<string, string>();
  for (const path of STATIC_PATHS) paths.set(path, SITEMAP_REVISION);
  for (const brand of exclusiveBrands) paths.set(`/brands/${brand.slug}`, SITEMAP_REVISION);
  for (const special of specials) {
    if (special.slug) paths.set(`/specials/${special.slug}`, SITEMAP_REVISION);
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
