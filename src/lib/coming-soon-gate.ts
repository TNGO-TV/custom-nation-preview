/** Flip COMING_SOON_ONLY to false when the owner says the whole site goes public.
 *  Homepage stays Coming Soon. Brand pages are reviewable now. */
export const COMING_SOON_ONLY = true;
export const PUBLIC_CLIENT_LOGIN = true;
export const PUBLIC_OPERATIONS_IN_HEADER = false;

const ALLOWED_EXACT = new Set([
  "/",
  "/operations",
  "/account",
  "/privacy",
  "/customise",
  "/usa",
  "/calculator",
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

export function comingSoonShouldRedirect(pathname: string) {
  if (!COMING_SOON_ONLY) return false;
  return !isComingSoonAllowedPath(pathname);
}

export function isUnavailableLaunchPath(_pathname: string) {
  return false;
}

export const NEWSLETTER_SIGNUP_AVAILABLE = false;
