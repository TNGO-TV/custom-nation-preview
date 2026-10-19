import { photos } from "./configurator-photos.ts";

export type PhotoCard = {
  id: string;
  name: string;
  image: string;
  /** Hero / summary preview — must differ from `image` when both show. */
  preview?: string;
  logo?: boolean;
  /** Drive tile number. The builder shows the name, not this code. */
  code?: string;
};

export type ColourChip = { id: string; name: string; image?: string };

export type StockModel = PhotoCard & { colours?: ColourChip[] };

export const BUILDER_STEPS = [
  { id: "stock", title: "Stock" },
  { id: "action", title: "Action" },
  { id: "barrel", title: "Barrel" },
  { id: "trigger", title: "Trigger" },
  /** Optional. Next is always offered, so the client can skip straight to Review. */
  { id: "accessories", title: "Glass & accessories" },
  { id: "review", title: "Review" },
  { id: "submit", title: "Quote" },
] as const;

const GB = "/images/brand-photography/grayboe";
const IBI_HOUSE = "/images/brand-photography/international-barrels";
const HARDY_HOUSE = "/images/brand-photography/hardy";
const ARC = "/images/brand-photography/american-rifle-company";
const HST = "/images/brand-photography/hst-mechanik";
const BARREL_HOUSE = "/images/brand-photography/barrels";
const FALCON = "/images/brand-photography/falcon";
/** Coup de Grâce action stills. Xylo files are the stock, not this action. */
const ARC_ACTION = `${ARC}/american-rifle-company-coup-de-grace-custom-nation.jpg`;
const ARC_ACTION_FIELD = `${ARC}/american-rifle-company-coup-de-grace-a-custom-nation.jpg`;
/** HMB action stills. Deuce and the barrels/ house files are barrels. */
const IBI_ACTION = `${IBI_HOUSE}/ibi-hmb-action-custom-nation.jpg`;
const IBI_ACTION_FIELD = `${IBI_HOUSE}/ultimatum-hmb-ss.jpg`;
const HARDY_BARREL = `${BARREL_HOUSE}/hardy-carbon-fiber-house.jpg`;
const TRIGGER_PHOTO = "/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg";
const GLASS_LEAD = `${FALCON}/falcon-s40i-plus-custom-nation.jpg`;

/** Four stock houses. Filenames come from configurator-photos.ts. */
export const STOCK_FAMILIES: PhotoCard[] = [
  { id: "grayboe", name: "Grayboe", image: photos.stock.grayboe, code: "ST-01" },
  { id: "kroseg", name: "Kroseg", image: photos.stock.kroseg, code: "ST-02" },
  { id: "arc", name: "ARC", image: photos.stock.arc, code: "ST-03" },
  { id: "mdt", name: "MDT", image: photos.stock.mdt, code: "ST-04" },
];

export const GRAYBOE_MODELS: (PhotoCard & { colours: ColourChip[] })[] = [
  {
    id: "flagstaff",
    name: "Flagstaff",
    image: photos.grayboe.flagstaff,
    code: "GB-01",
    colours: [
      { id: "black", name: "Black", image: photos.grayboe.flagstaffBlack },
      { id: "timber", name: "Timber", image: photos.grayboe.flagstaffTimber },
      { id: "sonoran", name: "Sonoran", image: photos.grayboe.flagstaffSonoran },
      { id: "alpine", name: "Alpine", image: photos.grayboe.flagstaffAlpine },
      { id: "pine", name: "Pine", image: photos.grayboe.flagstaffPine },
    ],
  },
  {
    id: "halo",
    name: "Halo",
    image: photos.grayboe.halo,
    code: "GB-02",
    colours: [
      { id: "black", name: "Black", image: photos.grayboe.haloBlack },
      { id: "timber", name: "Timber", image: photos.grayboe.haloTimber },
      { id: "sonoran", name: "Sonoran", image: photos.grayboe.haloSonoran },
      { id: "alpine", name: "Alpine", image: photos.grayboe.haloAlpine },
    ],
  },
  {
    id: "phoenix-2",
    name: "Phoenix 2",
    image: photos.grayboe.phoenix2,
    code: "GB-03",
    colours: [
      { id: "black-web", name: "Black Web", image: photos.grayboe.phoenixBlack },
      { id: "olive-web", name: "Olive Web", image: photos.grayboe.phoenixOlive },
      { id: "tan-web", name: "Tan Web", image: photos.grayboe.phoenixTanBlack },
      { id: "woodland", name: "Woodland", image: photos.grayboe.phoenixWoodland },
      { id: "orange", name: "Hunter Orange", image: photos.grayboe.phoenixOrange },
    ],
  },
  {
    id: "core",
    name: "Core",
    image: photos.grayboe.core,
    code: "GB-04",
    colours: [
      { id: "dune", name: "Dune", image: photos.grayboe.coreDune },
      { id: "gap", name: "GAP", image: photos.grayboe.coreGap },
      { id: "orange", name: "Hunter Orange", image: photos.grayboe.coreOrange },
      { id: "ranger", name: "Ranger Green", image: photos.grayboe.coreRanger },
      { id: "kodiak", name: "Kodiak", image: photos.grayboe.coreKodiak },
      { id: "gunner", name: "Gunner Gray", image: photos.grayboe.coreGunner },
    ],
  },
];

