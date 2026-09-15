/** Reject overlays and junk frames, not a Custom Nation filename. */
export function bannedMedia(src: string) {
  const s = src.toLowerCase();
  return (
    s.includes("wheel") ||
    s.includes("f125") ||
    s.includes("125mm") ||
    s.includes("take-6") ||
    s.includes("take 6") ||
    s.includes("falcon-t50i-left") ||
    s.includes("/images/collection/") ||
    s.includes("/images/configurator/") ||
    s.includes("cutout") ||
    s.includes("catalogue")
  );
}
