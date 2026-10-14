/** Coming Soon is on. Logged-out visitors see the wall on every public page, including the homepage. */
export const COMING_SOON_ONLY = true;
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
  return !isComingSoonAllowedPath(pathname);
}

/** Send logged-out visitors to the Coming Soon wall. Staff keep the real pages. */
export function publicShouldRedirect(pathname: string, staffPreview = false) {
  if (staffPreview) return false;
  if (COMING_SOON_ONLY && comingSoonWallPath(pathname)) return true;
  if (isHiddenPublicPath(pathname)) return true;
  return comingSoonShouldRedirect(pathname, false);
}

export const NEWSLETTER_SIGNUP_AVAILABLE = true;
