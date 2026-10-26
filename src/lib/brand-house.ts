/** Committed product photography for public pages. Dest JPEGs stay off Git. */

export const HOUSE_HERO = "/images/brand-photography/grayboe/halo-hero.jpg";
const lead: Record<string, string> = {
  hardy: "/images/brand-photography/hardy/hardy-rifle-hybrid-hero-custom-nation.jpg",
  grayboe: "/images/brands/heroes/Grayboe.jpeg",
  kroseg: "/images/brands/heroes/Kroseg Rifle Stocks.jpeg",
  "international-barrels": "/images/brands/heroes/IBI Precision Systems.jpeg",
  "american-rifle-company": "/images/brands/heroes/American Rifle Company.jpeg",
  voere: "/images/brands/heroes/Voere Rifles.jpeg",
  "hst-mechanik": "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
  "falcon-optics": "/images/brand-photography/falcon/falcon-s10i-leaves-custom-nation.jpg",
  mdt: "/images/brands/mdt/root/MDT-Hero-One.jpg",
};

/** Cutouts (png/svg) sit contained on ink. Field JPEGs fill the frame. */
export function photoHouseFit(src: string): "cover" | "contain" {
  return /\.(?:png|svg)(?:\?|#|$)/i.test(src) ? "contain" : "cover";
}

export function listingHousePhoto(slug: string, fallback = "") {
  if (slug === "mdt") return "/images/brands/mdt/root/MDT-Hero-One.jpg";
  if (slug === "kroseg") return lead.kroseg;
  return brandHousePhoto(slug, fallback);
}


export function brandHousePhoto(slug: string, fallback = "") {
  return lead[slug] || fallback;
}
