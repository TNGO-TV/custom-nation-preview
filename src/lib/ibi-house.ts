/** IBI Precision Systems brand-house copy — Zenas sheet 2026-10-05. */

export type HousePartner = { name: string; logo?: string };
export type HousePhoto = { src: string; caption: string };

const I = "/images/brand-photography/international-barrels";
const KROSEG_LOGOS = "/images/kroseg/logos";

/** Hero line (verbatim). Also used on public-home tile. */
export const ibiMindset = "PRECISION IS NOT JUST A STANDARD....IT'S A MINDSET";

export const ibiHero = "/images/brand-heroes/ibi-precision-systems.jpeg";

export const ibiLogo = "/images/brands/international-barrels.png";

export const ibiIntro =
  "Founded by shooters, for shooters, IBI is a Canadian company that designs, engineers and produces precision barrels and bolt actions driven by a relentless pursuit of excellence. Whether you're on the competition line, in the field, or refining your skills at the range, we build barrels and actions for those who know that every shot counts.";

export const ibiHeadline = "WHEN WINNING MATTERS, COMPROMISE ISN'T AN OPTION.";

export const ibiStory = [
  "At International Barrels not only do we enjoy making fine barrels, but we enjoy shooting them too!",
  "Our mission is to make the best shooting barrels possible, and get them into your hands in a reasonable and timely manner.",
  "The Custom Nation spent time at Shot Show 2026 which allowed us to have great conversations on the future expansion of their company. The IBI management and ownership consisting of current shooters including Olympians and World Champions so we knew they would be a perfect fit for our plans for the industry in South Africa.",
] as const;

/** Banner-shaped Deuce art already in repo (2000×800). */
export const ibiDeuceBanner = {
  src: "/images/ibi/deuce-hero.jpg",
  alt: "IBI Deuce 2.0",
} as const;

export const ibiBarrelsHeading = "| BARRELS";

export const ibiBarrelsCopy = [
  "The biggest advancement in precision barrels is not technology or marketing, it is a faultless process built from hours of refinement and a refusal to be tempted to look for easier ways to do it. IBI Precision Systems continues that mantra with a line up of barrels that excel at the highest level of competitive shooting: the Olympics.",
  "IBI Barrels and actions are currently used by the world’s elite shooting professionals and they continue to build on their expertise by rapidly expanding their production capability to meet a growing demand. The Custom Nation provides an unwavering and committed endorsement for IBI Precision Systems and will stand firm on our belief that IBI Barrels is the new leader in precision barrels.",
] as const;

/** Existing fitment logos where present; otherwise text / empty slot. */
export const ibiCentrefireDropIn: HousePartner[] = [
  { name: "Tikka", logo: `${KROSEG_LOGOS}/tikka.jpg` },
  { name: "Sako", logo: `${KROSEG_LOGOS}/sako.png` },
  { name: "Ruger" },
  { name: "Winchester" },
  { name: "Remington", logo: `${KROSEG_LOGOS}/remington.png` },
  { name: "Bergara" },
];

/** Custom-action list not supplied — empty labeled placeholder only. */
export const ibiCentrefirePrefitPlaceholder =
  "Custom-action logos — list not supplied (ask Zenas)";

export const ibiRimfireDropInCopy = [
  "Premium 416R German stainless steel, each barrel is rigorously honed and hand-lapped for custom-level shot-to-shot consistency—no compromise needed.",
  "Simply drop them into your factory CZ 455/457, Tikka T1X, Ruger 10/22, or Ruger RPR and see your groups shrink immediately",
] as const;

export const ibiRimfireDropInLogos: HousePartner[] = [
  { name: "Tikka", logo: `${KROSEG_LOGOS}/tikka.jpg` },
  { name: "Bergara" },
  { name: "CZ" },
  { name: "Ruger 10/22" },
];

export const ibiRimfirePrefit = ["Deuce 2.0", "RimX"] as const;

export const ibiHmbTactical = {
  title: "IBI HMB Tactical",
  paragraphs: [
    "Build your custom precision rifle on the HMB Tactical action. Featuring a standard Remington 700 footprint and a robust thick tang, it provides the ultimate foundation for reliability and accuracy.",
    "Every HMB action is machined in-house, featuring wire-EDM’d raceways for ultra-smooth cycling and a precision-engineered design. Whether you’re chasing podiums or big game, the HMB is the foundation you can trust.",
  ] as const,
  photos: [
    { src: `${I}/ultimatum-hmb-tactical.jpg`, caption: "HMB Tactical" },
    { src: `${I}/hmb-6.jpg`, caption: "HMB" },
    { src: "/images/ibi/hmb-nitride.png", caption: "HMB Nitride" },
  ] satisfies HousePhoto[],
};

export const ibiHmbHunter = {
  title: "IBI HMB Hunter",
  paragraphs: [
    "Build the ultimate lightweight hunting rifle with the HMB Hunter action. Featuring a standard Remington 700 footprint for maximum compatibility with your favorite stocks and chassis, it’s the ideal foundation for your next build. Pair with our carbon barrels for a high-performance, ultra-lightweight setup.",
    "A Remington 700 footprint action",
  ] as const,
  photos: [
    { src: `${I}/ultimatum-hmb-ss.jpg`, caption: "HMB Hunter" },
    { src: `${I}/ibi-hmb-action-custom-nation.jpg`, caption: "HMB Action" },
    { src: "/images/ibi/hmb-satin.png", caption: "HMB Satin" },
  ] satisfies HousePhoto[],
};

