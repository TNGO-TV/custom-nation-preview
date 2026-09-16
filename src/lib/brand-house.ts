/** Committed product photography for public pages. Dest JPEGs stay off Git. */

export const HOUSE_HERO = "/images/brand-photography/grayboe/halo-field.jpg";
export const HOUSE_BUILDER = "/images/brand-photography/grayboe/flagstaff-field.jpg";
export const HOUSE_RIFLE = "/images/custom-nation-logo.png";

const lead: Record<string, string> = {
  hardy: "/images/hardy-media/hardy-hero.jpg",
  grayboe: "/images/brand-photography/grayboe/flagstaff-field.jpg",
  "international-barrels":
    "/images/brand-photography/international-barrels/workshop-detail.jpg",
  "american-rifle-company":
    "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg",
  voere: "/images/brand-photography/voere/voere-action-days-custom-nation.jpg",
  "hst-mechanik": "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
  "falcon-optics": "/images/originals/falcon-s10i-leaves.jpg",
};

const fieldShot = new Set([
  "hardy",
  "grayboe",
  "international-barrels",
  "voere",
  "hst-mechanik",
  "falcon-optics",
]);

export function brandHouseFit(slug: string): "cover" | "contain" {
  return fieldShot.has(slug) ? "cover" : "contain";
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
  "ibi-hmb": "/images/collection/ibi-barrelled-actions.jpg",
  "arc-coup-de-grace": "/images/collection/arc-coup-de-grace.png",
  "arc-xylo": "/images/collection/arc-xylo.png",
  "voere-lbw-hunter": "/images/collection/voere-m2.png",
  "voere-hunter-deluxe": "/images/collection/voere-m2.png",
  "voere-victor-3": "/images/collection/voere-victor-3-alpha.png",
  "voere-victor-3-rimfire": "/images/collection/voere-victor-3-rimfire.png",
  "voere-x5": "/images/collection/voere-x5.png",
  "voere-x3": "/images/collection/voere-x3.png",
  "voere-m2": "/images/collection/voere-m2.png",
  "voere-alpha": "/images/collection/voere-victor-3-alpha.png",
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
