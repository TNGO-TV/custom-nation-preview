/** Exclusive brand copy. Public pages read this file. Paste replacements here. */

import { bannedMedia } from "./banned-media";

export type BrandSalesModel = {
  slug: string;
  name: string;
  line?: string;
  image?: string;
};

export type BrandSales = {
  headline: string;
  description: string;
  story: string[];
  collectionTitle: string;
  models: BrandSalesModel[];
  heroImage?: string;
  gallery?: { src: string; caption?: string }[];
  cta?: { label: string; href: string };
  captionFor: (src: string, fallback?: string) => string;
  allowFilm: (title: string, description?: string) => boolean;
};

function modelCaption(map: Record<string, string>, src: string, fallback = "") {
  const file = src.split("/").pop() || "";
  for (const [needle, label] of Object.entries(map)) {
    if (file.includes(needle) || src.includes(needle)) return label;
  }
  return fallback.replace(/\s[-\u2013\u2014]\s.*$/, "").replace(/\s*\u2014\s.*$/, "").trim();
}

function noOutsideBrand(title: string, description = "") {
  const text = `${title} ${description}`;
  if (bannedMedia(text)) return false;
  const lower = text.toLowerCase();
  if (lower.includes("custom nation") || lower.includes("tactical nation")) return false;
  return true;
}

const hardyModels: Record<string, string> = {
  "carbon-hunter": "Project X Carbon Hunter",
  "project-x-hunter": "Project X Hunter",
  "project-x": "Project X",
  hybrid: "The Hybrid",
};

const grayboeModels: Record<string, string> = {
  flagstaff: "Flagstaff",
  halo: "Halo",
  phoenix: "Phoenix 2",
  core: "Core",
  eagle: "Eagle",
  trekker: "Trekker",
};

const ibiModels: Record<string, string> = {
  hmb: "HMB",
  deuce: "Deuce 2.0",
  rimfire: "Rimfire prefit",
  stainless: "Stainless",
  carbon: "Carbon",
  workshop: "IBI Precision Systems",
};

const falconModels: Record<string, string> = {
  s40: "S40i+",
  t50: "T50i+",
  endura: "Endura S10i+",
  s10: "Endura S10i+",
};

const hstModels: Record<string, string> = {
  "a30s-hand": "A30S",
  a30s: "A30S",
  "a30-rail": "A30",
  "field-hero": "HST in the field",
  a30: "A30",
};

const voereModels: Record<string, string> = {
  "lbw-hunter": "LBW Hunter",
  "hunter-deluxe": "Hunter Deluxe",
  "victor-3": "Victor 3",
  alpha: "Alpha",
  m2: "M2",
  x3: "X3",
  x5: "X5",
};

const arcModels: Record<string, string> = {
  "coup-de-grace": "Coup de Gr\u00e2ce",
  xylo: "Xylo",
};

