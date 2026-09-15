/** Brand-first sales copy for exclusive pages. Captions are model names only. */

export type BrandSales = {
  headline: string;
  description: string;
  story: string[];
  collectionTitle: string;
  cta?: { label: string; href: string };
  captionFor: (src: string, fallback?: string) => string;
  allowFilm: (title: string, description?: string) => boolean;
};

function modelCaption(map: Record<string, string>, src: string, fallback = "") {
  const file = src.split("/").pop() || "";
  for (const [needle, label] of Object.entries(map)) {
    if (file.includes(needle) || src.includes(needle)) return label;
  }
  return fallback.replace(/\s[—–-]\s.*$/, "").replace(/\s*—\s.*$/, "").trim();
}

function noOutsideBrand(title: string, description = "") {
  const text = `${title} ${description}`.toLowerCase();
  if (text.includes("take 6") || text.includes("take-6")) return false;
  if (text.includes("custom nation") || text.includes("tactical nation")) return false;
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
};

const falconModels: Record<string, string> = {
  s40: "S40i+",
  t50: "T50i+",
  endura: "Endura S10i+",
  s10: "Endura S10i+",
};

const voereModels: Record<string, string> = {
  "victor-3-rimfire": "Victor 3 Rimfire",
  "victor-3": "Victor 3 Alpha",
  m2: "M2",
  x3: "X3",
  x5: "X5",
};

const arcModels: Record<string, string> = {
  "coup-de-grace": "Coup de Grâce",
  xylo: "Xylo",
};

export const brandSales: Record<string, BrandSales> = {
  hardy: {
    headline: "BUILT IN PALMERSTON NORTH.",
    description: "The Hybrid. Project X. Project X Hunter. Project X Carbon Hunter. Designed and made in New Zealand.",
    story: [
      "Dan Hardy started as a New Zealand Army weapons engineer. In Palmerston North his team still designs, machines and builds the rifles that carry his name.",
      "Four platforms. One workshop. If you want a Hardy, start with the rifle — Hybrid for a switch-barrel hunting gun, Project X when you want the long-range carbon rifle, Hunter and Carbon Hunter when the country gets steep.",
    ],
    collectionTitle: "THE RIFLES.",
    cta: { label: "Build a Hardy rifle", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(hardyModels, src, fallback || "Hardy Rifle"),
    allowFilm: noOutsideBrand,
  },
  grayboe: {
    headline: "THE PEOPLE’S RIFLESTOCK.",
    description: "Flagstaff. Halo. Phoenix 2. Core. Four American stocks. Pick the stock. We build the rifle.",
    story: [
      "Ryan McMillan grew up in the McMillan stock shop. In 2014 he set out to make a stock more people could actually get on a rifle. Grayboe launched in 2016.",
      "Flagstaff for the hunting rifle. Halo when you want more adjustability. Phoenix 2 for a chassis that still looks like a stock. Core when you want forged carbon or fiberglass in the hand. Colour comes next.",
    ],
    collectionTitle: "THE STOCKS.",
    cta: { label: "Build on a Grayboe", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(grayboeModels, src, fallback || "Grayboe"),
    allowFilm: noOutsideBrand,
  },
  "international-barrels": {
    headline: "CUT IN CHILLIWACK.",
    description: "Stainless. Carbon. Rimfire. Barrelled actions. IBI designs, makes and tests them in British Columbia.",
    story: [
      "International Barrels — IBI Precision Systems — builds match barrels and actions in Chilliwack. The steel stays in the same building from blank to test.",
      "Choose a contour, a length, a calibre and a thread. Stainless for the working barrel, carbon when weight matters, rimfire when the job is small-bore, or an HMB action already barrelled.",
    ],
    collectionTitle: "THE BARRELS.",
    cta: { label: "Build with an IBI barrel", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(ibiModels, src, fallback || "IBI"),
    allowFilm: noOutsideBrand,
  },
  "american-rifle-company": {
    headline: "ENGINEERING WITH ITS OWN IDEAS.",
    description: "The Coup de Grâce action and the Xylo chassis. American Rifle Company, built the way they think a rifle should be built.",
    story: [
      "American Rifle Company starts from the mechanism, not from a catalogue page. The Coup de Grâce is the action. Xylo is the chassis.",
      "If the rifle in your head needs an ARC action or an ARC chassis, say so in the build. We will quote the parts that belong together.",
    ],
    collectionTitle: "THE ACTION AND THE CHASSIS.",
    cta: { label: "Build with ARC", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(arcModels, src, fallback || "American Rifle Company"),
    allowFilm: noOutsideBrand,
  },
  voere: {
    headline: "FROM KUFSTEIN.",
    description: "Victor 3. M2. X3. X5. Austrian rifles from a workshop that also builds for other industries that cannot accept slop.",
    story: [
      "VOERE makes hunting and sporting rifles in Kufstein. The same factory works to tolerances that have nothing to do with a showroom.",
      "Victor 3 if you want the modular hunting rifle. M2 when the job is tactical. X3 and X5 when the rifle has to stay compact without giving up the shot.",
    ],
    collectionTitle: "THE RIFLES.",
    captionFor: (src, fallback) => modelCaption(voereModels, src, fallback || "VOERE"),
    allowFilm: noOutsideBrand,
  },
  "hst-mechanik": {
    headline: "HAHN. GERMAN ENGINEERING.",
    description: "The A30 action. Hahn Systeme und Technik — a family machine shop that built a rifle action because they already knew how to cut steel.",
    story: [
      "HST is Hahn Systeme und Technik. The Hahn family ran precision work for other industries before Wolfgang Hahn put that shop onto a bolt action.",
      "The A30 is the action in this collection. Short action. Name the bolt face when you build.",
    ],
    collectionTitle: "THE A30.",
    cta: { label: "Build with an HST action", href: "/customise" },
    captionFor: (src) => (src.includes("a30") ? "A30" : "HST Mechanik"),
    allowFilm: noOutsideBrand,
  },
  "falcon-optics": {
    headline: "BRITISH GLASS. BUILT TO COMPETE.",
    description: "S40i+. T50i+. Endura S10i+. Falcon Optical Systems — scopes you can put on a rifle you intend to shoot hard.",
    story: [
      "Falcon is a British optics house. The glass in this collection is the S40i+ and Endura S10i+ they test in the UK, and the T50i+ beside them.",
      "S40i+ for the working precision rifle. T50i+ when you want more scope. Endura S10i+ when the rifle has to stay light. Fit the optic in the build.",
    ],
    collectionTitle: "THE SCOPES.",
    cta: { label: "Add a Falcon to the build", href: "/customise" },
    captionFor: (src, fallback) => modelCaption(falconModels, src, fallback || "Falcon"),
    allowFilm: noOutsideBrand,
  },
};

export function salesFor(slug: string): BrandSales | undefined {
  return brandSales[slug];
}
