export type BrandHero = { src: string; alt: string; width: number; height: number; fit?: "cover" | "contain" };
export type BrandGroup = {
  id: string;
  eyebrow: string;
  title: string;
  slugs: string[];
  presentation?: "cards" | "list";
};

export type BrandPage = {
  hero?: BrandHero;
  groups?: BrandGroup[];
  specials?: boolean;
  showcase?: boolean;
};

export const brandPages: Record<string, BrandPage> = {
  "american-rifle-company": {
    hero: {
      src: "/images/brands/american-rifle-company.png",
      alt: "American Rifle Company logo",
      width: 800,
      height: 400,
      fit: "contain",
    },
    groups: [
      {
        id: "brand-collection",
        eyebrow: "EXPLORE ARC",
        title: "THE COLLECTION.",
        slugs: ["arc-coup-de-grace", "arc-xylo"],
      },
    ],
    specials: true,
    showcase: true,
  },
  hardy: {
    hero: {
      src: "/images/brand-photography/hardy/carbon-hunter.jpg",
      alt: "Hikers carrying rifles through mountain terrain",
      width: 1800,
      height: 1200,
      fit: "cover",
    },
    groups: [
      {
        id: "brand-collection",
        eyebrow: "HARDY RIFLES",
        title: "THE RIFLES.",
        slugs: ["hardy-hybrid", "hardy-project-x", "hardy-project-x-hunter", "hardy-project-x-carbon-hunter"],
      },
    ],
    specials: true,
  },
  "international-barrels": {
    hero: {
      src: "/images/brand-photography/international-barrels/workshop-equipment.jpg",
      alt: "IBI Precision Systems workshop",
      width: 1600,
      height: 1067,
      fit: "cover",
    },
    groups: [
      {
        id: "brand-collection",
        eyebrow: "IBI BARRELS",
        title: "THE BARRELS.",
        slugs: ["ibi-stainless-barrels", "ibi-carbon-barrels", "ibi-rimfire-barrels"],
      },
      {
        id: "ibi-actions",
        eyebrow: "IBI ACTIONS",
        title: "THE ACTIONS.",
        slugs: ["ibi-barrelled-actions"],
      },
    ],
    specials: true,
  },
  grayboe: {
    hero: {
      src: "/images/brand-photography/grayboe/halo-field.jpg",
      alt: "Grayboe Halo stock detail with a mounted optic",
      width: 1800,
      height: 1201,
      fit: "cover",
    },
    groups: [
      {
        id: "brand-collection",
        eyebrow: "GRAYBOE STOCKS",
        title: "THE RANGE.",
        slugs: ["grayboe-flagstaff", "grayboe-halo", "grayboe-phoenix-2", "grayboe-core"],
      },
    ],
    specials: true,
  },
  "falcon-optics": {
    hero: {
      src: "/images/brands/falcon-optics.png",
      alt: "Falcon Optical Systems logo",
      width: 800,
      height: 400,
      fit: "contain",
    },
    groups: [
      {
        id: "brand-collection",
        eyebrow: "FALCON OPTICS",
        title: "THE SCOPES.",
        slugs: ["falcon-s40i", "falcon-t50i", "falcon-endura-s10i"],
      },
    ],
    specials: true,
  },
  voere: {
    hero: {
      src: "/images/brands/voere.png",
      alt: "VOERE logo",
      width: 800,
      height: 400,
      fit: "contain",
    },
    groups: [
      {
        id: "brand-collection",
        eyebrow: "VOERE RIFLES",
        title: "THE RANGE.",
        slugs: ["voere-victor-3-rimfire", "voere-victor-3-alpha", "voere-m2", "voere-x3", "voere-x5"],
      },
    ],
    specials: true,
  },
  "hst-mechanik": {
    hero: {
      src: "/images/brands/hst-mechanik.png",
      alt: "HST Mechanik logo",
      width: 800,
      height: 400,
      fit: "contain",
    },
    groups: [{ id: "brand-collection", eyebrow: "HST MECHANIK", title: "THE A30.", slugs: ["hst-a30"] }],
    specials: true,
  },
  "lone-peak-arms": {
    groups: [
      {
        id: "brand-collection",
        eyebrow: "LONE PEAK ARMS",
        title: "THE ACTIONS.",
        slugs: ["lone-peak-fuzion", "lone-peak-razor"],
      },
    ],
  },
  terminus: {
    groups: [
      {
        id: "brand-collection",
        eyebrow: "TERMINUS ACTIONS",
        title: "THE ACTIONS.",
        slugs: ["terminus-zeus", "terminus-apollo-lite"],
      },
    ],
  },
  faxon: {
    groups: [{ id: "brand-collection", eyebrow: "FAXON FIREARMS", title: "THE FX7.", slugs: ["faxon-fx7"] }],
  },
  warrior: {
    groups: [{ id: "brand-collection", eyebrow: "WARRIOR", title: "THE G7 COMP.", slugs: ["warrior-g7-comp"] }],
  },
  triggertech: {
    groups: [{ id: "brand-collection", eyebrow: "TRIGGERTECH", title: "DIAMOND.", slugs: ["triggertech-diamond"] }],
  },
  borden: {
    groups: [{ id: "brand-collection", eyebrow: "BORDEN ACCURACY", title: "THE ACTIONS.", slugs: ["borden-actions"] }],
  },
  "proof-research": {
    groups: [{ id: "brand-collection", eyebrow: "PROOF RESEARCH", title: "THE BARRELS.", slugs: ["proof-barrels"] }],
  },
  "custom-rifle-barrels": {
    groups: [{ id: "brand-collection", eyebrow: "CRB", title: "THE BARRELS.", slugs: ["crb-barrels"] }],
  },
  "lothar-walther": {
    groups: [{ id: "brand-collection", eyebrow: "LOTHAR WALTHER", title: "THE BARRELS.", slugs: ["lothar-walther-barrels"] }],
  },
};
