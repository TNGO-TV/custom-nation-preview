/** Brand-first sales copy for exclusive pages. Captions are model names only. */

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
};

const ibiModels: Record<string, string> = {
  workshop: "IBI Precision Systems",
  stainless: "Stainless barrels",
  carbon: "Carbon barrels",
  rimfire: "Rimfire barrels",
  hmb: "HMB action",
};

const falconModels: Record<string, string> = {
  s40: "S40i+",
  t50: "T50i+",
  endura: "Endura S10i+",
  s10: "Endura S10i+",
};

const voereModels: Record<string, string> = {
  "lbw-hunter": "LBW Hunter",
  "hunter-deluxe": "Hunter Deluxe",
  "victor-3-rimfire": "Victor 3 Rimfire",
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
    headline: "BUILT IN PALMERSTON NORTH.",
    description: "The Hybrid. Project X. Project X Hunter. Project X Carbon Hunter. Designed and made in New Zealand.",
    story: [
      "Dan Hardy started as a New Zealand Army weapons engineer. In Palmerston North his team still designs, machines and builds the rifles that carry his name.",
      "Four platforms. One workshop. Hybrid for a switch-barrel hunting gun. Project X when you want the long-range carbon rifle. Hunter and Carbon Hunter when the country gets steep.",
    ],
    collectionTitle: "THE RIFLES.",
    models: [
      { slug: "hardy-hybrid", name: "The Hybrid", line: "A switch-barrel hunting rifle from the same shop that machines it.", image: "/images/brand-photography/hardy/hardy-rifle-hybrid.jpg" },
      { slug: "hardy-project-x", name: "Project X", line: "The long-range carbon rifle.", image: "/images/brand-photography/hardy/hardy-rifle-project-x.jpg" },
      { slug: "hardy-project-x-hunter", name: "Project X Hunter", line: "Project X, cut for steep country.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-hunter.jpg" },
      { slug: "hardy-project-x-carbon-hunter", name: "Project X Carbon Hunter", line: "Light enough for the hill. Still a Project X.", image: "/images/brand-photography/hardy/hardy-rifle-project-x-carbon-hunter.jpg" },
    ],
    cta: { label: "Build a Hardy rifle", href: "/customise?lock=hardy" },
    captionFor: (src, fallback) => modelCaption(hardyModels, src, fallback || "Hardy Rifle"),
    allowFilm: noOutsideBrand,
  },
  grayboe: {
    headline: "THE PEOPLE\u2019S RIFLESTOCK.",
    description: "Flagstaff. Halo. Phoenix 2. Core. Four American stocks. Pick the stock. We build the rifle.",
    story: [
      "Ryan McMillan grew up in the McMillan stock shop. In 2014 he set out to make a stock more people could actually get on a rifle. Grayboe launched in 2016.",
      "Flagstaff for the hunting rifle. Halo when you want more adjustability. Phoenix 2 for a chassis that still looks like a stock. Core when you want forged carbon or fiberglass in the hand.",
    ],
    collectionTitle: "THE STOCKS.",
    models: [
      { slug: "grayboe-flagstaff", name: "Flagstaff", line: "The hunting stock.", image: "/images/brand-photography/grayboe/flagstaff-field.jpg" },
      { slug: "grayboe-halo", name: "Halo", line: "More adjustability when the rifle has to fit the shooter.", image: "/images/brand-photography/grayboe/halo-field.jpg" },
      { slug: "grayboe-phoenix-2", name: "Phoenix 2", line: "A chassis that still looks like a stock.", image: "/images/brand-photography/grayboe/phoenix-field.jpg" },
      { slug: "grayboe-core", name: "Core", line: "Forged carbon or fiberglass in the hand.", image: "/images/brand-photography/grayboe/core-carbon.jpg" },
    ],
    cta: { label: "Build on a Grayboe", href: "/customise?lock=grayboe" },
    captionFor: (src, fallback) => modelCaption(grayboeModels, src, fallback || "Grayboe"),
    allowFilm: noOutsideBrand,
  },
  "international-barrels": {
    headline: "CUT IN CHILLIWACK.",
    description: "Stainless. Carbon. Rimfire. Barrelled actions. IBI designs, makes and tests them in British Columbia.",
    story: [
      "International Barrels \u2014 IBI Precision Systems \u2014 builds match barrels and actions in Chilliwack. The steel stays in the same building from blank to test.",
      "Stainless for the working barrel. Carbon when weight matters. Rimfire when the job is small-bore. Or an action already barrelled.",
    ],
    collectionTitle: "THE BARRELS.",
    models: [
      { slug: "ibi-stainless-barrels", name: "Stainless barrels", line: "The working tube. Cut and tested in the same building.", image: "/images/brand-photography/international-barrels/workshop-detail.jpg" },
      { slug: "ibi-carbon-barrels", name: "Carbon barrels", line: "When the rifle has to stay light.", image: "/images/brand-photography/international-barrels/workshop-equipment.jpg" },
      { slug: "ibi-rimfire-barrels", name: "Rimfire barrels", line: "Small-bore from the same shop.", image: "/images/brand-photography/international-barrels/ibi-rimfire-prefit.jpg" },
      { slug: "ibi-barrelled-actions", name: "Barrelled actions", line: "Action and barrel already together.", image: "/images/brand-photography/international-barrels/ibi-hmb-action.jpg" },
    ],
    cta: { label: "Build with an IBI barrel", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(ibiModels, src, fallback || "IBI"),
    allowFilm: noOutsideBrand,
  },
  "american-rifle-company": {
    headline: "ENGINEERING WITH ITS OWN IDEAS.",
    description: "The Coup de Gr\u00e2ce action and the Xylo chassis. American Rifle Company, built the way they think a rifle should be built.",
    story: [
      "American Rifle Company starts from the mechanism, not from a catalogue page. The Coup de Gr\u00e2ce is the action. Xylo is the chassis.",
      "If the rifle in your head needs an ARC action or an ARC chassis, start the build with those two parts.",
    ],
    collectionTitle: "THE ACTION AND THE CHASSIS.",
    models: [
      { slug: "arc-coup-de-grace", name: "Coup de Gr\u00e2ce", line: "The action. Name the bolt face when you build.", image: "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace.jpg" },
      { slug: "arc-xylo", name: "Xylo", line: "The chassis that holds it.", image: "/images/brand-photography/american-rifle-company/american-rifle-company-xylo.jpg" },
    ],
    cta: { label: "Build with ARC", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(arcModels, src, fallback || "American Rifle Company"),
    allowFilm: noOutsideBrand,
  },
  voere: {
    headline: "FAMILY OWNED IN AUSTRIA.",
    description: "LBW Hunter. Hunter Deluxe. Victor 3. Victor 3 Rimfire. X5. X3. M2. Alpha. VOERE rifles from a family workshop in Kufstein.",
    story: [
      "VOERE is an Austrian family company. The rifles come out of Kufstein \u2014 hunting rifles and sporting rifles from the same house that also cuts parts for work that cannot accept slop.",
      "LBW Hunter and Hunter Deluxe for the hill. Victor 3 when you want the modular short-action rifle, including rimfire. X5 and X3 when the shot is long. M2 when the rifle has to work like a duty gun. Alpha when you want the match rifle.",
    ],
    collectionTitle: "THE RIFLES.",
    models: [
      { slug: "voere-lbw-hunter", name: "LBW Hunter", line: "The hunting rifle from Kufstein.", image: "/images/brand-photography/voere/voere-lbw-hunter.jpg" },
      { slug: "voere-hunter-deluxe", name: "Hunter Deluxe", line: "The same line, finished for the hill.", image: "/images/brand-photography/voere/voere-hunter-deluxe.jpg" },
      { slug: "voere-victor-3", name: "Victor 3", line: "The modular short-action rifle.", image: "/images/brand-photography/voere/voere-victor-3.jpg" },
      { slug: "voere-victor-3-rimfire", name: "Victor 3 Rimfire", line: "Victor 3 when the job is .22.", image: "/images/brand-photography/voere/voere-victor-3-rimfire.jpg" },
      { slug: "voere-x5", name: "X5", line: "When the shot is long.", image: "/images/brand-photography/voere/voere-x5.jpg" },
      { slug: "voere-x3", name: "X3", line: "Long-range from the same house.", image: "/images/brand-photography/voere/voere-x3.jpg" },
      { slug: "voere-m2", name: "M2", line: "A rifle that has to work like a duty gun.", image: "/images/brand-photography/voere/voere-m2.jpg" },
      { slug: "voere-alpha", name: "Alpha", line: "The match rifle.", image: "/images/brand-photography/voere/voere-alpha.jpg" },
    ],
    cta: { label: "Talk to us about a VOERE", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(voereModels, src, fallback || "VOERE"),
    allowFilm: noOutsideBrand,
  },
  "hst-mechanik": {
    headline: "HAHN. GERMAN ENGINEERING.",
    description: "The A30 action. Hahn Systeme und Technik \u2014 a family machine shop that built a rifle action because they already knew how to cut steel.",
    story: [
      "HST is Hahn Systeme und Technik. The Hahn family ran precision work for other industries before Wolfgang Hahn put that shop onto a bolt action.",
      "The A30 is the action. Name the bolt face when you build.",
    ],
    collectionTitle: "THE A30.",
    models: [{ slug: "hst-a30", name: "A30", line: "The Hahn action. Name the bolt face when you build.", image: "/images/brand-photography/hst-mechanik/hst-a30.jpg" }],
    cta: { label: "Build with an HST action", href: "/customise" },
    captionFor: (src) => (src.includes("a30") ? "A30" : "HST Mechanik"),
    allowFilm: noOutsideBrand,
  },
  "falcon-optics": {
    headline: "BRITISH GLASS. BUILT TO COMPETE.",
    description: "S40i+. T50i+. Endura S10i+. Falcon Optical Systems \u2014 scopes you put on a rifle you intend to shoot hard.",
    story: [
      "Falcon is a British optics house. Three scopes on this page: S40i+, T50i+ and Endura S10i+.",
      "S40i+ for the working precision rifle. T50i+ when you want more scope. Endura S10i+ when the rifle has to stay light.",
    ],
    collectionTitle: "THE SCOPES.",
    models: [
      { slug: "falcon-s40i", name: "S40i+", line: "The working precision scope.", image: "/images/originals/falcon-s40i-stock.jpg" },
      { slug: "falcon-t50i", name: "T50i+", line: "When you want more scope.", image: "/images/originals/falcon-t50i-right.jpg" },
      { slug: "falcon-endura-s10i", name: "Endura S10i+", line: "When the rifle has to stay light.", image: "/images/originals/falcon-s10i-leaves.jpg" },
    ],
    cta: { label: "Add a Falcon to the build", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(falconModels, src, fallback || "Falcon"),
    allowFilm: noOutsideBrand,
  },
};

export function salesFor(slug: string): BrandSales | undefined {
  return brandSales[slug];
}
