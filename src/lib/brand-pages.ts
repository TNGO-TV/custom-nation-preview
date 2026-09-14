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
      src: "/images/configurator/arc-xylo.png",
      alt: "American Rifle Company Xylo chassis",
      width: 599,
      height: 312,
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
      src: "/images/brand-photography/hardy/hybrid-alpine.jpg",
      alt: "Hardy Hybrid in the Southern Alps",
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
      src: "/images/configurator/ibi-stainless-barrels.png",
      alt: "IBI Precision Systems stainless barrels",
      width: 800,
      height: 400,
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
      src: "/images/brand-photography/grayboe/flagstaff-field.jpg",
      alt: "Grayboe Flagstaff in the field",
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
      src: "/images/originals/falcon-s40i-stock.jpg",
      alt: "Falcon Optical Systems S40i+",
      width: 1600,
      height: 900,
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
      src: "/images/collection/voere-x3.png",
      alt: "VOERE X3 precision rifle",
      width: 800,
      height: 240,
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
      src: "/images/configurator/hst-a30.png",
      alt: "HST Mechanik A30 action",
      width: 800,
      height: 400,
    },
    groups: [{ id: "brand-collection", eyebrow: "HST MECHANIK", title: "THE A30.", slugs: ["hst-a30"] }],
    specials: true,
  },
  "lone-peak-arms": {
    hero: {
      src: "/images/configurator/lone-peak-fuzion-razor.png",
      alt: "Lone Peak Arms Fuzion and Razor actions",
      width: 800,
      height: 400,
    },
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
    hero: {
      src: "/images/configurator/terminus-zeus-apollo.png",
      alt: "Terminus Zeus and Apollo actions",
      width: 800,
      height: 400,
    },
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
    hero: {
      src: "/images/configurator/warrior-g7-comp.png",
      alt: "Warrior Gen 7 Comp chassis",
      width: 800,
      height: 400,
    },
    groups: [{ id: "brand-collection", eyebrow: "WARRIOR", title: "THE G7 COMP.", slugs: ["warrior-g7-comp"] }],
  },
  triggertech: {
    hero: {
      src: "/images/configurator/triggertech-diamond.png",
      alt: "TriggerTech Diamond trigger",
      width: 800,
      height: 400,
    },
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
