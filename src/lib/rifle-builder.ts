export type PhotoCard = { id: string; name: string; copy?: string; image: string; logo?: boolean };

export const BUILDER_STEPS = [
  { id: "stock", title: "Stock or chassis", copy: "Choose the family, then the model, then the colour. Continue opens after the colour." },
  { id: "action", title: "Choose action", copy: "Pick the action, then length, hand and bolt face where the manufacturer lists them." },
  { id: "barrel", title: "Choose barrel", copy: "IBI, Hardy, Lothar Walther or PROOF Research. Length, contour, calibre and thread are required." },
  { id: "trigger", title: "Choose trigger", copy: "TriggerTech Diamond with a flat or round lever, or name another trigger." },
  { id: "accessories", title: "Add accessories", copy: "Optional. Skip if you only want the rifle." },
  { id: "review", title: "Review your build", copy: "Check every line. Nothing is ordered until staff send a quote and you accept." },
  { id: "submit", title: "Submit for quote", copy: "A quote is not an order. Staff review first." },
] as const;

export const STOCK_FAMILIES: PhotoCard[] = [
  { id: "grayboe", name: "Grayboe", copy: "Four stocks. Colour next.", image: "/images/brand-photography/grayboe/flagstaff-field.jpg" },
  { id: "hardy", name: "Hardy Rifle carbon", copy: "New Zealand carbon platforms.", image: "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg" },
  { id: "xylo", name: "American Rifle Company Xylo", copy: "ARC chassis.", image: "/images/brand-photography/american-rifle-company/american-rifle-company-xylo-custom-nation.jpg" },
  { id: "warrior", name: "Warrior G7 Comp", copy: "South African chassis.", image: "/images/configurator/warrior-g7-comp.png" },
];

export const GRAYBOE_MODELS: (PhotoCard & { colours: PhotoCard[] })[] = [
  {
    id: "flagstaff",
    name: "Flagstaff",
    image: "/images/brand-photography/grayboe/flagstaff-field.jpg",
    colours: [
      { id: "black", name: "Black", image: "/images/brand-photography/grayboe/flagstaff-field.jpg" },
      { id: "timber", name: "Timber Camo", image: "/images/configurator/flagstaff-timber.png" },
      { id: "sonoran", name: "Sonoran Camo", image: "/images/configurator/flagstaff-sonoran.png" },
      { id: "alpine", name: "Alpine Camo", image: "/images/configurator/flagstaff-alpine.png" },
      { id: "pine", name: "Pine Camo", image: "/images/configurator/flagstaff-pine.png" },
    ],
  },
  {
    id: "halo",
    name: "Halo",
    image: "/images/brand-photography/grayboe/halo-field.jpg",
    colours: [
      { id: "black", name: "Black", image: "/images/brand-photography/grayboe/halo-field.jpg" },
      { id: "timber", name: "Timber Camo", image: "/images/brand-photography/grayboe/halo-timber.jpg" },
      { id: "sonoran", name: "Sonoran Camo", image: "/images/configurator/halo-sonoran.png" },
      { id: "alpine", name: "Alpine Camo", image: "/images/configurator/halo-alpine.png" },
    ],
  },
  {
    id: "phoenix-2",
    name: "Phoenix 2",
    image: "/images/brand-photography/grayboe/phoenix-field.jpg",
    colours: [
      { id: "black-web", name: "Black w/ Gray Web", image: "/images/brand-photography/grayboe/phoenix-field.jpg" },
      { id: "olive-web", name: "Olive w/ Black Web", image: "/images/configurator/phoenix-olive.png" },
      { id: "tan-web", name: "Tan w/ Black Web", image: "/images/configurator/phoenix-tan.png" },
      { id: "woodland", name: "Woodland Camo", image: "/images/configurator/phoenix-woodland.png" },
      { id: "orange", name: "Hunter Orange Camo", image: "/images/configurator/phoenix-orange.png" },
    ],
  },
  {
    id: "core",
    name: "Core",
    image: "/images/brand-photography/grayboe/core-carbon.jpg",
    colours: [
      { id: "dune", name: "Forged Carbon Dune", image: "/images/configurator/core-dune.png" },
      { id: "gap", name: "Forged Carbon GAP camo", image: "/images/configurator/core-gap.png" },
      { id: "orange", name: "Forged Carbon Hunter Orange Camo", image: "/images/configurator/core-orange.png" },
      { id: "ranger", name: "Ranger Green Forged Fiberglass", image: "/images/configurator/core-ranger.png" },
      { id: "kodiak", name: "Kodiak Brown Forged Fiberglass", image: "/images/brand-photography/grayboe/core-kodiak.jpg" },
      { id: "gunner", name: "Gunner Gray Forged Fiberglass", image: "/images/configurator/core-gunner.png" },
    ],
  },
];

