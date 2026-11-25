/**
 * Where /account sends a client back after sign-in (?next=…). Same-site paths only:
 * no other host (//evil.com, https:), no backslash or dot-segment tricks, never back to /account.
 */
export function safeNext(raw: string | null | undefined): string {
  const value = String(raw || "").trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "";
  if ([...value].some((ch) => ch.charCodeAt(0) < 0x20 || ch.charCodeAt(0) === 0x7f)) return "";
  let resolved: URL;
  try {
    resolved = new URL(value, "https://customnation.co.za");
  } catch {
    return "";
  }
  // "/.//evil.com" resolves to the path "//evil.com", which a later redirect could turn off-site.
  if (resolved.origin !== "https://customnation.co.za" || resolved.pathname.startsWith("//")) return "";
  if (resolved.pathname === "/account") return "";
  return `${resolved.pathname}${resolved.search}${resolved.hash}`.slice(0, 500);
}
