export function youtubeId(url?: string) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be")) return parsed.pathname.replace("/", "").slice(0, 11) || null;
    const fromQuery = parsed.searchParams.get("v");
    if (fromQuery) return fromQuery.slice(0, 11);
    const parts = parsed.pathname.split("/").filter(Boolean);
    const marker = parts.findIndex((part) => part === "embed" || part === "shorts");
    if (marker >= 0 && parts[marker + 1]) return parts[marker + 1].slice(0, 11);
  } catch {
    return null;
  }
  return null;
}
