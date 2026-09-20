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
const BARREL_HOUSE = "/images/brand-photography/barrels";
const IBI_HOUSE = "/images/brand-photography/international-barrels";
const HARDY_HOUSE = "/images/brand-photography/hardy";
const ARC = "/images/brand-photography/american-rifle-company";
const ASSOC = "/images/brand-photography/associated";
const HST = "/images/brand-photography/hst-mechanik";

/** Drive house photography only — no cutouts, no logo tiles, no black-bg cover-ups. */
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
    preview: `${ARC}/american-rifle-company-coup-de-grace-custom-nation.jpg`,
  },
  {
    id: "warrior",
    name: "Warrior G7",
    image: `${GB}/flagstaff-field.jpg`,
    preview: `${GB}/halo-field.jpg`,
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
    image: `${ARC}/american-rifle-company-coup-de-grace-custom-nation.jpg`,
    preview: `${ARC}/american-rifle-company-xylo-custom-nation.jpg`,
  },
  {
    id: "ibi-hmb",
    name: "IBI HMB",
    image: `${IBI_HOUSE}/ibi-hmb-action-custom-nation.jpg`,
    preview: `${IBI_HOUSE}/workshop-machinery.jpg`,
  },
  {
    id: "hst",
    name: "HST A30",
    image: `${HST}/hst-a30-custom-nation.jpg`,
    preview: `${HST}/hst-field-hero-custom-nation.jpg`,
  },
  {
    id: "lone-peak",
    name: "Lone Peak",
    image: `${ASSOC}/lone-peak-fuzion-custom-nation.jpg`,
    preview: `${ASSOC}/terminus-zeus-custom-nation.jpg`,
  },
  {
    id: "terminus",
    name: "Terminus",
    image: `${ASSOC}/terminus-zeus-custom-nation.jpg`,
    preview: `${ASSOC}/lone-peak-fuzion-custom-nation.jpg`,
  },
];

