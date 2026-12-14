/** Coming Soon is on. Logged-out visitors see the wall on every public page, including the homepage. */
export const COMING_SOON_ONLY = false;
/**
 * Workers.dev preview builds set VITE_CN_PREVIEW=1. Production builds leave it unset,
 * so this stays false and the wall stays up. Preview pages stay noindex.
 */
export const PREVIEW_SITE =
  typeof import.meta.env !== "undefined" && import.meta.env.VITE_CN_PREVIEW === "1";
/** Local screenshots only. Production builds have DEV false, so the wall stays up. */
export const DEV_SHOW_SITE =
  typeof import.meta.env !== "undefined" &&
  import.meta.env.DEV === true &&
  import.meta.env.VITE_CN_SHOW_SITE === "1";
export const PUBLIC_CLIENT_LOGIN = true;
/** Brand pages are launched (Jonathan, 11 Oct 2026): indexable and in the sitemap when the wall is off. */
export const BRANDS_LIVE = true;
export const PUBLIC_OPERATIONS_IN_HEADER = false;

/** Stay off the public site. Staff with a signed session can still open them. */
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
  "/watch/",
  "/specials",
  "/images/",
  "/fonts/",
  "/videos/",
  "/__grok/",
  "/src/",
  "/@",
];
const STATIC_EXT = /\.(?:ico|svg|png|jpe?g|webp|gif|avif|css|js|mjs|map|woff2?|ttf|txt|xml|json|webmanifest|mp4)$/i;

/** These keep working while the public site is behind the wall. */
const WALL_EXEMPT = ["/auth/", "/api/", "/operations", "/images/", "/fonts/", "/videos/", "/__grok/", "/src/", "/@"];

function normalizePath(pathname: string) {
  if (!pathname || pathname === "/") return "/";
  return pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
}

/**
 * Being built (Jonathan, 25 Nov 2026): signed-in staff see these; everyone else gets a 404.
 * Remove a path from here to launch it.
 */
export const STAFF_PREVIEW_ONLY = ["/store"] as const;

export function isStaffPreviewOnlyPath(pathname: string) {
  const path = normalizePath(pathname);
  return STAFF_PREVIEW_ONLY.some((hidden) => path === hidden || path.startsWith(`${hidden}/`));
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

/** True when a logged-out visitor on this path should be sent to the Coming Soon wall. */
export function comingSoonWallPath(pathname: string) {
  const path = normalizePath(pathname);
  if (path === "/" || path === "/favicon.ico" || path === "/favicon.svg" || path === "/robots.txt") return false;
  if (STATIC_EXT.test(path)) return false;
  if (WALL_EXEMPT.some((prefix) => path === prefix || path.startsWith(prefix))) return false;
  return true;
}

export function comingSoonShouldRedirect(pathname: string, staffPreview = false) {
  if (!COMING_SOON_ONLY || staffPreview) return false;
  if (isHiddenPublicPath(pathname)) return false;
  return !isComingSoonAllowedPath(pathname);
}

const BRAND_SLUGS = new Set([
  "hardy",
  "grayboe",
  "kroseg",
  "mdt",
  "american-rifle-company",
  "international-barrels",
  "voere",
  "hst-mechanik",
  "falcon-optics",
  "arc",
  "ibi",
  "falcon",
  "hst",
  "kroseg-precision",
]);

const EXACT_ROUTES = new Set([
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
  "/brands/international-barrels/quote",
  "/watch/archon-firearms",
]);

function isPassthroughPath(pathname: string) {
  const path = normalizePath(pathname);
  if (path === "/" || path === "/favicon.ico" || path === "/favicon.svg" || path === "/robots.txt") return true;
  if (path === "/sitemap.xml" || path === "/news-sitemap.xml" || path === "/site.webmanifest") return true;
  if (STATIC_EXT.test(path)) return true;
  return WALL_EXEMPT.some((prefix) => path === prefix || path.startsWith(prefix));
}

/** A real public route. Unknown paths are not in this set, so they 404 instead of bouncing home. */
export function isRoutedPublicPath(pathname: string) {
  const path = normalizePath(pathname);
  if (EXACT_ROUTES.has(path)) return true;
  if (path.startsWith("/news/")) return true;
  if (path.startsWith("/specials/")) return true;
  if (path === "/account" || path.startsWith("/account/")) return true;
  const brand = path.match(/^\/brands\/([^/]+)$/);
  return Boolean(brand && BRAND_SLUGS.has(brand[1]));
}

/**
 * Hidden pages and paths with no route 404.
 * Known public pages still redirect to the wall while Coming Soon is on.
 */
export function publicShouldNotFound(pathname: string, staffPreview = false) {
  if (isStaffPreviewOnlyPath(pathname)) return !staffPreview;
  if (isHiddenPublicPath(pathname)) return true;
  if (isPassthroughPath(pathname)) return false;
  return !isRoutedPublicPath(pathname);
}

/** Send logged-out visitors on a real public page to the Coming Soon wall. Hidden and unknown paths 404. */
export function publicShouldRedirect(pathname: string, staffPreview = false) {
  if (staffPreview || isHiddenPublicPath(pathname)) return false;
  if (!COMING_SOON_ONLY || !comingSoonWallPath(pathname)) return false;
  return isRoutedPublicPath(pathname);
}

export const NEWSLETTER_SIGNUP_AVAILABLE = true;