const KROSEG_COLOURS: ColourChip[] = [
  { id: "carbon-black", name: "Carbon Black", image: photos.kroseg.carbonBlack },
  { id: "hybrid", name: "Hybrid", image: photos.kroseg.hybrid },
  { id: "tundra", name: "Tundra", image: photos.kroseg.tundra },
  { id: "forest", name: "Forest", image: photos.kroseg.forest },
];

/** Hunter, Competition, Tactical. Colours are shared across the three models. */
export const KROSEG_MODELS: StockModel[] = [
  { id: "hunter", name: "Hunter", image: photos.kroseg.hunter, code: "HY-01", colours: KROSEG_COLOURS },
  { id: "competition", name: "Competition", image: photos.kroseg.competition, code: "HY-02", colours: KROSEG_COLOURS },
  { id: "tactical", name: "Tactical", image: photos.kroseg.tactical, code: "HY-03", colours: KROSEG_COLOURS },
];

/** Colours are per model. HNT26 has no FDE. */
export const MDT_MODELS: StockModel[] = [
  {
    id: "elite",
    name: "Elite",
    image: photos.mdt.eliteBlack,
    code: "MD-01",
    colours: [
      { id: "titanium-blue", name: "Titanium Blue", image: photos.mdt.eliteTitaniumBlue },
      { id: "fde", name: "FDE", image: photos.mdt.eliteFde },
      { id: "black", name: "Black", image: photos.mdt.eliteBlack },
    ],
  },
  {
    id: "premier-gen-2",
    name: "Premier Gen 2",
    image: photos.mdt.premierBlack,
    code: "MD-02",
    colours: [
      { id: "black", name: "Black", image: photos.mdt.premierBlack },
      { id: "fde", name: "FDE", image: photos.mdt.premierFde },
      { id: "charcoal-green", name: "Charcoal Green", image: photos.mdt.premierCharcoalGreen },
    ],
  },
  {
    id: "hnt26",
    name: "HNT26",
    image: photos.mdt.hnt26Black,
    code: "MD-03",
    colours: [
      { id: "black-carbon-fibre", name: "Black Carbon Fibre", image: photos.mdt.hnt26Black },
      { id: "cobalt-green", name: "Cobalt Green", image: photos.mdt.hnt26CobaltGreen },
    ],
  },
  {
    id: "tmbr-core",
    name: "TMBR Core",
    image: photos.mdt.tmbrWalnut,
    code: "MD-04",
    colours: [
      { id: "walnut", name: "Walnut", image: photos.mdt.tmbrWalnut },
      { id: "charcoal", name: "Charcoal", image: photos.mdt.tmbrCharcoal },
    ],
  },
  {
    id: "drt",
    name: "DRT",
    image: photos.mdt.drtBlack,
    code: "MD-05",
    colours: [
      { id: "black", name: "Black", image: photos.mdt.drtBlack },
      { id: "fde", name: "FDE", image: photos.mdt.drtFde },
    ],
  },
];

export const HARDY_STOCKS: PhotoCard[] = [
  {
    id: "hybrid",
    name: "Hybrid",
    image: `${HARDY_HOUSE}/hardy-rifle-hybrid-custom-nation.jpg`,
    preview: `${HARDY_HOUSE}/hybrid-forest.jpg`,
  },
  {
    id: "project-x",
    name: "Project X",
    image: `${HARDY_HOUSE}/hardy-rifle-project-x-custom-nation.jpg`,
    preview: `${HARDY_HOUSE}/hardy-rifle-project-x-hunter-custom-nation.jpg`,
  },
  {
    id: "project-x-hunter",
    name: "Project X Hunter",
    image: `${HARDY_HOUSE}/hardy-rifle-project-x-hunter-custom-nation.jpg`,
    preview: `${HARDY_HOUSE}/carbon-hunter.jpg`,
  },
  {
    id: "project-x-carbon-hunter",
    name: "Carbon Hunter",
    image: `${HARDY_HOUSE}/carbon-hunter.jpg`,
    preview: `${HARDY_HOUSE}/hardy-rifle-hybrid-hero-custom-nation.jpg`,
  },
];

export const ACTION_BRANDS: PhotoCard[] = [
  { id: "arc", name: "American Rifle Company", image: photos.actionBrand.arc, code: "AC-01" },
  { id: "ibi", name: "IBI Bolt Actions", image: photos.actionBrand.ibi, code: "AC-02" },
  { id: "hst", name: "HST Mechanik", image: photos.actionBrand.hst, code: "AC-03" },
  { id: "terminus", name: "Terminus Actions", image: photos.actionBrand.terminus, code: "AC-04" },
  { id: "lone-peak", name: "Lone Peak Arms", image: photos.actionBrand.lonePeak, code: "AC-05" },
];

