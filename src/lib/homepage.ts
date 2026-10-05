import type { SitePage } from "@/lib/content-types";
import data from "./homepage-data.json";

export type HomepageCopy = Omit<SitePage, "slug" | "name">;

const defaults: HomepageCopy = {
  heroEyebrow: "South Africa",
  heroTitleLine1: "Custom Nation.",
  heroTitleLine2: "Built on excellence.",
  heroBody:
    "Exclusive manufacturers in this country. Actions, barrels, stocks, chassis and glass. We quote the rifle.",
  brandsEyebrow: "OUR BRANDS",
  brandsTitle: "Our brands.",
  brandsSubtitle: "",
  brandsIntro: "",
  experienceEyebrow: "OUR VISION",
  experienceTitle: "Break the market. Positively.",
  experienceBody1:
    "Custom Nation is here to provide our customers with the opportunity to have their dream rifle built using the best components from the leading and most innovative manufacturers across the globe. All the products offered here are from manufacturers whose reputation and quality of work is impeccable and are trusted by leading shooting professionals and hunters worldwide.",
  experienceBody2: "ZERO MIDDLE ANYONE!",
  usaEyebrow: "SA – USA",
  usaTitle: "SA – USA",
  usaSubtitle: "",
  usaBody:
    "The Custom Nation spent 18 months in pursuit of cutting out the middlemen like Easy Export and get our very own FFL registered. We did this so we are able to drive down the costs of goods and continue our pursuit of bringing this market genuinely fair pricing. We now have our own API keys straight from the USA’s biggest distributors and these feeds will soon be live on the SA – USA page where customers will be able to purchase ANY brand they wish and we will facilitate the import from start to finish.",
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