export const ACTION_MODELS: Record<string, PhotoCard[]> = {
  arc: [
    {
      id: "cdg",
      name: "Coup de Grâce",
      image: `${ARC}/american-rifle-company-coup-de-grace-custom-nation.jpg`,
      preview: `${ARC}/american-rifle-company-xylo-custom-nation.jpg`,
    },
  ],
  "ibi-hmb": [
    {
      id: "hmb-tactical",
      name: "HMB Tactical",
      image: `${IBI_HOUSE}/ibi-hmb-action-custom-nation.jpg`,
      preview: `${IBI_HOUSE}/workshop-equipment.jpg`,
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
  "lone-peak": [
    {
      id: "fuzion",
      name: "Fuzion",
      image: `${ASSOC}/lone-peak-fuzion-custom-nation.jpg`,
      preview: `${ASSOC}/terminus-zeus-custom-nation.jpg`,
    },
    {
      id: "razor",
      name: "Razor",
      image: `${ASSOC}/terminus-zeus-custom-nation.jpg`,
      preview: `${ASSOC}/lone-peak-fuzion-custom-nation.jpg`,
    },
  ],
  terminus: [
    {
      id: "zeus",
      name: "Zeus",
      image: `${ASSOC}/terminus-zeus-custom-nation.jpg`,
      preview: `${ASSOC}/lone-peak-fuzion-custom-nation.jpg`,
    },
    {
      id: "apollo-lite",
      name: "Apollo Lite",
      image: `${ASSOC}/terminus-apollo-lite-custom-nation.jpg`,
      preview: `${ASSOC}/terminus-zeus-custom-nation.jpg`,
    },
  ],
};

export const ACTION_LENGTH: Record<string, string[]> = {
  arc: ["Short", "Long"],
  "ibi-hmb": ["Short", "Long"],
  hst: ["Short"],
  "lone-peak": ["Short", "Long"],
  terminus: ["Short", "Long"],
};

export const ACTION_HAND = ["Right", "Left"];

export const ACTION_BOLT_FACE: Record<string, string[]> = {
  arc: [".378 223", ".422", ".441 6 ARC", ".473 308", ".535 Mag", ".588 338 Lapua"],
  "ibi-hmb": [".380 223", ".480 308", ".535 Magnum"],
  hst: [".384 223 family", ".470 6.5 CM / 308", ".540 6.5 PRC"],
  "lone-peak": ["223", "308", "Magnum", "338 Lapua"],
  terminus: [".223", ".308", ".445 ARC/PPC", "Mag", "Lapua (Zeus long)"],
};

/** Barrel brands — house photography only (no logo tiles in scroller). */
export const BARREL_BRANDS: PhotoCard[] = [
  {
    id: "ibi",
    name: "IBI",
    image: `${IBI_HOUSE}/workshop-machinery.jpg`,
    preview: `${IBI_HOUSE}/workshop-equipment.jpg`,
  },
  {
    id: "hardy",
    name: "Hardy",
    image: `${BARREL_HOUSE}/hardy-carbon-fiber-house.jpg`,
    preview: `${HARDY_HOUSE}/hardy-rifle-hybrid-custom-nation.jpg`,
  },
  {
    id: "lothar-walther",
    name: "Lothar Walther",
    image: `${IBI_HOUSE}/workshop-detail.jpg`,
    preview: `${IBI_HOUSE}/workshop-machinery.jpg`,
  },
  {
    id: "proof",
    name: "PROOF",
    image: `${BARREL_HOUSE}/carbon-fiber-house.jpg`,
    preview: `${BARREL_HOUSE}/hardy-carbon-fiber-house.jpg`,
  },
];

/** Full words required: Stainless Steel / Carbon Fiber — house photos, never black-bg cutouts. */
export const IBI_FAMILIES: PhotoCard[] = [
  {
    id: "stainless",
    name: "Stainless Steel",
    image: `${BARREL_HOUSE}/stainless-steel-house.jpg`,
    preview: `${IBI_HOUSE}/workshop-equipment.jpg`,
  },
  {
    id: "carbon",
    name: "Carbon Fiber",
    image: `${BARREL_HOUSE}/carbon-fiber-house.jpg`,
    preview: `${BARREL_HOUSE}/hardy-carbon-fiber-house.jpg`,
  },
  {
    id: "rimfire",
    name: "Rimfire",
    image: `${IBI_HOUSE}/ibi-rimfire-prefit-custom-nation.jpg`,
    preview: `${IBI_HOUSE}/rimfire-prefit.jpg`,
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

export const PROOF_CONTOURS = ["Sendero Light", "Sendero", "Bull"];
export const PROOF_LENGTHS = ['16.5"', '18"', '20"', '22"', '24"', '26"'];
export const PROOF_CALIBRES = [
  "223 Rem",
  "6mm Creedmoor",
  "6.5 Creedmoor",
  "6.5 PRC",
  "7 PRC",
  "308 Winchester",
  "30-06",
  "300 Win Mag",
  "300 PRC",
];
export const PROOF_THREADS = ["5/8-24"];

export const LW_CONTOURS = [
  "#1100 Feather Weight Sporter",
  "#1200 Light Weight Sporter",
  "#1300 Standard Sporter",
  "#1400 Heavy Weight Sporter",
  "#2520 MTU",
  "#3250 Heavy Bull Target",
];
export const LW_LENGTHS = ['22"', '24"', '26"', '28"'];
export const LW_CALIBRES = IBI_CALIBRES.filter((item) => item !== "22 LR");
export const LW_THREADS = ["5/8-24", "1/2-28", "11° target crown (no thread)"];

export const TRIGGER_LEVERS: PhotoCard[] = [
  {
    id: "flat",
    name: "Flat lever",
    image: `${ASSOC}/triggertech-diamond-custom-nation.jpg`,
    preview: `${HST}/hst-a30-custom-nation.jpg`,
  },
  {
    id: "round",
    name: "Round lever",
    image: `${HST}/hst-a30-custom-nation.jpg`,
    preview: `${ASSOC}/triggertech-diamond-custom-nation.jpg`,
  },
];

export const ACCESSORIES: PhotoCard[] = [
  { id: "pof", name: "POF suppressor", image: "" },
  {
    id: "hardy-can",
    name: "Hardy suppressor",
    image: `${HARDY_HOUSE}/hardy-rifle-hybrid-custom-nation.jpg`,
  },
  {
    id: "falcon-s40",
    name: "Falcon S40i+",
    image: "/images/falcon-s40i.jpg",
    preview: "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg",
  },
  {
    id: "falcon-t50",
    name: "Falcon T50i+",
    image: "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg",
    preview: "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg",
  },
  {
    id: "falcon-endura",
    name: "Falcon Endura S10i+",
    image: "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg",
    preview: "/images/falcon-s40i.jpg",
  },
  { id: "mft-bag", name: "MFT rifle bag", image: "" },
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
  if (b.stockFamily === "warrior") return "Warrior G7";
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
  return b.stockFamily === "xylo" || b.stockFamily === "warrior";
}

export function actionReady(b: RifleBuild) {
  if (!b.actionBrand || !b.actionModel || !b.actionLength || !b.actionHand || !b.actionBoltFace) return false;
  if (b.actionBrand === "terminus" && b.actionModel === "apollo-lite" && b.actionLength === "Long") return false;
  return true;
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

export function buildLines(b: RifleBuild) {
  const accessories = accessoryLabels(b);
  return [
    { stepKey: "stock", name: stockLabel(b) },
    { stepKey: "action", name: actionLabel(b) },
    { stepKey: "barrel", name: barrelLabel(b) },
    { stepKey: "trigger", name: triggerLabel(b) },
    ...accessories.map((name) => ({ stepKey: "accessories", name })),
  ].filter((line) => line.name);
}

/** Hero uses preview paths — never the same src as the active scroller tile. */
export function buildHero(b: RifleBuild, step: number) {
  if (step === 0) {
    if (b.stockFamily === "grayboe" && b.stockModel) {
      const model = GRAYBOE_MODELS.find((m) => m.id === b.stockModel);
      return model?.preview || model?.image || `${GB}/eagle-lifestyle-DSC02482.jpg`;
    }
    if (b.stockFamily) {
      const fam = STOCK_FAMILIES.find((f) => f.id === b.stockFamily);
      return fam?.preview || fam?.image || `${GB}/eagle-lifestyle-DSC02482.jpg`;
    }
    return `${GB}/eagle-lifestyle-DSC02482.jpg`;
  }
  if (step === 1) {
    const brand = ACTION_BRANDS.find((f) => f.id === b.actionBrand);
    return brand?.preview || brand?.image || `${ARC}/american-rifle-company-coup-de-grace-custom-nation.jpg`;
  }
  if (step === 2) {
    if (b.barrelFamily === "carbon") return `${BARREL_HOUSE}/hardy-carbon-fiber-house.jpg`;
    if (b.barrelFamily === "stainless") return `${IBI_HOUSE}/workshop-equipment.jpg`;
    const brand = BARREL_BRANDS.find((f) => f.id === b.barrelBrand);
    return brand?.preview || brand?.image || `${IBI_HOUSE}/workshop-machinery.jpg`;
  }
  if (step === 3) return `${ASSOC}/triggertech-diamond-custom-nation.jpg`;
  if (step === 4) return "/images/falcon-s40i.jpg";
  if (b.stockFamily === "grayboe" && b.stockModel) {
    const model = GRAYBOE_MODELS.find((m) => m.id === b.stockModel);
    return model?.preview || model?.image || `${GB}/eagle-lifestyle-DSC02482.jpg`;
  }
  return `${GB}/eagle-lifestyle-DSC02482.jpg`;
}