export const ACTION_MODELS: Record<string, PhotoCard[]> = {
  arc: [{ id: "cdg", name: "Coup de Grâce", image: photos.actionModel.coupDeGrace, code: "AM-01" }],
  ibi: [{ id: "hmb-tactical", name: "HMB Tactical", image: photos.actionModel.ibiHmbTactical, code: "AM-02" }],
  hst: [
    { id: "bolt-a", name: "HST Bolt Action", image: photos.actionModel.hstA, code: "AM-03" },
    { id: "bolt-b", name: "HST Bolt Action", image: photos.actionModel.hstB, code: "AM-04" },
  ],
  terminus: [
    { id: "zeus", name: "Zeus", image: photos.actionModel.terminusZeus, code: "AM-05" },
    { id: "apollo", name: "Apollo", image: photos.actionModel.terminusApollo, code: "AM-06" },
  ],
  "lone-peak": [
    { id: "fuzion", name: "Fuzion", image: photos.actionModel.lonePeakFuzion, code: "AM-07" },
    { id: "razor", name: "Razor", image: photos.actionModel.lonePeakRazor, code: "AM-08" },
  ],
};

export const ACTION_LENGTH: Record<string, string[]> = {
  arc: ["Short", "Long"],
  ibi: ["Short", "Long"],
  hst: ["Short"],
  terminus: ["Short", "Long"],
  "lone-peak": ["Short", "Long"],
};

export const ACTION_HAND = ["Right", "Left"];

export const ACTION_BOLT_FACE: Record<string, string[]> = {
  arc: [".378 223", ".422", ".441 6 ARC", ".473 308", ".535 Mag", ".588 338 Lapua"],
  ibi: [".380 223", ".480 308", ".535 Magnum"],
  hst: [".384 223 family", ".470 6.5 CM / 308", ".540 6.5 PRC"],
  terminus: [".378 223", ".473 308", ".535 Magnum"],
  "lone-peak": [".378 223", ".473 308", ".535 Magnum"],
};

export const BARREL_BRANDS: PhotoCard[] = [
  { id: "ibi", name: "IBI", image: photos.barrel.ibi, code: "BR-01" },
  { id: "lothar-walther", name: "Lothar Walther", image: photos.barrel.lotharWalther, code: "BR-02" },
  /** Price on request. Jonathan's 1600x1200 render (19 Oct 2026), the same one as the Go Custom card. */
  { id: "proof", name: "Proof Research", image: photos.barrel.proofResearch, code: "BR-03" },
];

/** Two text tabs. No family photo row, and no rimfire tab. */
export const IBI_FAMILIES: { id: string; name: string }[] = [
  { id: "stainless", name: "Stainless Steel" },
  { id: "carbon", name: "Carbon Fibre" },
];

export const IBI_STAINLESS_CONTOURS = [
  'Mountain Lite .60@24"',
  'Medium Hunter .63@26"',
  'Standard Hunter .71@26"',
  'Remington Varmint .82@26"',
  'Medium Palma .82@26"',
  'M24/M40 .90@26"',
  'Heavy Palma .92@26"',
  'MTU .93@26"',
  'Viking MTU 1.00@26"',
  'Straight Bull 1.25@26"',
];

export const IBI_CARBON_CONTOURS = ['Carbon Alpine .80@22"', 'Carbon Hunter .89@26"'];

/** House page still lists both families. The builder filters by the selected tab. */
export const IBI_CONTOURS = [...IBI_STAINLESS_CONTOURS, ...IBI_CARBON_CONTOURS];

/** One barrel-length list for the IBI page, Go Custom cards and the configurator (ibi-quote.ts reads this). */
export const IBI_LENGTHS = ['20"', '22"', '24"', '26"', '28"', '32"'];
/** Carbon prefits stop at 26". */
export const IBI_CARBON_LENGTHS = IBI_LENGTHS.filter((length) => Number.parseInt(length, 10) <= 26);
export const IBI_CALIBRES = [
  "22 LR",
  "223 Wylde",
  "22 Creedmoor",
  "6mm Creedmoor",
  "6 GT",
  "6mm ARC",
  "6.5 Creedmoor",
  "6.5 PRC",
  "7mm-08",
  "7 PRC",
  "308 Winchester",
  "30-06",
  "300 Win Mag",
  "300 PRC",
  "338 Lapua",
];
export const IBI_CENTREFIRE_CALIBRES = IBI_CALIBRES.filter((calibre) => calibre !== "22 LR");
export const IBI_THREADS = ["5/8-24", "1/2-28", "11° target crown (no thread)"];
export const IBI_FLUTING = ["None", "Spiral", "Straight"];
export const IBI_CARBON_FLUTING = ["None"];

export function ibiChoiceLists(family: string) {
  if (family === "carbon") {
    return {
      contours: IBI_CARBON_CONTOURS,
      lengths: IBI_CARBON_LENGTHS,
      calibres: IBI_CENTREFIRE_CALIBRES,
      threads: IBI_THREADS,
      fluting: IBI_CARBON_FLUTING,
    };
  }
  return {
    contours: IBI_STAINLESS_CONTOURS,
    lengths: IBI_LENGTHS,
    calibres: IBI_CALIBRES,
    threads: IBI_THREADS,
    fluting: IBI_FLUTING,
  };
}

