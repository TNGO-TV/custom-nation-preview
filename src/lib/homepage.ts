import type { SitePage } from "@/lib/content-types";
import data from "./homepage-data.json";

export type HomepageCopy = Omit<SitePage, "slug" | "name">;

const defaults: HomepageCopy = {
  heroEyebrow: "South Africa",
  heroTitleLine1: "Custom Nation.",
  heroTitleLine2: "",
  heroBody:
    "Exclusive manufacturers in this country. Actions, barrels, stocks, chassis and glass. We quote the rifle.",
  brandsEyebrow: "The family",
  brandsTitle: "Our brands.",
  brandsSubtitle: "",
  brandsIntro: "Each house has its own page. Associated names sit on the same build.",
  experienceEyebrow: "The trade",
  experienceTitle: "You deal with the source.",
  experienceBody1:
    "A licensed US FFL and a licensed South African company. Direct access. No extra dealer stack.",
  experienceBody2:
    "The old habit is an 18-month wait, dealer on dealer, shelf price as gospel. This line: one SA company on this side, 20–30% under the usual shelf.",
  usaEyebrow: "SA → USA",
  usaTitle: "The 18-month wait is optional.",
  usaSubtitle: "",
  usaBody:
    "South African shooters buying straight from a licensed US FFL. A licensed South African company on this side. Direct access. Expected 20–30% under the usual shelf.",
  closingEyebrow: "Custom Nation.",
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
