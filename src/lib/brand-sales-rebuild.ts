/** Extra house models wired from existing Drive stills. brand-sales reads this. */

export type RebuildModel = {
  slug: string;
  name: string;
  line?: string;
  image?: string;
};

const ARC_MODELS: RebuildModel[] = [
  {
    slug: "arc-coup-de-grace",
    name: "Coup de Grâce",
    line: "Sixteen parts. Seventy-degree throw. Strips in the field without tools.",
    image: "/images/brand-photography/american-rifle-company/american-rifle-company-coup-de-grace-custom-nation.jpg",
  },
  {
    slug: "arc-xylo",
    name: "Xylo",
    line: "Maximum shootability from the chassis. Drop-in for the Coup de Grâce.",
    image: "/images/brand-photography/american-rifle-company/american-rifle-company-xylo-custom-nation.jpg",
  },
];

const VOERE_MODELS: RebuildModel[] = [
  {
    slug: "voere-m2",
    name: "M2",
    image: "/images/brand-photography/voere/voere-m2-custom-nation.jpg",
  },
  {
    slug: "voere-victor-3",
    name: "Victor 3",
    image: "/images/brand-photography/voere/voere-victor-3-custom-nation.jpg",
  },
];

export function rebuildModelsFor(slug: string): RebuildModel[] {
  if (slug === "american-rifle-company") return ARC_MODELS;
  if (slug === "voere") return VOERE_MODELS;
  return [];
}

export function rebuildCollectionTitle(slug: string, fallback: string) {
  if (slug === "voere" && VOERE_MODELS.length) return "The rifles.";
  return fallback;
}