export const HARDY_BARREL_FAMILIES = ["Stainless Steel", "Carbon Fiber", "Fluted"];
export const HARDY_BARREL_CONTOURS = ["Medium Palma", "M24/M40", "MTU", "Viking MTU"];
export const HARDY_BARREL_LENGTHS = ['22"', '24"', '26"'];
export const HARDY_BARREL_CALIBRES = [
  "22 Creedmoor",
  "6.5 Creedmoor",
  "6.5 PRC",
  "308 Winchester",
  "30-06",
  "7 PRC",
  "300 Win Mag",
  "300 PRC",
];
export const HARDY_BARREL_THREADS = ["5/8-24"];

/** Proof Research: price on request. Stainless and carbon (PXT) as on Go Custom; the contour is confirmed by the team. */
export const PROOF_FAMILIES = ["Carbon Fiber", "Stainless Steel"];
export const PROOF_CONTOURS: string[] = ["Confirm with our team"];
export const PROOF_LENGTHS: string[] = IBI_LENGTHS;
export const PROOF_CALIBRES: string[] = IBI_CENTREFIRE_CALIBRES;
export const PROOF_THREADS: string[] = IBI_THREADS;

/**
 * Bolt-face family for a calibre. A calibre missing here is never filtered out.
 * 223 ≈ .378–.384, 308 ≈ .470–.480, magnum ≈ .532–.540, lapua ≈ .588–.590, 6 ARC ≈ .441.
 */
type BoltFamily = "rimfire" | "223" | "6arc" | "308" | "magnum" | "lapua";
const CALIBRE_FAMILY: Record<string, BoltFamily> = {
  "22 LR": "rimfire",
  "223 Wylde": "223",
  "6mm ARC": "6arc",
  "22 Creedmoor": "308",
  "6mm Creedmoor": "308",
  "6 GT": "308",
  "6.5 Creedmoor": "308",
  "7mm-08": "308",
  "308 Winchester": "308",
  "30-06": "308",
  "6.5 PRC": "magnum",
  "7 PRC": "magnum",
  "300 Win Mag": "magnum",
  "300 PRC": "magnum",
  "338 Lapua": "lapua",
};
/** Calibres that need a long action. */
const LONG_ACTION_CALIBRES = new Set(["30-06", "7 PRC", "300 Win Mag", "300 PRC", "338 Lapua"]);

/** Family of a bolt-face label such as ".480 308" or ".535 Magnum". Null when it cannot be read. */
export function boltFaceFamily(face: string): Exclude<BoltFamily, "rimfire"> | null {
  const size = Number.parseFloat(face.trim().match(/^\.(\d{3})/)?.[0] ?? "");
  if (!Number.isFinite(size)) return null;
  if (size >= 0.375 && size <= 0.39) return "223";
  if (size >= 0.438 && size <= 0.445) return "6arc";
  if (size >= 0.465 && size <= 0.485) return "308";
  if (size >= 0.53 && size <= 0.545) return "magnum";
  if (size >= 0.585 && size <= 0.595) return "lapua";
  return null;
}

/**
 * Barrel calibres that suit the chosen action. Nothing is filtered until a bolt face is chosen.
 * Rimfire (22 LR) never shows against a centrefire bolt face; a short action drops long-action calibres.
 * Unknown calibres, and any bolt face whose family cannot be read, keep the calibre.
 */
export function calibresForAction(calibres: readonly string[], b: Pick<RifleBuild, "actionBoltFace" | "actionLength">): string[] {
  const face = b.actionBoltFace.trim();
  const family = face ? boltFaceFamily(face) : null;
  const short = b.actionLength === "Short";
  return calibres.filter((calibre) => {
    const own = CALIBRE_FAMILY[calibre];
    if (face && own === "rimfire") return false;
    if (short && LONG_ACTION_CALIBRES.has(calibre)) return false;
    if (!family || !own) return true;
    return own === family;
  });
}

/** True when the chosen barrel calibre (if any) still suits the chosen action. */
export function calibreFitsAction(b: Pick<RifleBuild, "barrelCalibre" | "actionBoltFace" | "actionLength">) {
  return !b.barrelCalibre || calibresForAction([b.barrelCalibre], b).length === 1;
}

/**
 * Wraps a builder patch: if the change leaves the calibre unsuitable for the action
 * (for example a new bolt face), the calibre and the thread picked after it are cleared.
 */
export function withCalibreGuard(b: RifleBuild, next: Partial<RifleBuild>): Partial<RifleBuild> {
  const merged = { ...b, ...next };
  if (calibreFitsAction(merged)) return next;
  return { ...next, barrelCalibre: "", barrelThread: "" };
}

export const LW_FAMILY = "Stainless Steel";
export const LW_CONTOURS = IBI_STAINLESS_CONTOURS;
export const LW_LENGTHS = IBI_LENGTHS;
export const LW_CALIBRES = IBI_CENTREFIRE_CALIBRES;
export const LW_THREADS = IBI_THREADS;

/** Both stages are offered on every trigger model. The model is never taken from the stock or the action. */
export const TRIGGER_STAGES = [
  { id: "single", name: "Single stage" },
  { id: "two", name: "Two stage" },
] as const;

