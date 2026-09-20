import { IBI_CONTOURS } from "./rifle-builder";

export type HousePartner = { name: string; logo?: string };
export type HousePhoto = { src: string; caption: string };
export type ContourRow = { name: string; muzzle: string; length: string; family: "stainless" | "carbon" };

const I = "/images/brand-photography/international-barrels";

export const ibiTabs = [
  { id: "rimfire", label: "Rimfire" },
  { id: "centrefire", label: "Centrefire" },
  { id: "actions", label: "Actions" },
] as const;

export const ibiMindset = "Precision is a mindset.";

export const ibiHero = `${I}/hmb-6.jpg`;

export const ibiOpenPhoto = `${I}/deuce-left-ss.jpg`;

export const ibiDifference = {
  stainless: {
    title: "Stainless Steel",
    image: "/images/brand-photography/barrels/stainless-steel-house.jpg",
  },
  carbon: {
    title: "Carbon Fiber",
    // Real Drive asset only — no invented black-out cutout.
    image: "/images/brand-photography/barrels/carbon-fiber-house.jpg",
  },
};

export const ibiRimfire = {
  title: "Rimfire",
  stills: [
    { src: `${I}/rimfire-prefit.jpg`, caption: "Rimfire Prefit" },
    { src: `${I}/rimfire-drop-in.jpg`, caption: "Drop-in" },
    { src: `${I}/rimfire-prefit-alt.jpg`, caption: "Prefit" },
  ] satisfies HousePhoto[],
  prefit: ["IBI Deuce 2.0", "Zermatt Arms", "Bergara", "Vudoo"],
  dropIn: ["Bergara", "CZ", "Tikka", "Ruger"],
};

export const ibiCentrefire = {
  title: "Centrefire",
  partners: [
    "American Rifle Company",
    "HST Mechanik",
    "Lone Peak Arms",
    "Terminus",
    "Faxon",
    "Borden",
    "Warrior",
  ],
};

export const ibiDeuce = {
  title: "Deuce 2.0",
  photos: [
    { src: `${I}/deuce-left-ss.jpg`, caption: "Stainless Steel" },
    { src: `${I}/deuce-left-nitride.jpg`, caption: "Nitride" },
    { src: `${I}/deuce-right-ss.jpg`, caption: "Right · Stainless Steel" },
    { src: `${I}/deuce-right-nitride.jpg`, caption: "Right · Nitride" },
  ] satisfies HousePhoto[],
};

export const ibiHmb = {
  title: "HMB Tactical",
  photos: [
    { src: `${I}/ultimatum-hmb-tactical.jpg`, caption: "HMB Tactical" },
    { src: `${I}/ultimatum-hmb-ss.jpg`, caption: "HMB Action" },
    { src: `${I}/hmb-6.jpg`, caption: "HMB" },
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