export const brandSales: Record<string, BrandSales> = {
  hardy: {
    headline: "Made with as much intention as they’re carried.",
    description: "Precision-crafted hunting rifles from Palmerston North. Designed for marksmen. Trusted by hunters worldwide.",
    story: [
      "Dan Hardy was a New Zealand Army weapons engineer. He opened the shop in 2008 because the rifles he wanted did not exist. Every bolt system and carbon stock still leaves 21 Armstrong Street.",
      "Four rifles. One house. Change barrels when the country changes, lock one calibre for a dedicated gun, or cut the weight for steep hills. Driven by purpose. Built with precision.",
    ],
    collectionTitle: "The rifles.",
    models: [
      { slug: "hardy-hybrid", name: "The Hybrid", line: "One rifle. Change the barrel when the country changes.", image: "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg" },
      { slug: "hardy-project-x", name: "Project X", line: "All of that engineering, locked to one calibre.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-custom-nation.jpg" },
      { slug: "hardy-project-x-hunter", name: "Project X Hunter", line: "Long days. Steep country. A hunting rifle that still shoots.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-hunter-custom-nation.jpg" },
      { slug: "hardy-project-x-carbon-hunter", name: "Project X Carbon Hunter", line: "The lightest rifle they make. Carbon on the hill.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-carbon-hunter-custom-nation.jpg" },
    ],
    cta: { label: "Build a Hardy rifle", href: "/customise?lock=hardy" },
    captionFor: (src, fallback) => modelCaption(hardyModels, src, fallback || "Hardy Rifle"),
    allowFilm: noOutsideBrand,
    gallery: [
      { src: "/images/hardy-media/hardy-hero.jpg", caption: "Hardy in the field" },
      { src: "/images/brand-photography/hardy/hybrid-forest.jpg", caption: "In country" },
      { src: "/images/brand-photography/hardy/hybrid-alpine.jpg", caption: "Alpine country" },
      { src: "/images/brand-photography/hardy/hybrid-action.jpg", caption: "The action" },
      { src: "/images/brand-photography/hardy/carbon-hunter.jpg", caption: "Carbon Hunter" },
      { src: "/images/brand-photography/hardy/hybrid-ferns.jpg", caption: "New Zealand bush" },
    ],
  },
  grayboe: {
    headline: "The people’s riflestock.",
    description: "American made. Six lines. More than a stock.",
    story: [
      "Grayboe is made in America, by working-class Americans, for working-class Americans. It is more than a rifle stock. It is the people’s riflestock.",
      "Six lines cover the hill, the range and the backcountry. The Universal Mini Chassis lets one stock take more than one rifle. Pick the stock. We build the rest.",
    ],
    collectionTitle: "The stocks.",
    models: [
      { slug: "grayboe-halo", name: "Halo", line: "Strength, balance and comfort. Stay on the gun at long range.", image: "/images/brand-photography/grayboe/halo-field.jpg" },
      { slug: "grayboe-core", name: "Core", line: "The strongest carbon-fibre stock they have built. When the shot is the whole job.", image: "/images/brand-photography/grayboe/core-carbon.jpg" },
      { slug: "grayboe-flagstaff", name: "Flagstaff", line: "Harsh country. Modular. The hunting stock that takes a beating.", image: "/images/brand-photography/grayboe/flagstaff-field.jpg" },
      { slug: "grayboe-eagle", name: "Eagle", line: "New. Built for hunters who want a stock that just works.", image: "/images/brand-photography/grayboe/halo-timber.jpg" },
      { slug: "grayboe-phoenix-2", name: "Phoenix 2", line: "Lightest and most versatile. Adjusts to the shooter. About 40 ounces.", image: "/images/brand-photography/grayboe/phoenix-field.jpg" },
      { slug: "grayboe-trekker", name: "Trekker", line: "Backcountry. Heavy on the details, light on everything else.", image: "/images/brand-photography/grayboe/flagstaff-black.jpg" },
    ],
    cta: { label: "Build on a Grayboe", href: "/customise?lock=grayboe" },
    captionFor: (src, fallback) => modelCaption(grayboeModels, src, fallback || "Grayboe"),
    allowFilm: noOutsideBrand,
  },
  "international-barrels": {
    headline: "When winning matters.",
    description: "Match barrels and actions, cut and tested in Chilliwack. North American steel. Canadian shop.",
    story: [
      "IBI still makes barrels the old way, with new machines, in the same building they test them. 416R stainless. Carbon when the rifle has to stay light. Rimfire when the job is a .22.",
      "Then the actions that hold those barrels: HMB on a 700 footprint, Deuce 2.0 when it is a repeating rimfire. If winning matters, this is the shop.",
    ],
    collectionTitle: "Barrels and actions.",
    models: [
      { slug: "ibi-stainless-barrels", name: "Stainless barrels", line: "Cut, lapped and tested in the same Canadian shop.", image: "/images/brand-photography/international-barrels/workshop-detail.jpg" },
      { slug: "ibi-carbon-barrels", name: "Carbon barrels", line: "The same accuracy, less weight on the shoulder.", image: "/images/brand-photography/international-barrels/workshop-equipment.jpg" },
      { slug: "ibi-rimfire-barrels", name: "Rimfire prefits", line: "Drop-in tubes from the shop that already knows centrefire.", image: "/images/brand-photography/international-barrels/ibi-rimfire-prefit-custom-nation.jpg" },
      { slug: "ibi-hmb", name: "HMB action", line: "A 700-footprint action built to work. Tactical, hunter, left-hand, single shot.", image: "/images/brand-photography/international-barrels/ibi-hmb-action-custom-nation.jpg" },
    ],
    cta: { label: "Build with IBI", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(ibiModels, src, fallback || "IBI"),
    allowFilm: noOutsideBrand,
  },
  "american-rifle-company": {
    headline: "Engineering with its own ideas.",
    description: "An independent American shop. They start from first principles, then machine the part.",
    story: [
      "American Rifle Company does not copy the usual footprint and call it done. The Coup de Grâce bolt strips in the field without tools. Sixteen parts. Seventy-degree throw. Integral lug and a 20 MOA rail.",
      "Xylo is the chassis that still looks like a rifle: one-piece 7075, walnut grip, comb and length of pull that move. Drop-in for the Coup de Grâce. Also takes a 700 clone.",
    ],
    collectionTitle: "The action and the chassis.",
    models: [
      { slug: "arc-coup-de-grace", name: "Coup de Grâce", line: "Strip the bolt in the field. No tools. Name the bolt face when you build.", image: "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg" },
      { slug: "arc-xylo", name: "Xylo", line: "A chassis that still looks like a rifle. Walnut grip. Comb and length of pull move.", image: "/images/brand-photography/american-rifle-company/american-rifle-company-xylo-custom-nation.jpg" },
    ],
    cta: { label: "Build with ARC", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(arcModels, src, fallback || "American Rifle Company"),
    allowFilm: noOutsideBrand,
  },
  voere: {
    headline: "Family owned in Kufstein since 1948.",
    description: "Austrian hunting rifles and precision rifles. Cold-hammer-forged barrels from the same works.",
    story: [
      "VOERE has been a family company in Tyrol since 1948. The hill rifle and the match rifle leave the same factory.",
      "Hunt with LBW. Shoot Victor 3 on a 700 short-action footprint. Go long with X5 and X3. M2 when the rifle has to work like a duty gun. Alpha when the job is a match.",
    ],
    collectionTitle: "The rifles.",
    models: [
      { slug: "voere-lbw-hunter", name: "LBW Hunter", line: "The Kufstein hunting rifle. Switch what the hill asks for.", image: "/images/brand-photography/voere/voere-lbw-hunter-custom-nation.jpg" },
      { slug: "voere-hunter-deluxe", name: "Hunter Deluxe", line: "The same hunting line, finished as it should be.", image: "/images/brand-photography/voere/voere-hunter-deluxe-custom-nation.jpg" },
      { slug: "voere-victor-3", name: "Victor 3", line: "Compact. 700 short-action footprint. PRS and hunting in one rifle.", image: "/images/brand-photography/voere/voere-victor-3-custom-nation.jpg" },
      { slug: "voere-victor-3-rimfire", name: "Victor 3 Rimfire", line: "Victor 3 when the cartridge is .22.", image: "/images/brand-photography/voere/voere-alpha-custom-nation.jpg" },
      { slug: "voere-x5", name: "X5", line: "Long-action VOERE when the cartridge is large.", image: "/images/brand-photography/voere/voere-x5-custom-nation.jpg" },
      { slug: "voere-x3", name: "X3", line: "Long-range from the same Kufstein family.", image: "/images/brand-photography/voere/voere-x3-custom-nation.jpg" },
      { slug: "voere-m2", name: "M2", line: "Built to work like a duty gun.", image: "/images/brand-photography/voere/voere-m2-custom-nation.jpg" },
      { slug: "voere-alpha", name: "Alpha", line: "The match rifle from the same house.", image: "/images/brand-photography/voere/voere-alpha-custom-nation.jpg" },
    ],
    cta: { label: "Talk to us about a VOERE", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(voereModels, src, fallback || "VOERE"),
    allowFilm: noOutsideBrand,
  },
  "hst-mechanik": {
    headline: "German short actions. First time here.",
    description: "Hahn Systeme und Technik, Sachsenheim. The A30 family lands in South Africa.",
    story: [
      "HST machines the whole action in one German shop. Wire-EDM raceways. Plasma-nitrided receiver. DLC on the sliding surfaces. Headspace held to ±0.025 mm.",
      "The A30 is a Remington 700-footprint short action: 60° throw, 880 grams, integral lug and a 20 MOA rail. A30S is the same action with the gold bolt. Lock time 1.6 ms. AICS magazines.",
    ],
    heroImage: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
    gallery: [
      { src: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg", caption: "HST in the field" },
      { src: "/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg", caption: "A30" },
      { src: "/images/brand-photography/hst-mechanik/hst-a30-rail-custom-nation.jpg", caption: "A30" },
      { src: "/images/brand-photography/hst-mechanik/hst-a30s-custom-nation.jpg", caption: "A30S" },
      { src: "/images/brand-photography/hst-mechanik/hst-a30s-hand-custom-nation.jpg", caption: "A30S" },
    ],
    collectionTitle: "The actions.",
    models: [
      { slug: "hst-a30", name: "A30", line: "A short action you can trust in a 700 footprint. Name the bolt face when you build.", image: "/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg" },
      { slug: "hst-a30s", name: "A30S", line: "The same Sachsenheim action. Gold bolt.", image: "/images/brand-photography/hst-mechanik/hst-a30s-custom-nation.jpg" },
    ],
    cta: { label: "Build with an HST action", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(hstModels, src, fallback || "HST Mechanik"),
    allowFilm: noOutsideBrand,
  },
  "falcon-optics": {
    headline: "British glass. Built to compete.",
    description: "Hand tested in the UK. HOYA FCD1A ED. A warranty with no clock on it.",
    story: [
      "Falcon Optical Systems is a British optics house. Every scope is hand tested in the UK. Recoil-tested through .338 Lapua and .50 BMG. The warranty does not expire because a calendar moved.",
      "S40i+ is the competition scope that built the name. T50i+ is the 2025 update with more magnification. Endura S10i+ when the rifle cannot carry a heavy tube.",
    ],
    collectionTitle: "The scopes.",
    models: [
      { slug: "falcon-s40i", name: "S40i+", line: "The competition scope. First focal plane. Built to be used, not boxed.", image: "/images/configurator/falcon-s40i.png" },
      { slug: "falcon-t50i", name: "T50i+", line: "More magnification. Aluminium flip covers. Unrestricted zero stop.", image: "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg" },
      { slug: "falcon-endura-s10i", name: "Endura S10i+", line: "When the rifle has to stay light and the glass still has to work.", image: "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg" },
    ],
    cta: { label: "Add a Falcon to the build", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(falconModels, src, fallback || "Falcon"),
    allowFilm: noOutsideBrand,
  },
};

export function salesFor(slug: string): BrandSales | undefined {
  return brandSales[slug];
}

export function applySalesToBrand<T extends {
  slug: string;
  headline: string;
  description: string;
  story: string[];
  heroImage?: string;
  gallery?: { src: string; caption?: string }[];
}>(brand: T): T {
  const sales = salesFor(brand.slug);
  if (!sales) return brand;
  return {
    ...brand,
    headline: sales.headline,
    description: sales.description,
    story: sales.story,
    heroImage: sales.heroImage || brand.heroImage,
    gallery: sales.gallery?.length
      ? sales.gallery.map((photo) => ({ src: photo.src, caption: photo.caption || "" }))
      : brand.gallery,
  };
}
