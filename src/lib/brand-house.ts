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
  mdt: "/images/brands/mdt.svg",
};

const fieldShot = new Set([
  "hardy",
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
  if (slug === "mdt") return "/images/ibi/deuce-hero.jpg";
  return brandHousePhoto(slug, fallback);
}

const models: Record<string, string> = {
  "hardy-hybrid": "/images/hardy-hybrid.png",
  "hardy-project-x": "/images/hardy-project-x.png",
  "hardy-project-x-hunter": "/images/hardy-project-x-hunter.png",
  "hardy-project-x-carbon-hunter": "/images/brand-photography/hardy/carbon-hunter.jpg",
  "grayboe-flagstaff": "/images/brand-photography/grayboe/flagstaff-field.jpg",
  "grayboe-halo": "/images/brand-photography/grayboe/halo-field.jpg",
  "grayboe-phoenix-2": "/images/brand-photography/grayboe/phoenix-field.jpg",
  "grayboe-core": "/images/brand-photography/grayboe/core-carbon.jpg",
  "ibi-stainless-barrels": "/images/collection/ibi-stainless-barrels.jpg",
  "ibi-carbon-barrels": "/images/collection/ibi-carbon-barrels.jpg",
  "ibi-rimfire-barrels": "/images/collection/ibi-rimfire-barrels.png",
  "ibi-deuce": "/images/ibi/deuce-nitride.png",
  "ibi-hmb": "/images/ibi/hmb-nitride.png",
  "arc-coup-de-grace": "/images/collection/arc-coup-de-grace.png",
  "arc-xylo": "/images/collection/arc-xylo.png",
  "voere-lbw-hunter": "/images/voere/lbw-hunter.png",
  "voere-hunter-deluxe": "/images/voere/hunter-deluxe.png",
  "voere-victor-3": "/images/voere/victor-3.png",
  "voere-victor-3-rimfire": "/images/voere/victor-3-rimfire.png",
  "voere-x5": "/images/voere/x5.png",
  "voere-x3": "/images/voere/x3.png",
  "voere-m2": "/images/voere/m2.png",
  "voere-alpha": "/images/voere/alpha.png",
  "hst-a30": "/images/collection/hst-a30.png",
  "hst-a30s": "/images/collection/hst-a30.png",
  "falcon-s40i": "/images/falcon-s40i.jpg",
  "falcon-t50i": "/images/collection/falcon-t50i.jpg",
  "falcon-endura-s10i": "/images/collection/falcon-endura-s10i.jpg",
};

export function brandHousePhoto(slug: string, fallback = "") {
  return lead[slug] || fallback;
}

export function modelHousePhoto(slug: string, fallback = "") {
  return models[slug] || fallback;
}
