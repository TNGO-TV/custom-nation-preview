import { IBI_CONTOURS } from "./rifle-builder";

export type HousePartner = { name: string; logo?: string };
export type HousePhoto = { src: string; caption: string };
export type ContourRow = { name: string; muzzle: string; length: string; family: "stainless" | "carbon" };

export const ibiTabs = [
  { id: "rimfire", label: "Rimfire barrels" },
  { id: "centrefire", label: "Centrefire barrels" },
  { id: "actions", label: "Bolt actions" },
] as const;

export const ibiMindset = "Precision is not just a standard. It's a mindset.";

export const ibiFounded = [
  "Founded by shooters, for shooters, IBI is a Canadian company that designs, engineers and produces precision barrels and bolt actions driven by a relentless pursuit of excellence. Whether you're on the competition line, in the field, or refining your skills at the range, we build barrels and actions for those who know that every shot counts.",
];

export const ibiDifference = {
  stainless: {
    title: "Stainless",
    copy: "IBI stainless barrels are made of the highest quality German 416R stainless steel. They are double stress relieved, honed on a Sunnen 1600 barrel hone to within .0001″ from end to end, 5R rifled where possible, and hand lapped. This produces the tightest tolerances in the industry, with proven match performance on the highest competition stages in the world.",
    image: "/images/configurator/ibi-stainless-barrels.png",
  },
  carbon: {
    title: "Carbon",
    copy: "Our carbon barrels keep the core of this technology but feature a proprietary manufacturing process, where the carbon portion of the barrel is bonded to the stainless core. This gives a very low matrix content, for a more rigid and durable barrel. No other company in the world does it better than IBI Precision Systems.",
    image: "/images/configurator/ibi-carbon-barrels.png",
  },
};

export const ibiClose = "When winning matters, compromise isn't an option.";

export const ibiRimfire = {
  title: "Unleash the performance your rimfire deserves",
  copy: [
    "IBI has become synonymous with their ability to produce ultra-performance barrels that will immediately elevate any current rifle set-up. With the tightest tolerances in the industry and continuous batch testing, they ensure all equipment is validated to run at optimal performance to meet their own demanding standards.",
    "The IBI rimfire drop-ins and prefits are presented below at extremely competitive pricing and will continue to disrupt the current South African market with precision barrels trusted by Olympians, World Champions and professional sport shooters and hunters worldwide.",
  ],
  close: "When winning matters, compromise isn't an option.",
  stills: [
    { src: "/images/collection/ibi-rimfire-barrels.png", caption: "IBI rimfire barrels" },
    { src: "/images/brand-photography/international-barrels/ibi-rimfire-prefit-custom-nation.jpg", caption: "IBI rimfire prefit" },
    { src: "/images/configurator/ibi-rimfire-barrels.png", caption: "IBI rimfire prefit" },
  ] satisfies HousePhoto[],
  logos: [{ name: "IBI Precision Systems", logo: "/images/brands/international-barrels.png" }] satisfies HousePartner[],
  prefit: [
    { name: "IBI Deuce 2.0", logo: "/images/brands/international-barrels.png" },
    { name: "Zermatt Arms" },
    { name: "Bergara" },
    { name: "Vudoo" },
  ] satisfies HousePartner[],
  dropIn: [{ name: "Bergara" }, { name: "CZ" }, { name: "Tikka" }, { name: "Ruger" }] satisfies HousePartner[],
};

export const ibiCentrefire = {
  title: "We are delivering the best in precision barrels.",
  copy: [
    "IBI precision manufactures the finest centrefire barrels on the market. They produce both shouldered prefits and barrel-nut style prefits for as many as 20 of the world's premium precision actions. Their industry-leading technology ensures some of the tightest tolerances in the industry which, coupled with their no-nonsense workmanship guarantee, give shooters the ultimate peace of mind.",
    "Why have most of the sport shooters not experienced IBI precision barrels and bolt actions? Because this would mean stiff competition for brands that are distributed by the monopoly that exists in this market. The investment The Custom Nation has made into the IBI brand will finally smash the monopoly and allow sport shooters the choice to experience Olympian-approved precision barrels at a fair price.",
  ],
  close: "No hype. No middlemen. Just the best in precision delivered.",
  logos: [
    { name: "IBI Precision Systems", logo: "/images/brands/international-barrels.png" },
    { name: "American Rifle Company", logo: "/images/brands/american-rifle-company.png" },
    { name: "HST Mechanik", logo: "/images/brands/hst-mechanik.png" },
    { name: "Lone Peak Arms", logo: "/images/brands/lone-peak-arms.png" },
    { name: "Terminus", logo: "/images/brands/terminus.png" },
    { name: "Faxon", logo: "/images/brands/faxon.png" },
    { name: "Borden", logo: "/images/brands/borden.png" },
    { name: "Warrior", logo: "/images/brands/warrior.png" },
  ] satisfies HousePartner[],
};

export const ibiDeuce = {
  title: "IBI Deuce 2.0",
  copy: [
    "The Deuce 2.0 rimfire action by IBI has managed to establish itself as one of the most sought-after precision actions on the market.",
    "Smooth, robust and reliable, the Deuce 2.0 is engineered for peak performance in the heat of competition. Paired with an IBI rimfire barrel, you have given yourself the edge against any other rimfire set-up.",
  ],
  photos: [
    { src: "/images/ibi/deuce-nitride.png", caption: "Deuce 2.0 nitride" },
    { src: "/images/ibi/deuce-satin.png", caption: "Deuce 2.0 satin blast" },
  ] satisfies HousePhoto[],
};

export const ibiHmb = {
  title: "IBI HMB Tactical",
  copy: [
    "IBI took over Ultimatum Precision and immediately went to work re-engineering the HMB bolt action to become even better. They added many new small adjustments like the notched feed ramp for those that like to load long. Each bolt action features a one-piece, two-lug, fluted and nitride-coated 90-degree throw bolt and, in true IBI style, wire-EDM'd bolt raceways come standard.",
    "IBI Ultimatum HMB actions are paired with a wide selection of IBI stainless steel and carbon fibre barrels, available in various calibres and contours.",
  ],
  photos: [
    { src: "/images/ibi/hmb-nitride.png", caption: "HMB Tactical nitride" },
    { src: "/images/ibi/hmb-satin.png", caption: "HMB Tactical satin blasted" },
  ] satisfies HousePhoto[],
};

export function ibiContours(): ContourRow[] {
  return IBI_CONTOURS.map((raw) => {
    const match = raw.match(/^(.*?)\s+(\.\d+)@(\d+)"$/);
    const family = raw.toLowerCase().includes("carbon") ? "carbon" : "stainless";
    if (!match) return { name: raw, muzzle: "", length: "", family };
    return { name: match[1], muzzle: match[2], length: `${match[3]}"`, family };
  });
}
