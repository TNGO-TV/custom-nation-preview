export type HardyProduct = {
  id: string;
  name: string;
  image: string;
  imageAlt: string;
  width: number;
  height: number;
  dark?: boolean;
  summary: string;
  specs: string[];
};

export const hardyBarrelsIntro =
  "Built for precision and reliability, every Hardy match-grade barrel is crafted from premium 416R stainless steel and CNC drilled, reamed, and hand lapped to exacting tolerances. Available in carbon-wrapped, fluted, and standard profiles. Select calibre, twist, length and profile with the desk.";

export const hardySuppressorsIntro =
  "Purpose-built for performance, noise reduction and handling. Each suppressor is engineered with precision gas control, premium materials and proven decibel reduction.";

export const hardyStocksIntro =
  "Kroseg Precision is Hardy’s sister company. Lightweight carbon-fibre stocks for Tikka, Sako, Remington, Howa and Browning, with optional paint packages.";

export const hardyBarrels: HardyProduct[] = [
  {
    id: "carbon-wrapped-blank",
    name: "Stainless carbon wrapped blank",
    image: "/images/hardy-catalogue/barrel-carbon-wrapped.jpg",
    imageAlt: "Hardy stainless carbon-wrapped barrel blank",
    width: 1410,
    height: 140,
    summary:
      "Low-resin, high-strength pre-impregnated carbon cloth. Lightweight and rigid for hunting rifles, with no point-of-impact shift as the barrel heats.",
    specs: ["416R stainless core", "Carbon wrapped", "Hunting profile"],
  },
  {
    id: "stainless-fluted-blank",
    name: "Stainless fluted blank",
    image: "/images/hardy-catalogue/barrel-fluted.jpg",
    imageAlt: "Hardy stainless fluted barrel blank",
    width: 1250,
    height: 145,
    summary: "Expert fluting reduces weight and improves heat dissipation while keeping barrel strength.",
    specs: ["416R stainless", "Fluted", "Match-grade"],
  },
  {
    id: "stainless-blank",
    name: "Stainless blank",
    image: "/images/hardy-catalogue/barrel-stainless.jpg",
    imageAlt: "Hardy stainless barrel blank",
    width: 1400,
    height: 200,
    summary: "Premium 416R stainless, precision machined to match-level accuracy. Standard profile.",
    specs: ["416R stainless", "Standard profile"],
  },
  {
    id: "prefit-barrels",
    name: "Pre-fit barrels",
    image: "/images/hardy-catalogue/barrel-stainless.jpg",
    imageAlt: "Hardy pre-fit barrel",
    width: 1400,
    height: 200,
    summary:
      "Fitment typically 90–100% depending on make and model. Common calibres readily available. Tikka-style actions plus the barrel. Other makes on enquiry.",
    specs: ["Starting from", "Tikka-style actions", "Other makes on enquiry"],
  },
];