export const HARDY_STOCKS: PhotoCard[] = [
  { id: "hybrid", name: "The Hybrid", image: "/images/brand-photography/hardy/hardy-rifle-hybrid-custom-nation.jpg" },
  { id: "project-x", name: "Project X", image: "/images/brand-photography/hardy/hardy-rifle-project-x-custom-nation.jpg" },
  { id: "project-x-hunter", name: "Project X Hunter", image: "/images/brand-photography/hardy/hardy-rifle-project-x-hunter-custom-nation.jpg" },
  { id: "project-x-carbon-hunter", name: "Project X Carbon Hunter", image: "/images/brand-photography/hardy/carbon-hunter.jpg" },
];

export const ACTION_BRANDS: PhotoCard[] = [
  { id: "arc", name: "ARC Coup de Grâce", image: "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg" },
  { id: "ibi-hmb", name: "IBI HMB Tactical", image: "/images/brand-photography/international-barrels/ibi-hmb-action-custom-nation.jpg" },
  { id: "hst", name: "HST Mechanik A30", image: "/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg" },
  { id: "lone-peak", name: "Lone Peak Arms", image: "/images/brand-photography/associated/lone-peak-fuzion-custom-nation.jpg" },
  { id: "terminus", name: "Terminus", image: "/images/brand-photography/associated/terminus-zeus-custom-nation.jpg" },
];

