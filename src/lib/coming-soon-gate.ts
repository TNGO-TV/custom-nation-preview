/** Coming Soon is off. Turning it off does NOT change the homepage (always the Figma PublicHome). */
export const COMING_SOON_ONLY = false;
export const PUBLIC_CLIENT_LOGIN = true;
/** Brand pages are launched (Jonathan, 11 Oct 2026): indexable and in the sitemap, even while the homepage is Coming Soon. */
export const BRANDS_LIVE = true;
export const PUBLIC_OPERATIONS_IN_HEADER = false;

/** Stay off the public site after release. Staff with a signed session can still open them. */
const HIDDEN_PUBLIC = [
  "/suppressors",
  "/optics",
  "/get-triggered",
  "/sale",
  "/calculator",
  "/experience",
  "/collection",
] as const;

const ALLOWED_EXACT = new Set([
  "/",
  "/operations",
  "/account",
  "/privacy",
  "/terms",
  "/terms-of-use",
  "/customise",
  "/usa",
  "/specials",
  "/contact",
  "/about",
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
  "/images/",
  "/fonts/",
  "/videos/",
  "/__grok/",
  "/src/",
  "/@",
];
const STATIC_EXT = /\.(?:ico|svg|png|jpe?g|webp|gif|avif|css|js|mjs|map|woff2?|ttf|txt|xml|json|webmanifest|mp4)$/i;

function normalizePath(pathname: string) {
  if (!pathname || pathname === "/") return "/";
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

export function isHiddenPublicPath(pathname: string) {
  const path = normalizePath(pathname);
  return HIDDEN_PUBLIC.some((hidden) => path === hidden || path.startsWith(`${hidden}/`));
}

export function isComingSoonAllowedPath(pathname: string) {
  if (!pathname || pathname === "/") return true;
  const path = normalizePath(pathname);
  if (isHiddenPublicPath(path)) return false;
  if (ALLOWED_EXACT.has(path)) return true;
  if (ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix))) return true;
  if (STATIC_EXT.test(path)) return true;
  return false;
}

export function comingSoonShouldRedirect(pathname: string, staffPreview = false) {
  if (!COMING_SOON_ONLY || staffPreview) return false;
  return !isComingSoonAllowedPath(pathname);
}

/** Send anonymous visitors home from pages that are not part of the public site. */
export function publicShouldRedirect(pathname: string, staffPreview = false) {
  if (staffPreview) return false;
  if (isHiddenPublicPath(pathname)) return true;
  return comingSoonShouldRedirect(pathname, false);
}

export const NEWSLETTER_SIGNUP_AVAILABLE = true;
