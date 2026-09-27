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
    image: `${GB}/flagstaff-hero.jpg`,
    preview: `${GB}/flagstaff-field-a.jpg`,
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
