/** Unique brand titles (50–60 characters) and descriptions (140–160). */

export type BrandSeo = { title: string; description: string; image?: string; lcp?: string };

export const brandSeo: Record<string, BrandSeo> = {
  hardy: {
    title: "Hardy hunting rifles in South Africa | Custom Nation",
    description:
      "Hardy Rifle Engineering builds the Hybrid, Project X and the lighter hunters in New Zealand. Custom Nation is Hardy for South African marksmen.",
    image: "/images/brand-photography/hardy/hardy-rifle-hybrid-hero-custom-nation.jpg",
    lcp: "/images/brands/heroes/Hardy Rifle.jpeg",
  },
  grayboe: {
    title: "Grayboe stocks and chassis in South Africa | Custom Nation",
    description:
      "Grayboe Phoenix, Halo, Flagstaff and Core stocks, quoted and built in South Africa by Custom Nation. Carbon and fibreglass, ready to fit your action.",
    image: "/images/brand-photography/grayboe/halo-hero.jpg",
    lcp: "/images/brand-heroes/grayboe-rifle-stocks.jpeg",
  },
  kroseg: {
    title: "Kroseg precision rifles in South Africa | Custom Nation",
    description:
      "Kroseg Precision rifles and components, represented in South Africa by Custom Nation. Ask for a build, a stock colour, or a quote from the Pretoria team.",
    image: "/images/heroes/share-default.jpg",
    lcp: "/images/brands/heroes/Kroseg Rifle Stocks.jpeg",
  },
  mdt: {
    title: "MDT chassis and stocks in South Africa | Custom Nation",
    description:
      "MDT ACC Elite, Premier Gen 2, HNT26, DRT and TIMBR CORE chassis in South Africa. Custom Nation quotes the chassis, the build and the parts around it.",
    image: "/images/brands/mdt/root/MDT-Hero-One.jpg",
    lcp: "/images/brands/mdt/root/MDT-Hero-One.jpg",
  },
  "american-rifle-company": {
    title: "ARC actions and chassis in South Africa | Custom Nation",
    description:
      "American Rifle Company Xylo chassis and Coup de Grâce actions, quoted in South Africa by Custom Nation. Pair them with a barrel and a brake we already stock.",
    image: "/images/arc/american-rifle-company-hotspot-banner.jpg",
    lcp: "/images/brand-heroes/american-rifle-company.jpeg",
  },
  "international-barrels": {
    title: "IBI barrels and actions in South Africa | Custom Nation",
    description:
      "IBI Precision Systems barrels, HMB actions and Deuce rimfire, built to order for South Africa. Custom Nation is the IBI house: quote a barrel or a full build.",
    image: "/images/brands/heroes/IBI Precision Systems.jpeg",
    lcp: "/images/brands/heroes/IBI Precision Systems.jpeg",
  },
  voere: {
    title: "VOERE hunting rifles in South Africa | Custom Nation",
    description:
      "VOERE hunting rifles from Austria, including Victor, Alpha, X3 and X5, represented in South Africa by Custom Nation. Ask the house for the rifle you want.",
    image: "/images/heroes/share-default.jpg",
    lcp: "/images/brands/heroes/Voere Rifles.jpeg",
  },
  "hst-mechanik": {
    title: "HST actions and triggers in South Africa | Custom Nation",
    description:
      "HST Mechanik A30 and A30S actions, now in South Africa through Custom Nation. German short actions on a Remington 700 footprint, quoted as a build or alone.",
    image: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
    lcp: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
  },
  "falcon-optics": {
    title: "Falcon Optics riflescopes in South Africa | Custom Nation",
    description:
      "Falcon Optical Systems S40i+, T50i+ and Endura riflescopes, supplied in South Africa by Custom Nation. Ask for a scope on a build or as a standalone quote.",
    image: "/images/heroes/share-default.jpg",
    lcp: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg",
  },
};

export function seoForBrand(slug: string): BrandSeo | undefined {
  return brandSeo[slug];
}
