/** Committed product photography for public pages. Dest JPEGs stay off Git. */

export const HOUSE_HERO = "/images/brand-photography/grayboe/halo-field.jpg";
export const HOUSE_BUILDER = "/images/brand-photography/grayboe/flagstaff-field.jpg";
export const HOUSE_RIFLE = "/images/custom-nation-logo.png";

const lead: Record<string, string> = {
  hardy: "/images/brand-photography/hardy/hardy-rifle-hybrid-hero-custom-nation.jpg",
  grayboe: "/images/brand-photography/grayboe/flagstaff-field.jpg",
  "international-barrels": "/images/ibi/deuce-hero.jpg",
  "american-rifle-company": "/images/arc/xylo-full-build.jpg",
  voere: "/images/brand-photography/voere/voere-action-days-custom-nation.jpg",
  "hst-mechanik": "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
  "falcon-optics": "/images/originals/falcon-s10i-leaves.jpg",
  mdt: "/images/brands/mdt/root/MDT-Hero-One.jpg",
};

const fieldShot = new Set([
  "hardy",
  "mdt",
  "grayboe",
  "international-barrels",
  "american-rifle-company",
  "voere",
  "hst-mechanik",
  "falcon-optics",
]);

export function brandHouseFit(slug: string): "cover" | "contain" {
  return fieldShot.has(slug) ? "cover" : "contain";
}

/** Cutouts (png/svg) sit contained on ink. Field JPEGs fill the frame. */
export function photoHouseFit(src: string): "cover" | "contain" {
  return /\.(?:png|svg)(?:\?|#|$)/i.test(src) ? "contain" : "cover";
}

/** Listing/associated cards prefer photography. MDT has no kit still — use the Deuce pairing already on its house. */
export function listingHousePhoto(slug: string, fallback = "") {
  if (slug === "mdt") return "/images/brands/mdt/root/MDT-Hero-One.jpg";
  return brandHousePhoto(slug, fallback);
}

const models: Record<string, string> = {
  "hardy-hybrid": "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg",
  "hardy-project-x": "/images/brand-photography/hardy/hardy-rifle-project-x-custom-nation.jpg",
  "hardy-project-x-hunter": "/images/brand-photography/hardy/hardy-rifle-project-x-hunter-custom-nation.jpg",
  "hardy-project-x-carbon-hunter": "/images/brand-photography/hardy/carbon-hunter.jpg",
  "grayboe-flagstaff": "/images/brand-photography/grayboe/flagstaff-field.jpg",
  "grayboe-halo": "/images/brand-photography/grayboe/halo-field.jpg",
  "grayboe-phoenix-2": "/images/brand-photography/grayboe/phoenix-field.jpg",
  "grayboe-core": "/images/brand-photography/grayboe/core-carbon.jpg",
  "ibi-stainless-barrels": "/images/collection/ibi-stainless-barrels.jpg",
  "ibi-carbon-barrels": "/images/collection/ibi-carbon-barrels.jpg",
  "ibi-rimfire-barrels": "/images/collection/ibi-rimfire-barrels.png",
  "ibi-deuce": "/images/ibi/deuce-nitride.png",
  "ibi-hmb": "/images/brand-photography/international-barrels/ibi-hmb-action-custom-nation.jpg",
  "arc-coup-de-grace": "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg",
  "arc-xylo": "/images/brand-photography/american-rifle-company/american-rifle-company-xylo-custom-nation.jpg",
  "voere-lbw-hunter": "/images/brand-photography/voere/voere-lbw-hunter-custom-nation.jpg",
  "voere-hunter-deluxe": "/images/brand-photography/voere/voere-hunter-deluxe-custom-nation.jpg",
  "voere-victor-3": "/images/brand-photography/voere/voere-victor-3-custom-nation.jpg",
  "voere-victor-3-rimfire": "/images/voere/victor-3-rimfire.png",
  "voere-x5": "/images/brand-photography/voere/voere-x5-custom-nation.jpg",
  "voere-x3": "/images/brand-photography/voere/voere-x3-custom-nation.jpg",
  "voere-m2": "/images/brand-photography/voere/voere-m2-custom-nation.jpg",
  "voere-alpha": "/images/brand-photography/voere/voere-alpha-custom-nation.jpg",
  "hst-a30": "/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg",
  "hst-a30s": "/images/brand-photography/hst-mechanik/hst-a30s-custom-nation.jpg",
  "falcon-s40i": "/images/falcon-s40i.jpg",
  "falcon-t50i": "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg",
  "falcon-endura-s10i": "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg",
};

export function brandHousePhoto(slug: string, fallback = "") {
  return lead[slug] || fallback;
}

export function modelHousePhoto(slug: string, fallback = "") {
  return models[slug] || fallback;
}
