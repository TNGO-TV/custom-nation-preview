import type { Brand } from "./catalogue";

/** Injected in catalogue.ts so catalogue-data.json and brand-tile tests stay untouched. */
export const KROSEG_BRAND: Brand = {
  slug: "kroseg",
  name: "Kroseg Precision",
  shortName: "Kroseg",
  origin: "New Zealand",
  categories: ["Stocks & chassis"],
  description: "Premium carbon-fibre rifle stocks from New Zealand. Sister company to Hardy Rifle.",
  headline: "Carbon-fibre stocks from New Zealand.",
  story: [
    "Founded by Dan Hardy and Kaytie Goode, Kroseg Precision is a sister company to Hardy Rifle Engineering.",
    "Hunter, Competition and Tactical. Carbon Black, Hybrid, Tundra and Forest.",
  ],
  logo: "/images/configurator/st-02-kroseg-precision.png",
  logoDark: false,
  logoWidth: 640,
  logoHeight: 400,
  sources: ["https://www.krosegprecision.com/"],
  relationship: "exclusive",
  sortOrder: 25,
  heroImage: "/images/configurator/hy-01-kroseg-precision-hunter.png",
  heroAlt: "Kroseg Precision Hunter stock",
};