export const TRIGGER_BRANDS: PhotoCard[] = [
  { id: "triggertech", name: "TriggerTech", image: photos.triggerBrand.triggertech, code: "TR-01" },
  { id: "timney", name: "Timney", image: photos.triggerBrand.timney, code: "TR-02" },
  { id: "bix-n-andy", name: "Bix'n Andy", image: photos.triggerBrand.bixNAndy, code: "TR-03" },
];

export const TRIGGER_MODELS: Record<string, PhotoCard[]> = {
  triggertech: [
    { id: "special", name: "Special", image: photos.triggerModel.special, code: "TM-01" },
    { id: "rough-diamond", name: "Rough Diamond", image: photos.triggerModel.roughDiamond, code: "TM-02" },
    { id: "diamond", name: "Diamond", image: photos.triggerModel.diamond, code: "TM-03" },
  ],
  timney: [
    { id: "calvin-elite", name: "Calvin Elite", image: photos.triggerModel.calvinElite, code: "TM-08" },
    { id: "hit", name: "HIT", image: photos.triggerModel.hit, code: "TM-09" },
  ],
  "bix-n-andy": [
    { id: "tacsport-pro", name: "TacSport Pro", image: photos.triggerModel.tacsportPro, code: "TM-04" },
    { id: "pro-x", name: "Pro X", image: photos.triggerModel.proX, code: "TM-05" },
    { id: "competition", name: "Competition", image: photos.triggerModel.competition, code: "TM-06" },
    { id: "barnard", name: "Barnard Competition Bench Rest", image: photos.triggerModel.barnard, code: "TM-07" },
  ],
};

/** Lever stills kept for an older Diamond choice. The trigger step uses TRIGGER_BRANDS. */
export const TRIGGER_LEVERS: PhotoCard[] = [
  { id: "flat", name: "Flat lever", image: TRIGGER_PHOTO, preview: TRIGGER_PHOTO },
  { id: "round", name: "Round lever", image: TRIGGER_PHOTO, preview: TRIGGER_PHOTO },
];

/**
 * Accessories / extras question (Jonathan, 13 Oct 2026): the client ticks what they want us to source.
 * "None" clears the rest. Until the accessory pages are live, these are sourcing requests, not products.
 */
export const EXTRAS: { id: string; name: string }[] = [
  { id: "extra-suppressor-brake", name: "Suppressors / Muzzle Brakes" },
  { id: "extra-optics", name: "Optics" },
  { id: "extra-case-bag", name: "Rifle Case / Bag" },
];
export const EXTRAS_NONE = "extra-none";

/** Toggle an extras tick: "None" clears the others, any other tick clears "None". */
export function toggleExtra(current: readonly string[], id: string): string[] {
  if (id === EXTRAS_NONE) return current.includes(EXTRAS_NONE) ? [] : [EXTRAS_NONE];
  const rest = current.filter((item) => item !== EXTRAS_NONE);
  return rest.includes(id) ? rest.filter((item) => item !== id) : [...rest, id];
}

const extraName = (id: string) => EXTRAS.find((item) => item.id === id)?.name || "";

export const ACCESSORIES: PhotoCard[] = [
  {
    id: "hardy-can",
    name: "Hardy suppressor",
    image: "/images/hardy-catalogue/suppressors-lineup.jpg",
  },
  {
    id: "falcon-s40",
    name: "Falcon S40i+",
    image: GLASS_LEAD,
    preview: `${FALCON}/falcon-s40i-kit-custom-nation.jpg`,
  },
  {
    id: "falcon-t50",
    name: "Falcon T50i+",
    image: `${FALCON}/falcon-t50i-plus-custom-nation.jpg`,
    preview: `${FALCON}/falcon-s10i-leaves-custom-nation.jpg`,
  },
  {
    id: "falcon-endura",
    name: "Falcon Endura S10i+",
    image: `${FALCON}/falcon-endura-s10i-plus-custom-nation.jpg`,
    preview: `${FALCON}/falcon-s40i-kit-custom-nation.jpg`,
  },
];

export type RifleBuild = {
  stockFamily: string;
  stockModel: string;
  stockColour: string;
  actionBrand: string;
  actionModel: string;
  actionLength: string;
  actionHand: string;
  actionBoltFace: string;
  barrelBrand: string;
  barrelFamily: string;
  barrelContour: string;
  barrelLength: string;
  barrelCalibre: string;
  barrelThread: string;
  barrelFluting: string;
  barrelNotes: string;
  triggerKind: "diamond" | "other" | "";
  triggerLever: string;
  triggerBrand: string;
  triggerModel: string;
  /** "single" or "two". Empty until the client picks a stage. */
  triggerStage: "" | "single" | "two";
  triggerOtherBrand: string;
  triggerOtherModel: string;
  accessories: string[];
  accessoryOther: string;
};

