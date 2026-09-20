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
  "hybrid-hero": "The Hybrid",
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
  "victor-3-rimfire": "Victor 3 Rimfire",
  "lbw-hunter": "LBW Hunter",
  "hunter-deluxe": "Hunter Deluxe",
  "victor-3": "Victor 3",
  alpha: "Alpha",
  m2: "M2",
  x3: "X3",
  x5: "X5",
};

const mdtModels: Record<string, string> = {
  "hero-one": "MDT TAC",
  drt: "DRT Chassis System",
  "acc-elite": "ACC Elite",
  "acc-premier": "ACC Premier GEN2",
  premier: "ACC Premier GEN2",
  mdt: "MDT TAC",
};

const arcModels: Record<string, string> = {
  "coup-de-grace": "Coup de Gr\u00e2ce",
  xylo: "Xylo",
};

export const brandSales: Record<string, BrandSales> = {
  hardy: {
    headline: "Precision-crafted hunting rifles.",
    description: "Designed for marksmen. Trusted by hunters worldwide.",
    story: [
      "In a quiet corner of New Zealand, Hardy Rifle Engineering was born from a belief that rifles should be made with as much intention as they’re carried. Built in-house, Hardy rifles are a blend of modern innovation and traditional craftsmanship, trusted by those who know the difference.",
      "The Hybrid is the ultimate switch-barrel rifle. Project X locks that engineering to one calibre. Project X Hunter and Project X Carbon Hunter cut the weight for steep country.",
    ],
    collectionTitle: "The rifles.",
    heroImage: "/images/brand-photography/hardy/hardy-rifle-hybrid-hero-custom-nation.jpg",
    models: [
      { slug: "hardy-hybrid", name: "The Hybrid", line: "The ultimate switch barrel rifle.", image: "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg" },
      { slug: "hardy-project-x", name: "Project X", line: "Hybrid technology, without the interchangeable barrel.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-custom-nation.jpg" },
      { slug: "hardy-project-x-hunter", name: "Project X Hunter", line: "The lightest rifle they produce. Long days, steep ground.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-hunter-custom-nation.jpg" },
      { slug: "hardy-project-x-carbon-hunter", name: "Project X Carbon Hunter", line: "The same shop, purpose-built for traditional hunting country.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-carbon-hunter-custom-nation.jpg" },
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
    description: "It’s more than a rifle stock.",
    story: [
      "American stocks. Flagstaff, Phoenix 2, Halo, Core.",
    ],
    heroImage: "/images/brand-photography/grayboe/flagstaff-hero.jpg",
    collectionTitle: "The stocks.",
    models: [
      { slug: "grayboe-flagstaff", name: "Flagstaff", image: "/images/brand-photography/grayboe/flagstaff-hero.jpg" },
      { slug: "grayboe-phoenix-2", name: "Phoenix 2", image: "/images/brand-photography/grayboe/phoenix-hero.jpg" },
      { slug: "grayboe-halo", name: "Halo", image: "/images/brand-photography/grayboe/halo-hero.jpg" },
      { slug: "grayboe-core", name: "The Core", image: "/images/brand-photography/grayboe/eagle-hero.jpg" },
    ],
    cta: { label: "Build on a Grayboe", href: "/customise?lock=grayboe" },
    captionFor: (src, fallback) => modelCaption(grayboeModels, src, fallback || "Grayboe"),
    allowFilm: noOutsideBrand,
    gallery: [
      { src: "/images/brand-photography/grayboe/halo-hero.jpg", caption: "Halo" },
      { src: "/images/brand-photography/grayboe/flagstaff-hero.jpg", caption: "Flagstaff" },
      { src: "/images/brand-photography/grayboe/phoenix-hero.jpg", caption: "Phoenix 2" },
      { src: "/images/brand-photography/grayboe/eagle-hero.jpg", caption: "Core" },
    ],
  },
  "international-barrels": {
    headline: "When winning matters.",
    description: "Precision is a mindset.",
    story: ["Precision barrels and bolt actions."],
    heroImage: "/images/brand-photography/international-barrels/hmb-6.jpg",
    collectionTitle: "Barrels and actions.",
    models: [
      { slug: "ibi-stainless-barrels", name: "Stainless Steel", image: "/images/brand-photography/barrels/stainless-steel-house.jpg" },
      { slug: "ibi-carbon-barrels", name: "Carbon Fiber", image: "/images/brand-photography/barrels/carbon-fiber-house.jpg" },
      { slug: "ibi-rimfire-barrels", name: "Rimfire Prefit", image: "/images/brand-photography/international-barrels/rimfire-drop-in.jpg" },
      { slug: "ibi-deuce", name: "Deuce 2.0", image: "/images/brand-photography/international-barrels/deuce-left-ss.jpg" },
      { slug: "ibi-hmb", name: "HMB Tactical", image: "/images/brand-photography/international-barrels/ultimatum-hmb-tactical.jpg" },
    ],
    cta: { label: "Build with IBI", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(ibiModels, src, fallback || "IBI"),
    allowFilm: noOutsideBrand,
    gallery: [
      { src: "/images/brand-photography/international-barrels/deuce-left-nitride.jpg", caption: "Deuce 2.0" },
      { src: "/images/brand-photography/international-barrels/deuce-right-ss.jpg", caption: "Deuce" },
      { src: "/images/brand-photography/international-barrels/hmb-6.jpg", caption: "HMB" },
      { src: "/images/brand-photography/international-barrels/rimfire-prefit-alt.jpg", caption: "Rimfire" },
    ],
  },
  "american-rifle-company": {
    headline: "Dispatching the competition.",
    description: "The Coup de Grâce. Maximum shootability from the Xylo.",
    story: [
      "American Rifle Company seeks truth about technical fundamentals, then engineers high performance and reliable quality from that. The Coup de Grâce bolt strips in the field without tools. Sixteen parts. Seventy-degree throw. Integral lug and a 20 MOA rail.",
      "Xylo: maximum shootability from superior ergonomics and rapid adjustability. One-piece 7075. Walnut grip. Comb and length of pull move. Drop-in for the Coup de Grâce. Also takes a 700 clone.",
    ],
    heroImage: "/images/brands/arc/xylo-lifestyle.jpg",
    collectionTitle: "The action and the chassis.",
    models: [
      { slug: "arc-coup-de-grace", name: "Coup de Grâce", image: "/images/brands/arc/coupe-de-grace-bolt-action.png" },
      { slug: "arc-xylo", name: "Xylo", image: "/images/brands/arc/xylo-chassis.png" },
    ],
    cta: { label: "Build with ARC", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(arcModels, src, fallback || "American Rifle Company"),
    allowFilm: noOutsideBrand,
    gallery: [
      { src: "/images/brands/arc/xylo-walnut-grip.png", caption: "Walnut grip" },
      { src: "/images/brands/arc/xylo-cheek-adjustment.png", caption: "Cheek" },
      { src: "/images/brands/arc/xylo-magazine-well.png", caption: "Magazine well" },
      { src: "/images/brands/arc/xylo-level.png", caption: "Level" },
    ],
  },
  voere: {
    headline: "Tradition. Technology.",
    description: "Precision from Austria.",
    story: ["Kufstein rifles."],
    heroImage: "/images/brand-photography/voere/action-days-1.jpg",
    collectionTitle: "Action Days.",
    models: [
      { slug: "voere-lbw-hunter", name: "LBW Hunter", image: "/images/brand-photography/voere/lbw-action.jpg" },
      { slug: "voere-hunter-deluxe", name: "Hunter Deluxe", image: "/images/brand-photography/voere/lbw-stock.jpg" },
      { slug: "voere-victor-3", name: "Victor 3", image: "/images/brand-photography/voere/victor-side.jpg" },
      { slug: "voere-x5", name: "X5", image: "/images/brand-photography/voere/x5-trigger.jpg" },
      { slug: "voere-x3", name: "X3", image: "/images/brand-photography/voere/x3-action.jpg" },
      { slug: "voere-m2", name: "M2", image: "/images/brand-photography/voere/m2-stock.jpg" },
    ],
    cta: { label: "Talk to us about a VOERE", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(voereModels, src, fallback || "VOERE"),
    allowFilm: noOutsideBrand,
    gallery: [
      { src: "/images/brand-photography/voere/action-days-1.jpg", caption: "Action Days" },
      { src: "/images/brand-photography/voere/action-days-2.jpg", caption: "Action Days" },
      { src: "/images/brand-photography/voere/action-days-3.jpg", caption: "Action Days" },
      { src: "/images/brand-photography/voere/action-days-4.jpg", caption: "Action Days" },
      { src: "/images/brand-photography/voere/lbw-action.jpg", caption: "LBW" },
      { src: "/images/brand-photography/voere/x3-action.jpg", caption: "X3" },
      { src: "/images/brand-photography/voere/victor-side.jpg", caption: "Victor 3" },
      { src: "/images/brand-photography/voere/m2-stock.jpg", caption: "M2" },
    ],
  },
  "hst-mechanik": {
    headline: "We don’t just talk about precision — we deliver it.",
    description: "Hahn Systems and Technology. Uncompromising quality in hunting and shooting sports.",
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
    headline: "Built to compete.",
    description: "British glass. Hand tested in the UK.",
    story: [
      "Falcon Optical Systems is a British optics house. Every scope is hand tested in the UK. Recoil-tested through .338 Lapua and .50 BMG. The warranty does not run out because a year ended.",
      "S40i+ is the competition scope we know. T50i+ is the later, higher-magnification tube. Endura S10i+ when the rifle cannot carry a heavy optic.",
    ],
    collectionTitle: "The scopes.",
    models: [
      { slug: "falcon-s40i", name: "S40i+", line: "First focal plane. The competition scope we put on a working rifle.", image: "/images/falcon-s40i.jpg" },
      { slug: "falcon-t50i", name: "T50i+", line: "More magnification. Aluminium flip covers. A stop that does not fight you.", image: "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg" },
      { slug: "falcon-endura-s10i", name: "Endura S10i+", line: "When the rifle has to stay light and the glass still has to work.", image: "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg" },
    ],
    cta: { label: "Add a Falcon to the build", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(falconModels, src, fallback || "Falcon"),
    allowFilm: noOutsideBrand,
    gallery: [
      { src: "/images/originals/falcon-s10i-leaves.jpg", caption: "In country" },
      { src: "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg", caption: "T50i+" },
      { src: "/images/falcon-s40i.jpg", caption: "S40i+" },
      { src: "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg", caption: "Endura S10i+" },
    ],
  },
  mdt: {
    headline: "Founded on a passion for precision & Innovation",
    description: "MDT TAC chassis systems — DRT, ACC Elite, and ACC Premier GEN2. Custom Nation quotes MDT in South Africa.",
    story: [
      "MDT was born out of a single purpose: to provide better value and better accuracy for precision rifles. The first MDT chassis was developed from the ground up based on the needs of shooters.",
      "Today, MDT chassis, magazines and accessories are still developed the same way. Custom Nation quotes the line in South Africa from the book we hold.",
    ],
    collectionTitle: "The chassis.",
    heroImage: "/images/brands/mdt/root/MDT-Hero-One.jpg",
    models: [
      { slug: "mdt-drt-chassis-system", name: "DRT Chassis System", line: "Dead Right There. Magnesium chassis for the night stalk.", image: "/images/brands/mdt/drt/DRT-Hero-One.jpg" },
      { slug: "mdt-acc-elite", name: "ACC Elite", line: "Built to win. The #1 chassis in the PRS.", image: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp" },
      { slug: "mdt-acc-premier-gen2", name: "ACC Premier GEN2", line: "All-round refresh — compact 15\" forend.", image: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp" },
    ],
    cta: { label: "Talk to us about MDT", href: "/customise?lock=mdt" },
    captionFor: (src, fallback) => modelCaption(mdtModels, src, fallback || "MDT TAC"),
    allowFilm: noOutsideBrand,
    gallery: [
      { src: "/images/brands/mdt/root/MDT-Hero-One.jpg", caption: "MDT TAC" },
      { src: "/images/brands/mdt/drt/DRT-Hero-One.jpg", caption: "DRT Chassis System" },
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp", caption: "ACC Elite" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp", caption: "ACC Premier GEN2" },
    ],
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
