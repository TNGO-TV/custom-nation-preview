/** Homepage photo wells only. Field JPEGs cover; marks and cutouts contain. */

export function homeMediaFit(src?: string): "cover" | "contain" {
  if (!src) return "contain";
  if (/\.(png|svg)(?:$|\?)/i.test(src)) return "contain";
  if (/\/brands\//i.test(src) && !/brand-photography/i.test(src)) return "contain";
  if (/\/(collection|configurator|voere)\//i.test(src)) return "contain";
  return "cover";
}

export function homeFrameClass(src?: string) {
  return `home-frame home-frame-${homeMediaFit(src)}`;
}