export const emptyBuild = (): RifleBuild => ({
  stockFamily: "",
  stockModel: "",
  stockColour: "",
  actionBrand: "",
  actionModel: "",
  actionLength: "",
  actionHand: "",
  actionBoltFace: "",
  barrelBrand: "",
  barrelFamily: "",
  barrelContour: "",
  barrelLength: "",
  barrelCalibre: "",
  barrelThread: "",
  barrelFluting: "",
  barrelNotes: "",
  triggerKind: "",
  triggerLever: "",
  triggerBrand: "",
  triggerModel: "",
  triggerStage: "",
  triggerOtherBrand: "",
  triggerOtherModel: "",
  accessories: [],
  accessoryOther: "",
});

export function hardyLockedBuild(): RifleBuild {
  return { ...emptyBuild(), stockFamily: "hardy" };
}

function named(list: readonly { id: string; name: string }[], id: string) {
  return list.find((item) => item.id === id)?.name || "";
}

function stockModels(family: string): StockModel[] {
  if (family === "grayboe") return GRAYBOE_MODELS;
  if (family === "kroseg") return KROSEG_MODELS;
  if (family === "mdt") return MDT_MODELS;
  if (family === "arc") return [{ id: "xylo", name: "Xylo", image: photos.stock.arc, code: "ST-03" }];
  return [];
}

export function stockLabel(b: RifleBuild) {
  if (!b.stockFamily) return "";
  const brand = named(STOCK_FAMILIES, b.stockFamily);
  const model = stockModels(b.stockFamily).find((item) => item.id === b.stockModel);
  if (model) {
    const colour = model.colours?.find((item) => item.id === b.stockColour)?.name;
    return colour ? `${brand} ${model.name} · ${colour}` : `${brand} ${model.name}`;
  }
  if (b.stockFamily === "hardy") {
    const hardy = named(HARDY_STOCKS, b.stockModel);
    return hardy ? `Hardy ${hardy}` : "Hardy";
  }
  return brand;
}

export function actionLabel(b: RifleBuild) {
  if (!b.actionBrand) return "";
  const brand = named(ACTION_BRANDS, b.actionBrand);
  const model = named(ACTION_MODELS[b.actionBrand] || [], b.actionModel);
  return [brand, model, b.actionLength, b.actionHand, b.actionBoltFace].filter(Boolean).join(" · ");
}

export function barrelLabel(b: RifleBuild) {
  if (!b.barrelBrand) return "";
  const brand = named(BARREL_BRANDS, b.barrelBrand);
  return [brand, named(IBI_FAMILIES, b.barrelFamily) || b.barrelFamily, b.barrelContour, b.barrelLength, b.barrelCalibre, b.barrelThread, b.barrelFluting]
    .filter(Boolean)
    .join(" · ");
}

export function triggerStageLabel(stage: string) {
  return TRIGGER_STAGES.find((item) => item.id === stage)?.name || "";
}

export function triggerLabel(b: RifleBuild) {
  const stage = triggerStageLabel(b.triggerStage);
  if (b.triggerBrand) {
    const brand = named(TRIGGER_BRANDS, b.triggerBrand);
    const model = named(TRIGGER_MODELS[b.triggerBrand] || [], b.triggerModel);
    return [brand, model, stage].filter(Boolean).join(" · ");
  }
  if (b.triggerKind === "diamond") {
    return b.triggerLever === "flat"
      ? "TriggerTech Diamond · Flat"
      : b.triggerLever === "round"
        ? "TriggerTech Diamond · Round"
        : "TriggerTech Diamond";
  }
  if (b.triggerKind === "other") {
    return [b.triggerOtherBrand, b.triggerOtherModel, stage].filter(Boolean).join(" · ") || "Other trigger";
  }
  return "";
}

export type SpecSection = { title: string; rows: Array<[label: string, value: string]> };

function codeOf(list: readonly { id: string; code?: string }[], id: string) {
  return list.find((item) => item.id === id)?.code || "";
}

function refs(...codes: string[]) {
  return [...new Set(codes.filter(Boolean))].join(" / ");
}

/**
 * The build as labelled sections, one row per choice, for staff quote mail and Operations.
 * Every choice the client made is listed; empty choices are left out.
 */
