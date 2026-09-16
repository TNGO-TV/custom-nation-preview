/** Committed product photography for public cards. Dest JPEGs stay off Git. */

export const HOUSE_HERO = "/images/hardy-media/hardy-hero.jpg";
export const HOUSE_BUILDER = "/images/brand-photography/hardy/hybrid-forest.jpg";

const lead: Record<string, string> = {
  hardy: "/images/brand-photography/hardy/hybrid-forest.jpg",
  grayboe: "/images/brand-photography/grayboe/flagstaff-field.jpg",
  "international-barrels":
    "/images/brand-photography/international-barrels/workshop-detail.jpg",
  "american-rifle-company": "/images/collection/arc-coup-de-grace.png",
  voere: "/images/collection/voere-m2.png",
  "hst-mechanik": "/images/collection/hst-a30.png",
  "falcon-optics": "/images/falcon-s40i.jpg",
};

export function brandHousePhoto(slug: string, fallback = "") {
  return lead[slug] || fallback;
}
