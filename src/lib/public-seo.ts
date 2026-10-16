import { COMING_SOON_ONLY } from "./coming-soon-gate";

export const SITE_ORIGIN = "https://customnation.co.za";

/** These stay out of the index after the Coming Soon wall comes down. */
export const HIDDEN_PATHS = [
  "/suppressors",
  "/optics",
  "/get-triggered",
  "/sale",
  "/calculator",
  "/experience",
  "/collection",
] as const;

const STAFF_DISALLOW = [
  "Disallow: /operations",
  "Disallow: /operations/",
  "Disallow: /account",
  "Disallow: /account/",
  "Disallow: /auth/",
  "Disallow: /api/",
];

function hiddenDisallowLines() {
  const lines: string[] = [];
  for (const path of HIDDEN_PATHS) {
    if (path === "/sale") {
      lines.push("# End anchor so /specials stays public.");
      lines.push("Disallow: /sale$");
    } else {
      lines.push(`Disallow: ${path}`);
    }
  }
  return lines;
}

/**
 * While Coming Soon is on, only the homepage may be crawled.
 * Shop addresses redirect to that page and are left out of the sitemap.
 * Hidden pages stay disallowed after the wall comes down.
 */
export function robotsTxt(comingSoon = COMING_SOON_ONLY) {
  const lines = ["User-agent: *"];
  if (comingSoon) {
    lines.push("# Coming Soon is on. Only the homepage is public. Shop pages stay out of the index.");
    lines.push("Allow: /$");
    lines.push("Disallow: /");
  } else {
    lines.push("Allow: /");
    lines.push("Allow: /customise");
    lines.push("Allow: /usa");
    lines.push("Allow: /privacy");
    lines.push("Allow: /brands");
    lines.push("Allow: /news");
    lines.push("Allow: /specials");
  }
  lines.push(...STAFF_DISALLOW, ...hiddenDisallowLines(), "");
  lines.push(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  if (!comingSoon) lines.push(`Sitemap: ${SITE_ORIGIN}/news-sitemap.xml`);
  lines.push("");
  return lines.join("\n");
}

/** Sitemap while the wall is up: the Coming Soon page only. */
export function comingSoonSitemapXml(lastmod = "2026-10-16") {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : "2026-10-16";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_ORIGIN}/</loc><lastmod>${safe}</lastmod></url>\n</urlset>\n`;
}

/** News sitemap while the wall is up. Article addresses are not listed. */
export function emptyNewsSitemapXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n</urlset>\n`;
}
