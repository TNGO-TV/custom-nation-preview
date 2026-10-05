/** American Rifle Company brand-house copy — Zenas sheet 2026-10-05. */

export type HousePhoto = { src: string; caption: string };

const ARC = "/images/arc";

/** Hero overlay line (verbatim). */
export const arcHeroLine = "WE ENCOURAGE YOU TO LIVE AND LET LIVE.";

export const arcHero = `${ARC}/xylo-lifestyle.jpg`;

/** Existing brand menu logo; no logo in the ARC asset pack. */
export const arcLogo = "/images/brands/american-rifle-company.png";

/** Mission paragraph (verbatim). */
export const arcMission =
  "American Rifle Company's mission is offering a means for securing your right to life, liberty, and the pursuit of happiness.  To that end, we seek truth about technical fundamentals from which we engineer high performance and reliable quality products.";

export const arcXyloHeading = "| XYLO Chassis";

export const arcXyloIntro = [
  "The Custom Nation is very excited that our vision for the American Rifle Company brand is coming to life, slowly but surely. The XYLO Chassis is not just eye catching, it is packed full of features from their internal level to the ultimate adjustibility that provides shooters a level of comfort not seen in any other chassis on the market.",
  "When you see the detail in this chassis it is striking to comprehend that it is machined from a single piece of 7075 aluminum for exceptional strength. The walnut grip just adds a touch of class and ultimate comfort.",
] as const;

/** Full XYLO pack (kept for reference / future use). */
export const arcXyloPhotos = [
  { src: `${ARC}/xylo-chassis.png`, caption: "XYLO Chassis" },
  { src: `${ARC}/xylo-chassis-level.png`, caption: "Internal level" },
  { src: `${ARC}/xylo-chassis-cheek-adjustment.png`, caption: "Cheek adjustment" },
  { src: `${ARC}/xylo-chassis-fore-end.png`, caption: "Fore-end" },
  { src: `${ARC}/xylo-chassis-lop.png`, caption: "Length of pull" },
  { src: `${ARC}/xylo-chassis-magazine-well.png`, caption: "Magazine well" },
  { src: `${ARC}/xylo-chassis-walnut-grip.png`, caption: "Walnut grip" },
] satisfies HousePhoto[];

/** Three equal showcase shots — horizontal row, not a scroller. */
export const arcXyloShowcaseRow = [
  { src: `${ARC}/xylo-chassis.png`, caption: "XYLO Chassis" },
  { src: `${ARC}/xylo-chassis-level.png`, caption: "Internal level" },
  { src: `${ARC}/xylo-chassis-walnut-grip.png`, caption: "Walnut grip" },
] satisfies HousePhoto[];

export const arcXyloTabs = [
  {
    id: "general-info" as const,
    label: "General Info",
    items: [
      "Machined from a single piece of 7075 aluminum for exceptional strength",
      "Short action chassis weighs 4.6 pounds",
      "Long action chassis weighs 4.7 pounds",
      "Aluminum bag rider is included",
    ],
  },
  {
    id: "compatibility" as const,
    label: "Compatibility",
    items: [
      "All American Rifle Company actions, Remington M700 actions and clones",
      'Short action chassis takes AICS magazines | Long action takes 3.850" (CIP) length mags',
      'Clearance for up to 1.25" diameter straight barrel',
      "Max weight is about 10.4 pounds with full weight kit",
    ],
  },
] as const;

/** Heading uses Coupe; body paragraphs use Coup — both verbatim from the sheet. */
export const arcCoupHeading = "| Coupe De Grâce";

export const arcCoupIntro = [
  "Whether it puts competitors out of their misery or puts an end to the confusion resulting from the myriad of other bolt actions with little or nothing to distinguish one from the other, American Rifle Company's Coup De Grâce is certainly worthy of its name.",
  "The Coup De Grâce does more with less and looks great doing it with its beautiful and simplified design. The bolt assembly is composed of only sixteen parts, but can function with as few as twelve, of which two are springs and one is a pin. The entire bolt, even the striker assembly, can be disassembled in the field without the use of tools.",
  "The Coup De Grâce is explosively tested for safety at pressures that greatly exceed standard proof loads.",
] as const;

export const arcBoltFaceImage = {
  src: `${ARC}/arc-bolt-face-dimensions.png`,
  alt: "ARC Bolt Face Dimensions",
} as const;

export const arcCoupTabs = [
  {
    id: "bolt-face" as const,
    label: "Bolt Face",
    kind: "image" as const,
  },
  {
    id: "receiver" as const,
    label: "Receiver",
    kind: "list" as const,
    items: [
      "Remington 700 footprint",
      '.1875"  thick Integral recoil lug',
      "Integral 20 or 30 MOA Picatinny rail",
      'Center of bore to top of Picatinny rail 1.036"',
      "1.0625-20 UN 2B barrel thread",
      "AIAW optimized - no mag latch modifications necessary (short action)",
      "AICS compatible with optional forward hard stop piece (short action)",
      'AICS 3.850"/CIP magazine compatibility (long action)',
      "DLC coated",
    ],
  },
  {
    id: "bolt" as const,
    label: "Bolt",
    kind: "list" as const,
    items: [
      "Tool-less bolt assembly",
      '3 lug interchangeable floating bolt heads 0.378" to 0.588"',
      "70° bolt rotation",
      "Controlled-round-feed extractor with ability to push/single feed",
      "Pivoting handle primary extraction",
      "Fixed handle option for conventional cam extraction",
      "Dual cocking cams",
      "Toroidal bolt-lug bearing surfaces",
      "Standard 5/16-24 UNF 2A bolt knob thread",
      "Black nitride finish",
    ],
  },
] as const;

/** Coup De Grace slider — renders A–F (skip D/PDF), then bolt-action still. */
export const arcCoupPhotos = [
  { src: `${ARC}/coup-de-grace-render-a.png`, caption: "Coup De Grâce A" },
  { src: `${ARC}/coup-de-grace-render-b.png`, caption: "Coup De Grâce B" },
  { src: `${ARC}/coup-de-grace-render-c.png`, caption: "Coup De Grâce C" },
  { src: `${ARC}/coup-de-grace-render-e.png`, caption: "Coup De Grâce E" },
  { src: `${ARC}/coup-de-grace-render-f.png`, caption: "Coup De Grâce F" },
  { src: `${ARC}/coup-de-grace-bolt-action.webp`, caption: "Coup De Grâce bolt action" },
] satisfies HousePhoto[];

/**
 * Lifestyle scroller photos. Only the hero lifestyle image exists in the pack;
 * add more paths here when further lifestyle shots arrive.
 */
export const arcLifestylePhotos = [
  { src: `${ARC}/xylo-lifestyle.jpg`, caption: "XYLO lifestyle" },
] satisfies HousePhoto[];

/** Published hotspot banners whose slug is `arc` or starts with `arc-`. */
export const ARC_HOTSPOT_SLUG_PREFIX = "arc";

/** Static review-tip hero hotspot artwork (16:5). Used until a published arc/arc-* banner exists. */
export const arcHotspotReviewArtwork = `${ARC}/american-rifle-company-hotspot-banner.jpg`;