export function buildSpecSections(b: RifleBuild): SpecSection[] {
  const sections: SpecSection[] = [];
  const push = (title: string, rows: Array<[string, string]>) => {
    const kept = rows.filter(([, value]) => value && value.trim());
    if (kept.length) sections.push({ title, rows: kept });
  };
  if (b.stockFamily) {
    const model = stockModels(b.stockFamily).find((item) => item.id === b.stockModel);
    const hardy = b.stockFamily === "hardy" ? named(HARDY_STOCKS, b.stockModel) : "";
    push("Stock", [
      ["Make", named(STOCK_FAMILIES, b.stockFamily) || (b.stockFamily === "hardy" ? "Hardy" : "")],
      ["Model", model?.name || hardy],
      ["Colour", model?.colours?.find((item) => item.id === b.stockColour)?.name || ""],
      ["Ref", refs(codeOf(STOCK_FAMILIES, b.stockFamily), model ? codeOf(stockModels(b.stockFamily), b.stockModel) : "")],
    ]);
  }
  if (b.actionBrand) {
    const models = ACTION_MODELS[b.actionBrand] || [];
    push("Action", [
      ["Make", named(ACTION_BRANDS, b.actionBrand)],
      ["Model", named(models, b.actionModel)],
      ["Length", b.actionLength],
      ["Hand", b.actionHand],
      ["Bolt face", b.actionBoltFace],
      ["Ref", refs(codeOf(ACTION_BRANDS, b.actionBrand), codeOf(models, b.actionModel))],
    ]);
  }
  if (b.barrelBrand) {
    push("Barrel", [
      ["Make", named(BARREL_BRANDS, b.barrelBrand)],
      ["Material", named(IBI_FAMILIES, b.barrelFamily) || b.barrelFamily],
      ["Contour", b.barrelContour],
      ["Length", b.barrelLength],
      ["Calibre", b.barrelCalibre],
      ["Muzzle", b.barrelThread],
      ["Fluting", b.barrelFluting],
      ["Notes", b.barrelNotes],
      ["Ref", codeOf(BARREL_BRANDS, b.barrelBrand)],
    ]);
  }
  const stage = triggerStageLabel(b.triggerStage);
  if (b.triggerBrand) {
    const models = TRIGGER_MODELS[b.triggerBrand] || [];
    push("Trigger", [
      ["Make", named(TRIGGER_BRANDS, b.triggerBrand)],
      ["Model", named(models, b.triggerModel)],
      ["Stage", stage],
      ["Ref", refs(codeOf(TRIGGER_BRANDS, b.triggerBrand), codeOf(models, b.triggerModel))],
    ]);
  } else if (b.triggerKind === "diamond") {
    push("Trigger", [
      ["Make", "TriggerTech"],
      ["Model", "Diamond"],
      ["Lever", b.triggerLever === "flat" ? "Flat" : b.triggerLever === "round" ? "Round" : ""],
      ["Stage", stage],
    ]);
  } else if (b.triggerKind === "other") {
    push("Trigger", [
      ["Make", b.triggerOtherBrand],
      ["Model", b.triggerOtherModel],
      ["Stage", stage],
    ]);
  }
  const glass = accessoryLabels(b);
  if (glass.length) push("Glass and accessories", glass.map((name, index) => [`Item ${index + 1}`, name] as [string, string]));
  return sections;
}

export function accessoryLabels(b: RifleBuild) {
  const chosen = b.accessories
    .filter((id) => id !== EXTRAS_NONE)
    .map((id) => (extraName(id) ? `Please source: ${extraName(id)}` : named(ACCESSORIES, id)))
    .filter(Boolean);
  if (b.accessoryOther.trim()) chosen.push(b.accessoryOther.trim());
  return chosen;
}

export function stockReady(b: RifleBuild) {
  if (b.stockFamily === "arc") return true;
  if (b.stockFamily === "grayboe" || b.stockFamily === "kroseg" || b.stockFamily === "mdt") {
    return Boolean(b.stockModel && b.stockColour);
  }
  if (b.stockFamily === "hardy") return Boolean(b.stockModel);
  return false;
}

export function actionReady(b: RifleBuild) {
  return Boolean(b.actionBrand && b.actionModel && b.actionLength && b.actionHand && b.actionBoltFace);
}

export function barrelReady(b: RifleBuild) {
  if (!b.barrelBrand) return false;
  if (!calibreFitsAction(b)) return false;
  return Boolean(b.barrelFamily && b.barrelContour && b.barrelLength && b.barrelCalibre && b.barrelThread);
}

export function triggerReady(b: RifleBuild) {
  if (b.triggerBrand) return Boolean(b.triggerModel && b.triggerStage);
  if (b.triggerKind === "diamond") return Boolean(b.triggerLever);
  if (b.triggerKind === "other") {
    return Boolean(b.triggerOtherBrand.trim() && b.triggerOtherModel.trim() && b.triggerStage);
  }
  return false;
}

/** One line under the step title on /customise. Review has no guide. */
export function builderGuide(stepId: string, screen: string) {
  const lines: Record<string, string> = {
    "stock:brand": "Choose a stock.",
    "stock:model": "Choose the model.",
    "stock:colour": "Choose the colour.",
    "action:brand": "Choose the action.",
    "action:model": "Choose the model.",
    "action:spec": "Choose length, hand and bolt face.",
    "barrel:brand": "Choose the barrel.",
    "barrel:spec": "Choose the specification.",
    "trigger:brand": "Choose the trigger.",
    "trigger:model": "Choose the model.",
    "trigger:stage": "Choose single stage or two stage.",
    "accessories:pick": "Optional. Tick anything you would like us to source, or skip to Review.",
  };
  return lines[`${stepId}:${screen}`] ?? "";
}

export function specFamilyFromBuild(b: RifleBuild): "rimfire" | "centrefire" {
  if (b.barrelFamily === "rimfire" || b.barrelCalibre === "22 LR") return "rimfire";
  return "centrefire";
}

const SPEC_LABEL: Record<string, string> = {
  stock: "Stock",
  action: "Action",
  barrel: "Barrel",
  trigger: "Trigger",
  accessories: "Glass",
};

export function specLabel(stepKey: string) {
  return SPEC_LABEL[stepKey] ?? stepKey;
}

