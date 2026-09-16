import type { SitePage } from "@/lib/content-types";
import data from "./homepage-data.json";

export type HomepageCopy = Omit<SitePage, "slug" | "name">;

const defaults: HomepageCopy = {
  heroEyebrow: "Exclusive in South Africa",
  heroTitleLine1: "Custom precision.",
  heroTitleLine2: "Built for this country.",
  heroBody:
    "Hardy, Grayboe, IBI, American Rifle Company, VOERE, HST Mechanik and Falcon Optical Systems. Quoted from Pretoria.",
  brandsEyebrow: "Exclusive manufacturers",
  brandsTitle: "Seven houses.",
  brandsSubtitle: "One South African company.",
  brandsIntro:
    "{count} exclusive partners. Actions, barrels, stocks, chassis and glass — chosen for the rifle, not the shelf.",
  experienceEyebrow: "The trade",
  experienceTitle: "You deal with the source.",
  experienceBody1:
    "A licensed US FFL and a licensed South African company. Direct access. No extra dealer stack.",
  experienceBody2:
    "The old habit is an 18-month wait, dealer on dealer, shelf price as gospel. This line: one SA company on this side, 20–30% under the usual shelf.",
  usaEyebrow: "SA → USA",
  usaTitle: "South Africa.",
  usaSubtitle: "An international pipeline.",
  usaBody:
    "South African customers buying straight from a licensed US FFL. A licensed South African company on this side.",
  closingEyebrow: "Pretoria. The rifle starts here.",
};

const copyKeys = [
  "heroEyebrow",
  "heroTitleLine1",
  "heroTitleLine2",
  "heroBody",
  "brandsEyebrow",
  "brandsTitle",
  "brandsSubtitle",
  "brandsIntro",
  "experienceEyebrow",
  "experienceTitle",
  "experienceBody1",
  "experienceBody2",
  "usaEyebrow",
  "usaTitle",
  "usaSubtitle",
  "usaBody",
  "closingEyebrow",
] as const satisfies readonly (keyof HomepageCopy)[];

function text(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value : fallback;
}

export function homepageCopy(source: Partial<HomepageCopy> = data as Partial<HomepageCopy>): HomepageCopy {
  return Object.fromEntries(copyKeys.map((key) => [key, text(source[key], defaults[key])])) as HomepageCopy;
}

export const homepage = homepageCopy();
