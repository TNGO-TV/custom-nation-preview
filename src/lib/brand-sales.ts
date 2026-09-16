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
    headline: "Precision-crafted hunting rifles.",
    description: "Designed for marksmen. Trusted by hunters worldwide. Four rifles from Palmerston North, built entirely in-house.",
    story: [
      "In a quiet corner of New Zealand, Hardy Rifle was born from a belief that rifles should be made with as much intention as they’re carried. Dan Hardy, a New Zealand Army weapons engineer, founded the shop in 2008. Every bolt system and carbon stock still leaves 21 Armstrong Street.",
      "The Hybrid is the switch-barrel rifle. Project X takes that engineering into a single calibre. Project X Hunter and Project X Carbon Hunter cut the weight for steep country — Carbon Hunter is the lightest rifle they make. Driven by purpose. Built with precision.",
    ],
    collectionTitle: "The rifles.",
    models: [
      { slug: "hardy-hybrid", name: "The Hybrid", line: "The switch-barrel rifle. Buttress-thread primary extraction, carbon-fibre construction, .223 Rem to .338 Lapua.", image: "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg" },
      { slug: "hardy-project-x", name: "Project X", line: "Hybrid engineering without the interchangeable barrel. Carbon-fibre, single-calibre, built to disrupt.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-custom-nation.jpg" },
      { slug: "hardy-project-x-hunter", name: "Project X Hunter", line: "The same platform, cut for a conventional hunting rifle. Long days. Steep country.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-hunter-custom-nation.jpg" },
      { slug: "hardy-project-x-carbon-hunter", name: "Project X Carbon Hunter", line: "The lightest rifle Hardy produces. Carbon where weight matters on the hill.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-carbon-hunter-custom-nation.jpg" },
    ],
    cta: { label: "Build a Hardy rifle", href: "/customise?lock=hardy" },
    captionFor: (src, fallback) => modelCaption(hardyModels, src, fallback || "Hardy Rifle"),
    allowFilm: noOutsideBrand,
  },
  grayboe: {
    headline: "The people’s riflestock.",
    description: "Flagstaff. Halo. Phoenix 2. Core. Four American stocks. Pick the stock. We build the rifle.",
    story: [
      "It is more than a rifle stock. Flagstaff is the hunting stock: impact-resistant polymer, trail-tested, season after season. Halo is the precision stock with an adjustable fit.",
      "Phoenix 2 is the chassis that still looks like a stock \u2014 cheek and length of pull move. Core is forged carbon or forged fiberglass, the rigid stock for a long-range rifle.",
    ],
    collectionTitle: "The stocks.",
    models: [
      { slug: "grayboe-flagstaff", name: "Flagstaff", line: "Impact-resistant polymer hunting stock. Weather, trail, season after season.", image: "/images/brand-photography/grayboe/flagstaff-field.jpg" },
      { slug: "grayboe-halo", name: "Halo", line: "Strength and an adjustable fit when the rifle has to belong to the shooter.", image: "/images/brand-photography/grayboe/halo-field.jpg" },
      { slug: "grayboe-phoenix-2", name: "Phoenix 2", line: "Adjustable cheek and length of pull. A chassis that still looks like a stock.", image: "/images/brand-photography/grayboe/phoenix-field.jpg" },
      { slug: "grayboe-core", name: "Core", line: "Forged carbon or forged fiberglass. The rigid stock for a long-range rifle.", image: "/images/brand-photography/grayboe/core-carbon.jpg" },
    ],
    cta: { label: "Build on a Grayboe", href: "/customise?lock=grayboe" },
    captionFor: (src, fallback) => modelCaption(grayboeModels, src, fallback || "Grayboe"),
    allowFilm: noOutsideBrand,
  },
  "international-barrels": {
    headline: "When winning matters.",
    description: "HMB. Deuce 2.0. Stainless and carbon barrels. Rimfire prefits. IBI Precision Systems, Chilliwack.",
    story: [
      "IBI builds barrels and Remington 700-footprint actions in Chilliwack. Stainless blanks and prefits, carbon blanks and prefits, rimfire drop-ins, then the actions that hold them.",
      "HMB is the working 700-clone action \u2014 tactical, hunter, left-hand, single shot. Deuce 2.0 is the repeating .22 action.",
    ],
    collectionTitle: "Barrels and actions.",
    models: [
      { slug: "ibi-stainless-barrels", name: "Stainless barrels", line: "Blanks, barrel-nut prefits and shouldered prefits. Cut and tested in the same building.", image: "/images/brand-photography/international-barrels/workshop-detail.jpg" },
      { slug: "ibi-carbon-barrels", name: "Carbon barrels", line: "Carbon blanks and prefits when the rifle has to stay light.", image: "/images/brand-photography/international-barrels/workshop-equipment.jpg" },
      { slug: "ibi-rimfire-barrels", name: "Rimfire prefits", line: "Drop-in and prefit rimfire tubes from the same shop.", image: "/images/brand-photography/international-barrels/ibi-rimfire-prefit-custom-nation.jpg" },
      { slug: "ibi-hmb", name: "HMB action", line: "700-footprint action. Tactical, hunter, left-hand, single shot.", image: "/images/brand-photography/international-barrels/ibi-hmb-action-custom-nation.jpg" },
    ],
    cta: { label: "Build with IBI", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(ibiModels, src, fallback || "IBI"),
    allowFilm: noOutsideBrand,
  },
  "american-rifle-company": {
    headline: "Dispatching the competition.",
    description: "The Coup de Gr\u00e2ce action and the Xylo chassis. American Rifle Company engineers from first principles, then machines the part.",
    story: [
      "The Coup de Gr\u00e2ce bolt can be stripped in the field without tools. Sixteen parts in the assembly. Seventy-degree throw. Integral recoil lug and 20 MOA rail.",
      "Xylo is a single-piece 7075 chassis. Short action 4.6 lb. Drop-in for the Coup de Gr\u00e2ce. Also takes a 700 clone. Walnut grip, length of pull and comb move, ARCA underneath.",
    ],
    collectionTitle: "The action and the chassis.",
    models: [
      { slug: "arc-coup-de-grace", name: "Coup de Gr\u00e2ce", line: "Tool-less bolt. 70\u00b0 throw. Integral lug and 20 MOA rail. Name the bolt face when you build.", image: "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg" },
      { slug: "arc-xylo", name: "Xylo", line: "One-piece 7075 chassis. 4.6 lb short action. Walnut grip. Comb and length of pull move.", image: "/images/brand-photography/american-rifle-company/american-rifle-company-xylo-custom-nation.jpg" },
    ],
    cta: { label: "Build with ARC", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(arcModels, src, fallback || "American Rifle Company"),
    allowFilm: noOutsideBrand,
  },
  voere: {
    headline: "Family owned in Kufstein since 1948.",
    description: "LBW Hunter. Hunter Deluxe. Victor 3. Victor 3 Rimfire. X5. X3. M2. Alpha. Cold-hammer-forged barrels out of Tyrol.",
    story: [
      "VOERE has been a family company in Kufstein since 1948. Hunting rifles and precision rifles leave the same works.",
      "LBW Hunter and Hunter Deluxe are the hill rifles. Victor 3 is the compact Remington 700 short-action footprint rifle. X5 and X3 when the cartridge is long. M2 when the rifle is built like a duty gun. Alpha when the job is a match rifle.",
    ],
    collectionTitle: "The rifles.",
    models: [
      { slug: "voere-lbw-hunter", name: "LBW Hunter", line: "The Kufstein hunting rifle. Switch what the hill asks for.", image: "/images/brand-photography/voere/voere-lbw-hunter-custom-nation.jpg" },
      { slug: "voere-hunter-deluxe", name: "Hunter Deluxe", line: "The same LBW line, finished as a hunting rifle.", image: "/images/brand-photography/voere/voere-hunter-deluxe-custom-nation.jpg" },
      { slug: "voere-victor-3", name: "Victor 3", line: "700 short-action footprint. 3-lug bolt. AICS magazines. PRS and hunting in one action.", image: "/images/brand-photography/voere/voere-victor-3-custom-nation.jpg" },
      { slug: "voere-victor-3-rimfire", name: "Victor 3 Rimfire", line: "Victor 3 when the cartridge is .22.", image: "/images/brand-photography/voere/voere-alpha-custom-nation.jpg" },
      { slug: "voere-x5", name: "X5", line: "Long-action VOERE when the cartridge is large. Including .50 BMG.", image: "/images/brand-photography/voere/voere-x5-custom-nation.jpg" },
      { slug: "voere-x3", name: "X3", line: "Long-range from the same Kufstein action family.", image: "/images/brand-photography/voere/voere-x3-custom-nation.jpg" },
      { slug: "voere-m2", name: "M2", line: "A rifle VOERE builds to work like a duty gun.", image: "/images/brand-photography/voere/voere-m2-custom-nation.jpg" },
      { slug: "voere-alpha", name: "Alpha", line: "The match rifle from the same house.", image: "/images/brand-photography/voere/voere-alpha-custom-nation.jpg" },
    ],
    cta: { label: "Talk to us about a VOERE", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(voereModels, src, fallback || "VOERE"),
    allowFilm: noOutsideBrand,
  },
  "hst-mechanik": {
    headline: "First time in South Africa.",
    description: "Welcome to HST. The A30 and A30S short actions — Hahn Systeme und Technik, Sachsenheim — represented here for the first time.",
    story: [
      "HST is in South Africa for the first time. The A30 is a Remington 700-footprint short action: 60\u00b0 throw, 880 grams, integral recoil lug and 20 MOA Picatinny. Plasma-nitrided receiver. DLC on the sliding surfaces.",
      "Wire-EDM raceways. Headspace held to \u00b10.025 mm. Lock time 1.6 ms. AICS magazines. Everything in the action is made in the same German shop. The A30S sits in the same family with the gold bolt.",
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
      { slug: "hst-a30", name: "A30", line: "700 footprint. 60\u00b0 throw. Integral lug and 20 MOA rail. 880 g. Name the bolt face when you build.", image: "/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg" },
      { slug: "hst-a30s", name: "A30S", line: "The same Sachsenheim short action, gold bolt.", image: "/images/brand-photography/hst-mechanik/hst-a30s-custom-nation.jpg" },
    ],
    cta: { label: "Build with an HST action", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(hstModels, src, fallback || "HST Mechanik"),
    allowFilm: noOutsideBrand,
  },
  "falcon-optics": {
    headline: "British glass. Hand tested in the UK.",
    description: "S40i+. T50i+. Endura S10i+. Falcon Optical Systems \u2014 HOYA FCD1A ED glass, no-charge no-time-limit warranty.",
    story: [
      "Falcon is a British optics house. Glass is HOYA FCD1A ED. Every scope is hand tested in the UK. Recoil-tested through .338 Lapua and .50 BMG. Warranty has no clock on it.",
      "S40i+ is the FFP competition scope, 5-40\u00d756, 34 mm tube, 30 MRAD elevation. T50i+ is the 2025 update: 5-50\u00d760, aluminium flip covers, unrestricted zero stop. Endura S10i+ when the rifle has to stay light.",
    ],
    collectionTitle: "The scopes.",
    models: [
      { slug: "falcon-s40i", name: "S40i+", line: "5-40\u00d756 FFP. HOYA FCD1A ED. 34 mm tube. 30 MRAD elevation.", image: "/images/configurator/falcon-s40i.png" },
      { slug: "falcon-t50i", name: "T50i+", line: "5-50\u00d760. 2025 update. Aluminium flip covers. Unrestricted zero stop.", image: "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg" },
      { slug: "falcon-endura-s10i", name: "Endura S10i+", line: "The light Falcon when the rifle cannot carry a 1.1 kg scope.", image: "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg" },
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
