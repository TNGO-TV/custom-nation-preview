/** Committed product photography for public pages. Dest JPEGs stay off Git. */

export const HOUSE_HERO = "/images/brand-photography/grayboe/halo-hero.jpg";
export const HOUSE_BUILDER = "/images/brand-photography/grayboe/flagstaff-hero.jpg";
export const HOUSE_RIFLE = "/images/custom-nation-logo.png";

const lead: Record<string, string> = {
  hardy: "/images/brand-photography/hardy/hardy-rifle-hybrid-hero-custom-nation.jpg",
  grayboe: "/images/brand-heroes/grayboe-rifle-stocks.jpeg",
  kroseg: "/images/brand-heroes/kroseg-rifle-stocks.jpeg",
  "international-barrels": "/images/brand-heroes/ibi-precision-systems.jpeg",
  "american-rifle-company": "/images/brand-heroes/american-rifle-company.jpeg",
  voere: "/images/brand-heroes/voere-rifles.jpeg",
  "hst-mechanik": "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
  "falcon-optics": "/images/brand-photography/falcon/falcon-s10i-leaves-custom-nation.jpg",
  mdt: "/images/brands/mdt/root/MDT-Hero-One.jpg",
};

const fieldShot = new Set([
  "hardy",
  "grayboe",
  "voere",
  "mdt",
  "american-rifle-company",
  "falcon-optics",
  "hst-mechanik",
  "international-barrels",
]);

export function brandHouseFit(slug: string): "cover" | "contain" {
  return fieldShot.has(slug) ? "cover" : "contain";
}

/** Cutouts (png/svg) sit contained on ink. Field JPEGs fill the frame. */
export function photoHouseFit(src: string): "cover" | "contain" {
  return /\.(?:png|svg)(?:\?|#|$)/i.test(src) ? "contain" : "cover";
}

export function listingHousePhoto(slug: string, fallback = "") {
  if (slug === "mdt") return "/images/brands/mdt/root/MDT-Hero-One.jpg";
  if (slug === "kroseg") return lead.kroseg;
  return brandHousePhoto(slug, fallback);
}

const models: Record<string, string> = {
  "hardy-hybrid": "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg",
  "hardy-project-x": "/images/brand-photography/hardy/hardy-rifle-project-x-custom-nation.jpg",
  "hardy-project-x-hunter": "/images/brand-photography/hardy/hardy-rifle-project-x-hunter-custom-nation.jpg",
  "hardy-project-x-carbon-hunter": "/images/brand-photography/hardy/carbon-hunter.jpg",
  "grayboe-flagstaff": "/images/brand-photography/grayboe/flagstaff-hero.jpg",
  "grayboe-halo": "/images/brand-photography/grayboe/halo-hero.jpg",
  "grayboe-phoenix-2": "/images/brand-photography/grayboe/phoenix-hero.jpg",
  "grayboe-core": "/images/brand-photography/grayboe/eagle-hero.jpg",
  "kroseg-hunter": "/images/configurator/hy-01-kroseg-precision-hunter.png",
  "kroseg-competition": "/images/configurator/hy-02-kroseg-precision-competition.png",
  "kroseg-tactical": "/images/configurator/hy-03-kroseg-precision-tactical.png",
  "ibi-rimfire-barrels": "/images/brand-photography/international-barrels/rimfire-drop-in.jpg",
  "ibi-deuce": "/images/brand-photography/international-barrels/deuce-left-ss.jpg",
  "ibi-hmb": "/images/brand-photography/international-barrels/hmb-6.jpg",
  "arc-xylo": "/images/brand-photography/american-rifle-company/american-rifle-company-xylo-custom-nation.jpg",
  "hst-a30": "/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg",
  "hst-a30s": "/images/brand-photography/hst-mechanik/hst-a30s-custom-nation.jpg",
  "falcon-s40i": "/images/brand-photography/falcon/falcon-s40i-plus-custom-nation.jpg",
  "falcon-t50i": "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg",
  "falcon-endura-s10i": "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg",
};

export function brandHousePhoto(slug: string, fallback = "") {
  return lead[slug] || fallback;
}

export function modelHousePhoto(slug: string, fallback = "") {
  return models[slug] || fallback;
}