export const ACTION_MODELS: Record<string, PhotoCard[]> = {
  arc: [{ id: "cdg", name: "Coup de Grâce", image: "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg" }],
  "ibi-hmb": [{ id: "hmb-tactical", name: "HMB Tactical", image: "/images/brand-photography/international-barrels/ibi-hmb-action-custom-nation.jpg" }],
  hst: [{ id: "a30", name: "A30", image: "/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg" }],
  "lone-peak": [
    { id: "fuzion", name: "Fuzion", image: "/images/brand-photography/associated/lone-peak-fuzion-custom-nation.jpg" },
    { id: "razor", name: "Razor", image: "/images/brand-photography/associated/lone-peak-fuzion-custom-nation.jpg" },
  ],
  terminus: [
    { id: "zeus", name: "Zeus", image: "/images/brand-photography/associated/terminus-zeus-custom-nation.jpg" },
    { id: "apollo-lite", name: "Apollo Lite", image: "/images/brand-photography/associated/terminus-zeus-custom-nation.jpg" },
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

export const BARREL_BRANDS: PhotoCard[] = [
  { id: "ibi", name: "IBI Precision Systems", image: "/images/collection/ibi-stainless-barrels.jpg" },
  { id: "hardy", name: "Hardy Rifle", image: "/images/brands/hardy.png", logo: true },
  { id: "lothar-walther", name: "Lothar Walther", image: "/images/brands/lothar-walther.png", logo: true },
  { id: "proof", name: "PROOF Research", image: "/images/brands/proof-research.png", logo: true },
];

export const IBI_FAMILIES: PhotoCard[] = [
  { id: "stainless", name: "Stainless 416R", image: "/images/collection/ibi-stainless-barrels.jpg" },
  { id: "carbon", name: "Carbon", image: "/images/collection/ibi-carbon-barrels.jpg" },
  { id: "rimfire", name: "Rimfire", image: "/images/brand-photography/international-barrels/ibi-rimfire-prefit-custom-nation.jpg" },
];

export const IBI_CONTOURS = [
  "Mountain Lite .60@24\"",
  "Medium Hunter .63@26\"",
  "Standard Hunter .71@26\"",
  "Remington Varmint .82@26\"",
  "Medium Palma .82@26\"",
  "M24/M40 .90@26\"",
  "Heavy Palma .92@26\"",
  "MTU .93@26\"",
  "Viking MTU 1.00@26\"",
  "Straight Bull 1.25@26\"",
  "Carbon Alpine .80@22\"",
  "Carbon Hunter .89@26\"",
];

export const IBI_LENGTHS = ["16\"", "18\"", "20\"", "22\"", "24\"", "26\"", "28\"", "30\""];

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

export const HARDY_BARREL_FAMILIES = ["Stainless 416R", "Carbon wrapped", "Fluted"];
export const HARDY_BARREL_CONTOURS = ["Medium Palma", "M24/M40", "MTU", "Viking MTU"];
export const HARDY_BARREL_LENGTHS = ["22\"", "24\"", "26\""];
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
export const PROOF_LENGTHS = ["16.5\"", "18\"", "20\"", "22\"", "24\"", "26\""];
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
export const LW_LENGTHS = ["22\"", "24\"", "26\"", "28\""];
export const LW_CALIBRES = IBI_CALIBRES.filter((item) => item !== "22 LR");
export const LW_THREADS = ["5/8-24", "1/2-28", "11° target crown (no thread)"];

export const TRIGGER_LEVERS: PhotoCard[] = [
  { id: "flat", name: "Diamond — Flat lever", image: "/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg" },
  { id: "round", name: "Diamond — Round lever", image: "/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg" },
];

export const ACCESSORIES: PhotoCard[] = [
  { id: "pof", name: "POF suppressor", copy: "We’ll confirm the model with you.", image: "" },
  { id: "hardy-can", name: "Hardy Rifle suppressor", image: "/images/brands/hardy.png", logo: true },
  { id: "falcon-s40", name: "Falcon S40i+", image: "/images/falcon-s40i.jpg" },
  { id: "falcon-t50", name: "Falcon T50i+", image: "/images/brand-photography/falcon/falcon-t50i-plus-custom-nation.jpg" },
  { id: "falcon-endura", name: "Falcon Endura S10i+", image: "/images/brand-photography/falcon/falcon-endura-s10i-plus-custom-nation.jpg" },
  { id: "mft-bag", name: "Mission First Tactical rifle bag", image: "" },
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
    return model ? `Hardy ${model}` : "Hardy Rifle carbon";
  }
  if (b.stockFamily === "xylo") return "ARC Xylo chassis";
  if (b.stockFamily === "warrior") return "Warrior G7 Comp";
  return named(STOCK_FAMILIES, b.stockFamily);
}

export function actionLabel(b: RifleBuild) {
  if (!b.actionBrand) return "";
  const brand = named(ACTION_BRANDS, b.actionBrand);
  const model = named(ACTION_MODELS[b.actionBrand] || [], b.actionModel);
  const bits = [brand, model, b.actionLength, b.actionHand, b.actionBoltFace].filter(Boolean);
  return bits.join(" · ");
}

export function barrelLabel(b: RifleBuild) {
  if (!b.barrelBrand) return "";
  const brand = named(BARREL_BRANDS, b.barrelBrand);
  return [brand, named(IBI_FAMILIES, b.barrelFamily) || b.barrelFamily, b.barrelContour, b.barrelLength, b.barrelCalibre, b.barrelThread, b.barrelFluting]
    .filter(Boolean)
    .join(" · ");
}

export function triggerLabel(b: RifleBuild) {
  if (b.triggerKind === "diamond") return b.triggerLever === "flat" ? "TriggerTech Diamond · Flat lever" : b.triggerLever === "round" ? "TriggerTech Diamond · Round lever" : "TriggerTech Diamond";
  if (b.triggerKind === "other") return [b.triggerOtherBrand, b.triggerOtherModel].filter(Boolean).join(" · ") || "Other trigger";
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
  if (b.barrelBrand === "ibi") {
    return Boolean(b.barrelFamily && b.barrelContour && b.barrelLength && b.barrelCalibre && b.barrelThread);
  }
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

export function buildHero(b: RifleBuild, step: number) {
  if (step === 0) {
    if (b.stockFamily === "grayboe" && b.stockModel) {
      const model = GRAYBOE_MODELS.find((m) => m.id === b.stockModel);
      const colour = model?.colours.find((c) => c.id === b.stockColour);
      return colour?.image || model?.image || "/images/brand-photography/grayboe/flagstaff-field.jpg";
    }
    return STOCK_FAMILIES.find((f) => f.id === b.stockFamily)?.image || "/images/brand-photography/grayboe/flagstaff-field.jpg";
  }
  if (step === 1) return ACTION_BRANDS.find((f) => f.id === b.actionBrand)?.image || "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg";
  if (step === 2) return BARREL_BRANDS.find((f) => f.id === b.barrelBrand)?.image || "/images/collection/ibi-stainless-barrels.jpg";
  if (step === 3) return "/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg";
  if (step === 4) return "/images/falcon-s40i.jpg";
  return "/images/brand-photography/grayboe/flagstaff-field.jpg";
}
