/** Public homepage stays Coming Soon. /customise, /usa, exclusive brands and staff routes stay reachable. */
export const COMING_SOON_ONLY = true;

const ALLOWED_EXACT = new Set([
  "/",
  "/operations",
  "/privacy",
  "/customise",
  "/usa",
  "/brands",
  "/brands/associated",
  "/brands/american-rifle-company",
  "/brands/hardy",
  "/brands/grayboe",
  "/brands/international-barrels",
  "/brands/voere",
  "/brands/hst-mechanik",
  "/brands/falcon-optics",
  "/favicon.ico",
  "/favicon.svg",
  "/robots.txt",
]);
const ALLOWED_PREFIXES = ["/auth/", "/api/", "/operations/", "/images/", "/fonts/", "/videos/", "/__grok/", "/src/", "/@"];
const STATIC_EXT = /\.(?:ico|svg|png|jpe?g|webp|gif|avif|css|js|mjs|map|woff2?|ttf|txt|xml|json|webmanifest|mp4)$/i;

export function isComingSoonAllowedPath(pathname: string) {
  if (!pathname || pathname === "/") return true;
  const path = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  if (ALLOWED_EXACT.has(path)) return true;
  if (ALLOWED_PREFIXES.some((prefix) => path.startsWith(prefix))) return true;
  if (STATIC_EXT.test(path)) return true;
  return false;
}

export function comingSoonShouldRedirect(pathname: string) {
  if (!COMING_SOON_ONLY) return false;
  return !isComingSoonAllowedPath(pathname);
}

export function isUnavailableLaunchPath(_pathname: string) {
  return false;
}

export const NEWSLETTER_SIGNUP_AVAILABLE = false;
