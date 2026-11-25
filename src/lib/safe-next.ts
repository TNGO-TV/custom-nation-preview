/**
 * Where /account sends a client back after sign-in (?next=…). Same-site paths only:
 * no other host (//evil.com, https:), no backslash tricks, never back to /account itself.
 */
export function safeNext(raw: string | null | undefined): string {
  const value = String(raw || "").trim();
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return "";
  if (value === "/account" || value.startsWith("/account?") || value.startsWith("/account#")) return "";
  return value.slice(0, 500);
}
