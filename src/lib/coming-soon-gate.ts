/** Coming Soon stays ON. To reveal FullHome publicly: flip COMING_SOON_ONLY to false — CoS/Jonathan only. */
export const COMING_SOON_ONLY = true;
export const PUBLIC_CLIENT_LOGIN = true;
/** Brand pages are launched (Jonathan, 11 Oct 2026): indexable and in the sitemap, even while the homepage is Coming Soon. */
export const BRANDS_LIVE = true;
export const PUBLIC_OPERATIONS_IN_HEADER = false;

const ALLOWED_EXACT = new Set([
  "/",
  "/operations",
  "/account",
  "/privacy",
  "/terms",
  "/terms-of-use",
  "/customise",
  "/usa",
  "/calculator",
  "/specials",
  "/contact",
  "/sale",
  "/suppressors",
  "/optics",
  "/get-triggered",
  "/news",
  "/favicon.ico",
  "/favicon.svg",
  "/robots.txt",
]);
const ALLOWED_PREFIXES = [
  "/auth/",
  "/api/",
  "/operations/",
  "/account/",
  "/brands",
  "/go-custom",
  "/news/",
  "/specials",
  "/contact",
  "/images/",
  "/fonts/",
  "/videos/",
  "/__grok/",
  "/src/",
  "/@",
];
const STATIC_EXT = /\.(?:ico|svg|png|jpe?g|webp|gif|avif|css|js|mjs|map|woff2?|ttf|txt|xml|json|webmanifest|mp4)$/i;

export function isComingSoonAllowedPath(pathname: string) {
  if (!pathname || pathname === "/") return true;
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (ALLOWED_EXACT.has(path)) return true;
  if (ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix))) return true;
  if (STATIC_EXT.test(path)) return true;
  return false;
}

export function comingSoonShouldRedirect(pathname: string, staffPreview = false) {
  if (!COMING_SOON_ONLY || staffPreview) return false;
  return !isComingSoonAllowedPath(pathname);
}

export const NEWSLETTER_SIGNUP_AVAILABLE = true;
