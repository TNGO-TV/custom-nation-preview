/** Files that must never appear on a brand page. */
export function bannedMedia(src: string) {
  const s = src.toLowerCase();
  return (
    s.includes("wheel") ||
    s.includes("f125") ||
    s.includes("125mm") ||
    s.includes("take-6") ||
    s.includes("take 6") ||
    s.includes("custom-nation") ||
    s.includes("tactical-nation") ||
    s.includes("falcon-t50i-left") ||
    s.includes("/images/collection/voere-") ||
    s.includes("/images/configurator/arc-") ||
    s.includes("/images/configurator/hst-") ||
    s.includes("/images/configurator/voere-")
  );
}
