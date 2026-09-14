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
  experienceEyebrow: "02 / THE CLIENT EXPERIENCE",
  experienceTitle: "KNOW WHERE\nTHINGS STAND.",
  experienceBody1:
    "The Custom Nation has fought the battles and continues that fight to create the first ever direct pipeline from the USA and Europe. Every order will now feature an end-to-end tracking system detailing as much information from the time of order to the final delivery. Included in every purchase is all local paperwork, motivation letters and submissions.",
  experienceBody2:
    "Sign up via the portal here. All paperwork and required documentation will be uploaded in your own client portal which is secured by the latest in cyber security.",
  usaEyebrow: "SA → USA",
  usaTitle: "BUY USA PRODUCTS",
  usaSubtitle: "FROM SOURCE.",
  usaBody:
    "A Pipeline to new products. For the first time ever, customers can order the latest firearms and accessories directly. We have the first API connection from all major distributors and custom manufacturers cutting out at least 30% of the normal costs charged from middlemen. Our API is supplied directly by our group-owned dealership with FFL Type 01, 07, 08 and 10. Every effort is made to ensure we respect current agreements so certain brands are unfortunately not able to be included and you will have to speak to your local dealership.",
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