export const hardySuppressors: HardyProduct[] = [
  {
    id: "stealth",
    name: "Stealth",
    image: "/images/hardy-catalogue/suppressors-cluster.jpg",
    imageAlt: "Hardy Stealth suppressor",
    width: 660,
    height: 1300,
    dark: true,
    summary:
      "Designed for maximum sound reduction, restricted in size and weight so it is not cumbersome. Gas recirculation slows exit gas below the speed of sound. Hardy call it the most effective suppressor in NZ.",
    specs: [
      ".22–.243 / .25–.284 / .30 cal",
      "150mm muzzle forward",
      "150mm over barrel",
      "44.5mm outside diameter",
      "420 grams",
      "32–38 dB reduction",
    ],
  },
  {
    id: "covert",
    name: "Covert",
    image: "/images/hardy-catalogue/suppressors-cluster.jpg",
    imageAlt: "Hardy Covert suppressor",
    width: 660,
    height: 1300,
    dark: true,
    summary:
      "Stealth-level reduction in a shorter, lighter can. No interference with the stock on a short barrel. Hunting, range and competition.",
    specs: [
      ".22–.243 / .25–.284 / .30 cal",
      "150mm muzzle forward",
      "50mm over barrel",
      "44.5mm outside diameter",
      "365 grams",
      "28–32 dB reduction",
    ],
  },
  {
    id: "compact",
    name: "Compact",
    image: "/images/hardy-catalogue/suppressors-cluster.jpg",
    imageAlt: "Hardy Compact suppressor",
    width: 660,
    height: 1300,
    dark: true,
    summary: "The most user-friendly option. Extremely light, for bush hunters who do not want extra barrel length.",
    specs: [
      ".22–.243 / .25–.284 / .30 cal",
      "80mm muzzle forward",
      "120mm over barrel",
      "44.5mm outside diameter",
      "290 grams",
      "22–28 dB reduction",
    ],
  },
  {
    id: "magnum",
    name: "Magnum",
    image: "/images/hardy-catalogue/suppressors-cluster.jpg",
    imageAlt: "Hardy Magnum suppressor",
    width: 660,
    height: 1300,
    dark: true,
    summary: "Magnum calibres. Same decibel reduction as Compact, with less muzzle-forward than Stealth.",
    specs: [
      ".270–.284 / .30 cal",
      "80mm muzzle forward",
      "220mm over barrel",
      "44.5mm outside diameter",
      "400 grams",
      "22–28 dB reduction",
    ],
  },
  {
    id: "ultra-magnum",
    name: "Ultra Magnum",
    image: "/images/hardy-catalogue/suppressor-ultra-mag.jpg",
    imageAlt: "Hardy Ultra Magnum suppressor",
    width: 240,
    height: 580,
    dark: true,
    summary: "Same technology and performance as Stealth, for large or short-barrel magnum calibres.",
    specs: [".25–.28 / .30 / .338 cal", "150mm muzzle forward", "150mm over barrel", "50.8mm outside diameter"],
  },
  {
    id: "rimfire-over-barrel",
    name: "Rimfire over barrel",
    image: "/images/hardy-catalogue/suppressor-rimfire-over.jpg",
    imageAlt: "Hardy rimfire over-barrel suppressor",
    width: 240,
    height: 500,
    dark: true,
    summary: "Rimfire over-barrel suppressor for .17HMR, .22LR and similar.",
    specs: ["80mm muzzle forward", "80mm over barrel", "35mm outside diameter", "150 grams", ".17HMR–.22LR"],
  },
  {
    id: "rimfire-muzzle-forward",
    name: "Rimfire muzzle forward",
    image: "/images/hardy-catalogue/suppressor-rimfire-forward.jpg",
    imageAlt: "Hardy rimfire muzzle-forward suppressor",
    width: 280,
    height: 520,
    dark: true,
    summary: "Rimfire muzzle-forward suppressor for .17HMR, .22LR and similar.",
    specs: ["100mm muzzle forward", "No over-barrel", "32mm outside diameter", "100 grams", ".17HMR–.22LR"],
  },
];

export const hardyVector: HardyProduct = {
  id: "vector",
  name: "Vector & Ultra Magnum Vector",
  image: "/images/hardy-catalogue/vector-brake.jpg",
  imageAlt: "Hardy Vector suppressor-mounted brake",
  width: 480,
  height: 360,
  summary:
    "Suppressor-mounted performance upgrade: greater control, flatter recoil, harmonic tuner.",
  specs: ["50% recoil reduction", "70% muzzle jump reduction", "Harmonic tuner", "100–130 grams"],
};

export const hardyCovers: HardyProduct = {
  id: "covers",
  name: "Suppressor covers",
  image: "/images/hardy-catalogue/suppressor-covers.jpg",
  imageAlt: "Hardy suppressor covers in black and green",
  width: 600,
  height: 420,
  summary: "Cover sleeves for Hardy suppressors.",
  specs: [],
};

