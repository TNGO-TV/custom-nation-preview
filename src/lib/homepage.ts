import type { SitePage } from "@/lib/content-types";
import data from "./homepage-data.json";

export type HomepageCopy = Omit<SitePage, "slug" | "name">;

const defaults: HomepageCopy = {
  heroEyebrow: "CUSTOM NATION · SOUTH AFRICA",
  heroTitleLine1: "BUILD ON",
  heroTitleLine2: "ELITE FOUNDATIONS.",
  heroBody:
    "From Hardy in New Zealand to VOERE in Austria.\nExclusive partnerships. A South African identity.",
  brandsEyebrow: "01 / OUR BRANDS",
  brandsTitle: "MEET THE BRANDS.",
  brandsSubtitle: "EXPLORE THEIR STORIES.",
  brandsIntro: "Get to know our {count} exclusive partners. Choose a brand to explore its story and collection.",
  experienceEyebrow: "THE TRADE",
  experienceTitle: "KNOW WHERE YOU STAND.",
  experienceBody1:
    "Eighteen months in a queue, or a licensed US FFL and a licensed South African company. Direct access. No extra dealer stack.",
  experienceBody2:
    "The old habit is an 18-month wait, dealer on dealer, shelf price as gospel. This line: you deal with the source, one SA company on this side, 20–30% under the usual shelf.",
  usaEyebrow: "SA → USA",
  usaTitle: "THE RULEBOOK",
  usaSubtitle: "IS OPEN.",
  usaBody:
    "South African customers buying straight from a licensed US FFL. A licensed South African company on this side. Direct access. No extra dealer stack.",
  closingEyebrow: "AFRICAN ROOTS. AN INTERNATIONAL CONVERSATION.",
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