export type BuildLine = {
  stepKey: string;
  name: string;
  /** Catalog accessory id. Absent on free-text "other" glass. */
  id?: string;
};

export function buildLines(b: RifleBuild): BuildLine[] {
  const lines: BuildLine[] = [
    { stepKey: "stock", name: stockLabel(b) },
    { stepKey: "action", name: actionLabel(b) },
    { stepKey: "barrel", name: barrelLabel(b) },
    { stepKey: "trigger", name: triggerLabel(b) },
  ];
  for (const id of b.accessories) {
    if (!id.trim() || id === EXTRAS_NONE) continue;
    const name = extraName(id) ? `Please source: ${extraName(id)}` : named(ACCESSORIES, id);
    lines.push({ stepKey: "accessories", name: name || id, id });
  }
  const other = b.accessoryOther.trim();
  if (other) lines.push({ stepKey: "accessories", name: other });
  return lines.filter((line) => line.name);
}

export type VisualSlot = "stock" | "action" | "barrel" | "trigger" | "glass";

export type VisualFrame = {
  id: VisualSlot;
  label: string;
  src: string;
  caption: string;
  chosen: boolean;
};

function stockPhoto(b: RifleBuild) {
  if (!b.stockFamily) return "";
  const model = stockModels(b.stockFamily).find((item) => item.id === b.stockModel);
  const colour = model?.colours?.find((item) => item.id === b.stockColour);
  if (colour?.image) return colour.image;
  if (model?.image) return model.image;
  if (b.stockFamily === "hardy" && b.stockModel) {
    const hardy = HARDY_STOCKS.find((item) => item.id === b.stockModel);
    if (hardy?.image) return hardy.image;
  }
  return STOCK_FAMILIES.find((item) => item.id === b.stockFamily)?.image || "";
}

function actionPhoto(b: RifleBuild) {
  if (!b.actionBrand) return "";
  const model = (ACTION_MODELS[b.actionBrand] || []).find((item) => item.id === b.actionModel);
  if (model?.image) return model.image;
  return ACTION_BRANDS.find((item) => item.id === b.actionBrand)?.image || "";
}

function barrelPhoto(b: RifleBuild) {
  if (!b.barrelBrand) return "";
  if (b.barrelBrand === "ibi") return photos.barrel.ibi;
  if (b.barrelBrand === "hardy") {
    if (b.barrelFamily === "Stainless Steel") return `${BARREL_HOUSE}/stainless-steel-house.jpg`;
    if (b.barrelFamily === "Fluted") return "/images/hardy-catalogue/barrel-fluted.jpg";
    return HARDY_BARREL;
  }
  return BARREL_BRANDS.find((item) => item.id === b.barrelBrand)?.image || "";
}

function triggerPhoto(b: RifleBuild) {
  if (b.triggerBrand) {
    const model = (TRIGGER_MODELS[b.triggerBrand] || []).find((item) => item.id === b.triggerModel);
    if (model?.image) return model.image;
    return TRIGGER_BRANDS.find((item) => item.id === b.triggerBrand)?.image || "";
  }
  if (!b.triggerKind) return "";
  return TRIGGER_LEVERS.find((item) => item.image)?.image || TRIGGER_PHOTO;
}

/** Stock, action, barrel, and trigger stills. Empty src until the slot is chosen. */
export function buildVisualStack(b: RifleBuild): VisualFrame[] {
  const stockChosen = Boolean(b.stockFamily);
  const actionChosen = Boolean(b.actionBrand);
  const barrelChosen = Boolean(b.barrelBrand);
  const triggerChosen = Boolean(triggerLabel(b));
  return [
    {
      id: "stock",
      label: "Stock",
      src: stockPhoto(b),
      caption: stockChosen ? stockLabel(b) : "",
      chosen: stockChosen,
    },
    {
      id: "action",
      label: "Action",
      src: actionPhoto(b),
      caption: actionChosen ? actionLabel(b) : "",
      chosen: actionChosen,
    },
    {
      id: "barrel",
      label: "Barrel",
      src: barrelPhoto(b),
      caption: barrelChosen ? barrelLabel(b) : "",
      chosen: barrelChosen,
    },
    {
      id: "trigger",
      label: "Trigger",
      src: triggerPhoto(b),
      caption: triggerChosen ? triggerLabel(b) : "",
      chosen: triggerChosen,
    },
    ...glassFrame(b),
  ];
}

/** Optional glass and accessories: a frame only once something is chosen. */
function glassFrame(b: RifleBuild): VisualFrame[] {
  const names = accessoryLabels(b);
  if (!names.length) return [];
  const first = ACCESSORIES.find((item) => b.accessories.includes(item.id));
  return [{ id: "glass", label: "Glass & accessories", src: first?.image || "", caption: names.join(" · "), chosen: true }];
}

export function buildHero(b: RifleBuild, step: number) {
  const slot: VisualSlot = step === 1 ? "action" : step === 2 ? "barrel" : step === 3 ? "trigger" : "stock";
  return buildVisualStack(b).find((frame) => frame.id === slot)?.src || "";
}
