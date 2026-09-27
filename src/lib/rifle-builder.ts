export type PhotoCard = {
  id: string;
  name: string;
  image: string;
  /** Hero / summary preview — must differ from `image` when both show. */
  preview?: string;
  logo?: boolean;
};

export type ColourChip = { id: string; name: string };

export const BUILDER_STEPS = [
  { id: "stock", title: "Stock" },
  { id: "action", title: "Action" },
  { id: "barrel", title: "Barrel" },
  { id: "trigger", title: "Trigger" },
  { id: "accessories", title: "Glass" },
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
const IBI_BARREL_SS = `${IBI_HOUSE}/deuce-left-ss.jpg`;
const IBI_BARREL_CARBON = `${IBI_HOUSE}/ibi-carbon-fiber-custom-nation.jpg`;
const IBI_BARREL_RIM = `${IBI_HOUSE}/rimfire-prefit.jpg`;
const HARDY_BARREL = `${BARREL_HOUSE}/hardy-carbon-fiber-house.jpg`;
const TRIGGER_PHOTO = "/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg";
const GLASS_LEAD = `${FALCON}/falcon-s40i-plus-custom-nation.jpg`;

/** Live exclusive houses only. No associated SKUs. No workshop/lathe stills. */
export const STOCK_FAMILIES: PhotoCard[] = [
  {
    id: "grayboe",
    name: "Grayboe",
    image: `${GB}/eagle-lifestyle-0G7A2874.jpg`,
    preview: `${GB}/eagle-lifestyle-DSC02482.jpg`,
  },
  {
    id: "hardy",
    name: "Hardy",
    image: `${HARDY_HOUSE}/hardy-rifle-hybrid-custom-nation.jpg`,
    preview: `${HARDY_HOUSE}/hardy-rifle-project-x-custom-nation.jpg`,
  },
  {
    id: "xylo",
    name: "ARC Xylo",
    image: `${ARC}/american-rifle-company-xylo-custom-nation.jpg`,
    preview: `/images/brands/arc/xylo-lifestyle.jpg`,
  },
];

export const GRAYBOE_MODELS: (PhotoCard & { colours: ColourChip[] })[] = [
  {
    id: "flagstaff",
    name: "Flagstaff",
    image: `${GB}/flagstaff-field-a.jpg`,
    preview: `${GB}/flagstaff-hero.jpg`,
    colours: [
      { id: "black", name: "Black" },
      { id: "timber", name: "Timber" },
      { id: "sonoran", name: "Sonoran" },
      { id: "alpine", name: "Alpine" },
      { id: "pine", name: "Pine" },
    ],
  },
  {
    id: "halo",
    name: "Halo",
    image: `${GB}/halo-field-a.jpg`,
    preview: `${GB}/halo-hero.jpg`,
    colours: [
      { id: "black", name: "Black" },
      { id: "timber", name: "Timber" },
      { id: "sonoran", name: "Sonoran" },
      { id: "alpine", name: "Alpine" },
    ],
  },
  {
    id: "phoenix-2",
    name: "Phoenix 2",
    image: `${GB}/phoenix-field-a.jpg`,
    preview: `${GB}/phoenix-hero.jpg`,
    colours: [
      { id: "black-web", name: "Black Web" },
      { id: "olive-web", name: "Olive Web" },
      { id: "tan-web", name: "Tan Web" },
      { id: "woodland", name: "Woodland" },
      { id: "orange", name: "Hunter Orange" },
    ],
  },
  {
    id: "core",
    name: "Core",
    image: `${GB}/eagle-hero.jpg`,
    preview: `${GB}/eagle-field-a.jpg`,
    colours: [
      { id: "dune", name: "Dune" },
      { id: "gap", name: "GAP" },
      { id: "orange", name: "Hunter Orange" },
      { id: "ranger", name: "Ranger Green" },
      { id: "kodiak", name: "Kodiak" },
      { id: "gunner", name: "Gunner Gray" },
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
  {
    id: "arc",
    name: "ARC Coup de Grâce",
    image: ARC_ACTION,
    preview: ARC_ACTION_FIELD,
  },
  {
    id: "ibi-hmb",
    name: "IBI HMB",
    image: IBI_ACTION,
    preview: IBI_ACTION_FIELD,
  },
  {
    id: "hst",
    name: "HST A30",
    image: `${HST}/hst-a30-custom-nation.jpg`,
    preview: `${HST}/hst-a30-rail-custom-nation.jpg`,
  },
];

export const ACTION_MODELS: Record<string, PhotoCard[]> = {
  arc: [
    {
      id: "cdg",
      name: "Coup de Grâce",
      image: ARC_ACTION,
      preview: ARC_ACTION_FIELD,
    },
  ],
  "ibi-hmb": [
    {
      id: "hmb-tactical",
      name: "HMB Tactical",
      image: IBI_ACTION,
      preview: `${IBI_HOUSE}/ultimatum-hmb-tactical.jpg`,
    },
  ],
  hst: [
    {
      id: "a30",
      name: "A30",
      image: `${HST}/hst-a30-custom-nation.jpg`,
      preview: `${HST}/hst-a30-rail-custom-nation.jpg`,
    },
  ],
};

export const ACTION_LENGTH: Record<string, string[]> = {
  arc: ["Short", "Long"],
  "ibi-hmb": ["Short", "Long"],
  hst: ["Short"],
};

export const ACTION_HAND = ["Right", "Left"];

export const ACTION_BOLT_FACE: Record<string, string[]> = {
  arc: [".378 223", ".422", ".441 6 ARC", ".473 308", ".535 Mag", ".588 338 Lapua"],
  "ibi-hmb": [".380 223", ".480 308", ".535 Magnum"],
  hst: [".384 223 family", ".470 6.5 CM / 308", ".540 6.5 PRC"],
};

export const BARREL_BRANDS: PhotoCard[] = [
  {
    id: "ibi",
    name: "IBI",
    image: IBI_BARREL_SS,
    preview: `${BARREL_HOUSE}/stainless-steel-house.jpg`,
  },
  {
    id: "hardy",
    name: "Hardy",
    image: HARDY_BARREL,
    preview: `${BARREL_HOUSE}/carbon-fiber-house.jpg`,
  },
];

export const IBI_FAMILIES: PhotoCard[] = [
  {
    id: "stainless",
    name: "Stainless Steel",
    image: IBI_BARREL_SS,
    preview: `${IBI_HOUSE}/deuce-right-ss.jpg`,
  },
  {
    id: "carbon",
    name: "Carbon Fiber",
    image: IBI_BARREL_CARBON,
    preview: `${BARREL_HOUSE}/carbon-fiber-house.jpg`,
  },
  {
    id: "rimfire",
    name: "Rimfire",
    image: IBI_BARREL_RIM,
    preview: `${IBI_HOUSE}/rimfire-drop-in.jpg`,
  },
];

export const IBI_CONTOURS = [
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
  'Carbon Alpine .80@22"',
  'Carbon Hunter .89@26"',
];

export const IBI_LENGTHS = ['16"', '18"', '20"', '22"', '24"', '26"', '28"', '30"'];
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
export const IBI_THREADS = ["5/8-24", "1/2-28", "11° target crown (no thread)"];
export const IBI_FLUTING = ["None", "Spiral", "Straight"];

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

export const PROOF_CONTOURS: string[] = [];
export const PROOF_LENGTHS: string[] = [];
export const PROOF_CALIBRES: string[] = [];
export const PROOF_THREADS: string[] = [];

export const LW_CONTOURS: string[] = [];
export const LW_LENGTHS: string[] = [];
export const LW_CALIBRES: string[] = [];
export const LW_THREADS: string[] = [];

export const TRIGGER_LEVERS: PhotoCard[] = [
  { id: "flat", name: "Flat lever", image: TRIGGER_PHOTO, preview: TRIGGER_PHOTO },
  { id: "round", name: "Round lever", image: TRIGGER_PHOTO, preview: TRIGGER_PHOTO },
];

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
  triggerOtherBrand: "",
  triggerOtherModel: "",
  accessories: [],
  accessoryOther: "",
});

export function hardyLockedBuild(): RifleBuild {
  return { ...emptyBuild(), stockFamily: "hardy" };
}

function named(list: PhotoCard[], id: string) {
  return list.find((item) => item.id === id)?.name || "";
}

export function stockLabel(b: RifleBuild) {
  if (!b.stockFamily) return "";
  if (b.stockFamily === "grayboe") {
    const model = GRAYBOE_MODELS.find((m) => m.id === b.stockModel);
    if (!model) return "Grayboe";
    const colour = model.colours.find((c) => c.id === b.stockColour)?.name;
    return colour ? `Grayboe ${model.name} · ${colour}` : `Grayboe ${model.name}`;
  }
  if (b.stockFamily === "hardy") {
    const model = named(HARDY_STOCKS, b.stockModel);
    return model ? `Hardy ${model}` : "Hardy";
  }
  if (b.stockFamily === "xylo") return "ARC Xylo";
  return named(STOCK_FAMILIES, b.stockFamily);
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

export function triggerLabel(b: RifleBuild) {
  if (b.triggerKind === "diamond") {
    return b.triggerLever === "flat"
      ? "TriggerTech Diamond · Flat"
      : b.triggerLever === "round"
        ? "TriggerTech Diamond · Round"
        : "TriggerTech Diamond";
  }
  if (b.triggerKind === "other") {
    return [b.triggerOtherBrand, b.triggerOtherModel].filter(Boolean).join(" · ") || "Other trigger";
  }
  return "";
}

export function accessoryLabels(b: RifleBuild) {
  const chosen = b.accessories.map((id) => named(ACCESSORIES, id)).filter(Boolean);
  if (b.accessoryOther.trim()) chosen.push(b.accessoryOther.trim());
  return chosen;
}

export function stockReady(b: RifleBuild) {
  if (b.stockFamily === "grayboe") return Boolean(b.stockModel && b.stockColour);
  if (b.stockFamily === "hardy") return Boolean(b.stockModel);
  return b.stockFamily === "xylo";
}

export function actionReady(b: RifleBuild) {
  return Boolean(b.actionBrand && b.actionModel && b.actionLength && b.actionHand && b.actionBoltFace);
}

export function barrelReady(b: RifleBuild) {
  if (!b.barrelBrand) return false;
  return Boolean(b.barrelFamily && b.barrelContour && b.barrelLength && b.barrelCalibre && b.barrelThread);
}

export function triggerReady(b: RifleBuild) {
  if (b.triggerKind === "diamond") return Boolean(b.triggerLever);
  if (b.triggerKind === "other") return Boolean(b.triggerOtherBrand.trim() && b.triggerOtherModel.trim());
  return false;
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
    if (!id.trim()) continue;
    const name = named(ACCESSORIES, id);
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
  if (b.stockFamily === "grayboe" && b.stockModel) {
    const model = GRAYBOE_MODELS.find((item) => item.id === b.stockModel);
    if (model?.image) return model.image;
  }
  if (b.stockFamily === "hardy" && b.stockModel) {
    const model = HARDY_STOCKS.find((item) => item.id === b.stockModel);
    if (model?.image) return model.image;
  }
  return STOCK_FAMILIES.find((item) => item.id === b.stockFamily)?.image || STOCK_FAMILIES[0].image;
}

function actionPhoto(b: RifleBuild) {
  const model = (ACTION_MODELS[b.actionBrand] || []).find((item) => item.id === b.actionModel);
  if (model?.image) return model.image;
  return ACTION_BRANDS.find((item) => item.id === b.actionBrand)?.image || ARC_ACTION;
}

function barrelPhoto(b: RifleBuild) {
  if (b.barrelBrand === "hardy") {
    if (b.barrelFamily === "Stainless Steel") return `${BARREL_HOUSE}/stainless-steel-house.jpg`;
    if (b.barrelFamily === "Fluted") return "/images/hardy-catalogue/barrel-fluted.jpg";
    return HARDY_BARREL;
  }
  if (b.barrelFamily === "stainless") return IBI_BARREL_SS;
  if (b.barrelFamily === "carbon") return IBI_BARREL_CARBON;
  if (b.barrelFamily === "rimfire") return IBI_BARREL_RIM;
  return BARREL_BRANDS.find((item) => item.id === b.barrelBrand)?.image || IBI_BARREL_SS;
}

function triggerPhoto() {
  return TRIGGER_LEVERS.find((item) => item.image)?.image || TRIGGER_PHOTO;
}

function glassPhoto(b: RifleBuild) {
  for (const id of b.accessories) {
    const card = ACCESSORIES.find((item) => item.id === id);
    if (card?.image) return card.image;
  }
  return ACCESSORIES.find((item) => item.id === "falcon-s40")?.image || GLASS_LEAD;
}

/** Stock, action, barrel, trigger, and glass stills. Always filled — never an empty well. */
export function buildVisualStack(b: RifleBuild): VisualFrame[] {
  const stockChosen = Boolean(b.stockFamily);
  const actionChosen = Boolean(b.actionBrand);
  const barrelChosen = Boolean(b.barrelBrand);
  const triggerChosen = Boolean(triggerLabel(b));
  const glassNames = accessoryLabels(b);
  return [
    {
      id: "stock",
      label: "Stock",
      src: stockPhoto(b),
      caption: stockChosen ? stockLabel(b) : "Grayboe",
      chosen: stockChosen,
    },
    {
      id: "action",
      label: "Action",
      src: actionPhoto(b),
      caption: actionChosen ? actionLabel(b) : "ARC Coup de Grâce",
      chosen: actionChosen,
    },
    {
      id: "barrel",
      label: "Barrel",
      src: barrelPhoto(b),
      caption: barrelChosen ? barrelLabel(b) : "IBI",
      chosen: barrelChosen,
    },
    {
      id: "trigger",
      label: "Trigger",
      src: triggerPhoto(),
      caption: triggerChosen ? triggerLabel(b) : "TriggerTech Diamond",
      chosen: triggerChosen,
    },
    {
      id: "glass",
      label: "Glass",
      src: glassPhoto(b),
      caption: glassNames.length ? glassNames.join(" · ") : "Falcon S40i+",
      chosen: glassNames.length > 0,
    },
  ];
}

export function buildHero(b: RifleBuild, step: number) {
  const slot: VisualSlot =
    step === 1 ? "action" : step === 2 ? "barrel" : step === 3 ? "trigger" : step === 4 ? "glass" : "stock";
  return buildVisualStack(b).find((frame) => frame.id === slot)?.src || stockPhoto(b);
}