export const hardyStocks: HardyProduct[] = [
  {
    id: "tikka-competition",
    name: "Tikka Competition",
    image: "/images/hardy-catalogue/stock-tikka-competition.jpg",
    imageAlt: "Kroseg Tikka Competition carbon stock",
    width: 1040,
    height: 320,
    summary: "Carbon competition stock. Inlets T3 and T3X. 750–850 grams depending on inlet.",
    specs: ["T3 & T3X", "750–850 grams"],
  },
  {
    id: "tikka-hunter",
    name: "Tikka Hunter",
    image: "/images/hardy-catalogue/stock-tikka-hunter.jpg",
    imageAlt: "Kroseg Tikka Hunter carbon stock",
    width: 1300,
    height: 340,
    summary: "Carbon hunter stock. Inlets T3 and T3X.",
    specs: ["T3 & T3X", "750–850 grams"],
  },
  {
    id: "tikka-tactical",
    name: "Tikka Tactical",
    image: "/images/hardy-catalogue/stock-tikka-tactical.jpg",
    imageAlt: "Kroseg Tikka Tactical carbon stock",
    width: 1260,
    height: 340,
    summary: "Carbon tactical stock. Inlets T3 and T3X.",
    specs: ["T3 & T3X", "750–850 grams"],
  },
  {
    id: "sako-competition",
    name: "Sako Competition",
    image: "/images/hardy-catalogue/stock-sako-competition.jpg",
    imageAlt: "Kroseg Sako Competition carbon stock",
    width: 1240,
    height: 400,
    summary: "Carbon competition stock. 700–800 grams. Tikka T3 also inlets this stock.",
    specs: ["75 III–IV, 85 XS–L, 90 S, A7 S/M", "700–800 grams"],
  },
  {
    id: "sako-hunter",
    name: "Sako Hunter",
    image: "/images/hardy-catalogue/stock-sako-hunter.jpg",
    imageAlt: "Kroseg Sako Hunter carbon stock",
    width: 1200,
    height: 420,
    summary: "Carbon hunter stock. 600–700 grams.",
    specs: ["75 III–IV, 85 XS–L, 90 S, A7 S/M", "600–700 grams"],
  },
  {
    id: "remington-competition",
    name: "Remington Competition",
    image: "/images/hardy-catalogue/stock-remington-competition.jpg",
    imageAlt: "Kroseg Remington Competition carbon stock",
    width: 1140,
    height: 340,
    summary: "Carbon competition stock. Rem 700 long and short. 750–850 grams.",
    specs: ["Rem 700 long & short", "750–850 grams"],
  },
  {
    id: "remington-hunter",
    name: "Remington Hunter",
    image: "/images/hardy-catalogue/stock-remington-hunter.jpg",
    imageAlt: "Kroseg Remington Hunter carbon stock",
    width: 1340,
    height: 360,
    summary: "Carbon hunter stock. Rem 700 long and short. 700–800 grams.",
    specs: ["Rem 700 long & short", "700–800 grams"],
  },
  {
    id: "remington-tactical",
    name: "Remington Tactical",
    image: "/images/hardy-catalogue/stock-remington-tactical.jpg",
    imageAlt: "Kroseg Remington Tactical carbon stock",
    width: 1300,
    height: 360,
    summary: "Carbon tactical stock. Rem 700 long and short. 750–850 grams.",
    specs: ["Rem 700 long & short", "750–850 grams"],
  },
  {
    id: "howa-hunter",
    name: "Howa Hunter",
    image: "/images/hardy-catalogue/stock-howa-hunter.jpg",
    imageAlt: "Kroseg Howa Hunter carbon stock",
    width: 1240,
    height: 360,
    summary: "Carbon hunter stock. Howa Mini and Howa 1500 short. 550–650 grams.",
    specs: ["Howa Mini & 1500 short", "550–650 grams"],
  },
  {
    id: "browning-xbolt",
    name: "Browning X-Bolt",
    image: "/images/hardy-catalogue/stock-browning-xbolt.jpg",
    imageAlt: "Kroseg Browning X-Bolt carbon stock",
    width: 1320,
    height: 380,
    summary: "Carbon stock for Browning X-Bolt long or short. 650–750 grams.",
    specs: ["Long or short", "650–750 grams"],
  },
];

export const hardyPaint = {
  names: ["Carbon", "Hybrid", "Forest", "Tundra", "Dusky", "Desert"],
  image: "/images/hardy-catalogue/stock-paint-butts.jpg",
};

export const hardyFittings = [
  "Spartan bipod adapter",
  "Bipod Picatinny rail",
  "Arca rail",
];