export const ibiSpecTabs = [
  {
    id: "core-specs",
    label: "Core Specs",
    items: [
      "Precision Geometry: Wire EDM’d bolt raceways and convex bolt face for reliable feeding.",
      "Versatile Design: Accepts Savage small shank threaded barrels (1 1/16-20 pitch) and flat-faced prefits.",
      "Custom Fit: Remington 700-based footprint.",
      "Rugged Reliability: 90-degree bolt throw, Sako/Tikka-style extractor, and silicon chrome firing pin spring.",
      "Included Accessories: Hard-anodized 20 MOA rail (8-40 screws) and pinned recoil lug.",
      "User-Friendly: Replaceable bolt handles and notched feed ramp for long-loading cartridges.",
    ],
  },
  {
    id: "action-compatibility",
    label: "Action & Compatibility",
    items: [
      "Remington 700 footprint (compatible with existing stocks, chassis, and triggers).",
      "Accepts Savage Small Shank threaded barrels (1 1/16-20 thread pitch) and Savage Small Shank flat-faced prefits.",
      "Wire EDM’d bolt raceway for precision.",
    ],
  },
  {
    id: "bolt-assembly",
    label: "Bolt Assembly",
    items: [
      "One-piece, two-lug, 90-degree throw bolt.",
      "Fluted and nitride-coated.",
      "Sako/Tikka style extractor.",
      "Convex bolt face (matches concave chamber face) for easy feeding.",
      "Silicon chrome firing pin spring and replaceable bolt handles.",
    ],
  },
  {
    id: "additional-hardware",
    label: "Additional Hardware",
    items: [
      "Notched feed ramp for long loading.",
      "Side bolt stop.",
      "Hard anodized 20 MOA rail (includes four 8-40 Torx screws).",
      "Pinned recoil lug included.",
    ],
  },
] as const;

export const ibiDeuce = {
  title: "| Deuce 2.0",
  intro:
    "The DEUCE 2.0 is the next evolution of the Ultimatum Deuce full-size 22LR action. Engineered for shooters who demand a robust, reliable, and smooth-cycling rimfire platform, the DEUCE 2.0 retains the versatility of the original Remington 700 footprint while eliminating complicated components for a simpler, more functional design.",
  features: [
    "Remington 700 Compatibility: Drops into most 700 chassis and stock systems.",
    "Trigger Versatility: Compatible with most 700 triggers using a trigger hanger.",
    "Precision Specs: Includes a standard 20 MOA one-piece scope rail and durable Nitride finish.",
    "Feeding Reliability: Controlled feed design allows snapping over rounds directly in the chamber without damaging extractors.",
    "Fast Action: Three-lug design with a 60-degree bolt throw for rapid cycling.",
    "Custom Fit: Supports AICS pattern rimfire magazines.",
  ] as const,
  photos: [
    { src: `${I}/deuce-left-ss.jpg`, caption: "Stainless Steel" },
    { src: `${I}/deuce-left-nitride.jpg`, caption: "Nitride" },
    { src: `${I}/deuce-right-ss.jpg`, caption: "Right · Stainless Steel" },
    { src: `${I}/deuce-right-nitride.jpg`, caption: "Right · Nitride" },
  ] satisfies HousePhoto[],
};

export type IbiProductCard = {
  name: string;
  category: string;
  image: string;
  imageAlt: string;
};

export const ibiActionCards: IbiProductCard[] = [
  {
    name: "IBI HMB Hunter",
    category: "Actions",
    image: `${I}/ultimatum-hmb-ss.jpg`,
    imageAlt: "IBI HMB Hunter",
  },
  {
    name: "IBI HMB Tactical",
    category: "Actions",
    image: `${I}/ultimatum-hmb-tactical.jpg`,
    imageAlt: "IBI HMB Tactical",
  },
  {
    name: "IBI Rimfire Deuce 2.0",
    category: "Actions",
    image: `${I}/deuce-left-ss.jpg`,
    imageAlt: "IBI Rimfire Deuce 2.0",
  },
];

export const ibiBarrelCards: IbiProductCard[] = [
  {
    name: "Rimfire Drop In",
    category: "Barrels",
    image: `${I}/rimfire-drop-in.jpg`,
    imageAlt: "IBI Rimfire Drop In",
  },
  {
    name: "Rimfire Prefit",
    category: "Barrels",
    image: `${I}/rimfire-prefit.jpg`,
    imageAlt: "IBI Rimfire Prefit",
  },
  {
    name: "Centrefire Drop In",
    category: "Barrels",
    image: `${I}/ibi-carbon-fiber-custom-nation.jpg`,
    imageAlt: "IBI Centrefire Drop In",
  },
  {
    name: "Centrefire Prefit",
    category: "Barrels",
    image: `${I}/ibi-rimfire-prefit-custom-nation.jpg`,
    imageAlt: "IBI Centrefire Prefit",
  },
];

export const ibiCtaButtons = [
  { label: "Barreled Actions", href: "/go-custom/barreled-actions" },
  { label: "Build Your Rifle", href: "/customise" },
  { label: "Current Specials", href: "/specials" },
] as const;

/** Quote model choices — names only, no prices. */
export const ibiQuoteModels = [
  ...ibiActionCards.map((card) => card.name),
  ...ibiBarrelCards.map((card) => card.name),
] as const;
