/**
 * VOERE brand page — Figma "VOERE • Desktop — DRAFT (MDT template)" (310:1661), Jonathan 11 Oct 2026.
 * Copy is verbatim from Jonathan. Photos: Drive folder "VOERE" (11 Oct 2026), stored under /images/voere.
 */
import type { HouseImg } from "@/components/house-blocks";

const V = "/images/voere";

export const voereHero = "/images/brands/heroes/Voere Rifles.jpeg";
export const voereLogo = "/images/brands/voere.png";

/** Hero title, on the photo. */
export const voereHeroLine = "VOERE";

export const voereHeroBlock = {
  country: "AUSTRIA",
  title: voereHeroLine,
  tagline: "Tradition, technology, future – VOERE",
  cta: { label: "Build with VOERE", href: "/customise" },
  image: { src: voereHero, alt: "VOERE rifle on the bench" } satisfies HouseImg,
};

export const voereOverview = {
  logo: { src: voereLogo, alt: "VOERE Hunting and Tactical Rifles", width: 500, height: 200 },
  heading: "A legend returns to South Africa with their legendary hunting rifles and a line up of superb precision rifles set to dominate.",
  paragraphs: [
    "For many years, the VOERE brand has been one of the most innovative and modern companies in the fields of weapons and precision technology. VOERE offers the perfect hunting experience for every hunter! The extensive assortment ranges from hunting and sporting rifles to small-bore calibre rifles and weapon accessories such as suppressors, scope mounts, etc.",
    "VOERE's core experience is reflected in the sophisticated technology and reliability of the rifles, which have delighted hunters and shooters all over the world for decades.",
  ],
};

export const voereCornerstonesHeading = "Our cornerstones – together strong in the VOERE Group:";

export const voereCornerstones = [
  {
    title: "Production technology",
    body: "The group has a state-of-the-art, broadly diversified machine park – including high-speed machining (HSC) with up to 10 axes, automated production lines and robot-assisted processes.",
  },
  {
    title: "Skilled workers",
    body: "Our employees are the backbone of our success. Many of our current managers began their careers as apprentices in one of our companies – for example, as machine fitters or toolmaking technicians. This long-standing experience, combined with ongoing professional development, ensures our consistently high quality standards.",
  },
  {
    title: "Flexibility & Efficiency",
    body: "Whether custom-made, prototype, small, medium or large series – the companies of the VOERE Group are ideally equipped to meet a wide range of requirements. Through targeted automation and intelligent production processes, we achieve competitive series prices – even with the highest quality standards.",
  },
] as const;

/** A spec line; "WEIGHT: approx. 5.0 kg" shows the part before the colon in bold. */
export type VoereSpecLine = { text: string; sub?: readonly string[] };
export type VoereSpecColumn = { label: string; subheading?: string; lines: readonly VoereSpecLine[] };
export type VoereSlide = HouseImg & { caption: string; colour?: string };

export type VoereModel = {
  id: string;
  name: string;
  title: string;
  body: string;
  slides: readonly VoereSlide[];
  /** true: the slides are colour options and get swatch buttons. */
  colours?: boolean;
  specs?: readonly VoereSpecColumn[];
  tiles: readonly HouseImg[];
  /** Tile columns on desktop. */
  cols: number;
};

const tile = (src: string, alt: string): HouseImg => ({ src: `${V}/${src}`, alt });
const slide = (src: string, caption: string, colour?: string): VoereSlide => ({ src: `${V}/${src}`, alt: caption, caption, colour, fit: "contain" });

export const voereModels: readonly VoereModel[] = [
  {
    id: "alpha-3",
    name: "VOERE ALPHA 3",
    title: "Our new rifle for dynamic precision-disciplines",
    body: "The VOERE ALPHA 3 is the top dog for dynamic precision disciplines such as PRS and long-range disciplines up to 600 metres. The modular rifle with magazine system is compatible with AICS magazines and has AR15 interfaces. Barrel and calibre are interchangeable. The ALPHA 3 is available in the calibres 223 Rem.; 6.5 Creedmoor; 308 Win. and 300 Win. Mag as a standard and other calibers will increase leads time 3-4 weeks.",
    slides: [slide("alpha-3/voere-alpha-3-stainless-steel-barrel.png", "VOERE ALPHA 3 — stainless steel barrel")],
    specs: [
      {
        label: "SPECIFICATIONS",
        lines: [
          { text: "WEIGHT: approx. 5.0 kg" },
          { text: "LENGTH: depending on calibre" },
          { text: "TOTAL LENGTH: approx. 104 cm - 119 cm" },
          {
            text: "CALIBRE:",
            sub: [
              "223 Rem.: Steel barrel: 52 cm; Ø 27 mm; M19x1 | Stainless steel barrel: 66 cm; Ø 23 mm; M19x1",
              "6,5 Creedmoor: Steel barrel: 61 cm; Ø 21 mm; M18x1 | Stainless steel barrel: 66 cm; Ø 23 mm; M19x1",
              "308 Win: Steel barrel: 52 cm; Ø 27 mm; M19x1 | Stainless steel barrel: 66 cm; Ø 23 mm; M19x1",
            ],
          },
          { text: "SCOPE OF DELIVERY: VOERE ALPHA 3, Picatinny-rail for bipod, rifle case" },
        ],
      },
      {
        label: "",
        lines: [
          { text: "ACTION: bolt action rifle with stock, barrel and calibre change" },
          { text: "BOLT: robust 3-lug bolt" },
          { text: "STOCK: Tactical match stock (AR15 standard) - AKILA incl. folding stock" },
          { text: "BARREL: Match steel barrel | Option: Match stainless steel barrel, fluted" },
          { text: "MUZZLE THREAD: M18x1; M19x1 / Length: 23 mm" },
          { text: "TRIGGER: Match pressure point trigger (MD) | Option: Direct trigger (MF), back sear (RST)" },
          { text: "SAFETY: 3-position firing pin safety | Option: manual cocking device with chamber lock" },
          { text: "MAGAZINE: 5-round polymer magazine (AICS)" },
          { text: "SCOPE MOUNT: One-piece aluminium Picatinny base integrated in the system (0 MOA)" },
        ],
      },
    ],
    tiles: [
      tile("alpha-3/voere-alpha-3-va3.jpg", "VOERE ALPHA 3 bolt"),
      tile("alpha-3/voere-alpha-3-va3-2.jpg", "VOERE ALPHA 3 action and trigger"),
      tile("alpha-3/voere-alpha-3-va3-3.jpg", "VOERE ALPHA 3 grip and magazine"),
      tile("alpha-3/voere-alpha-3-va3-4.jpg", "VOERE ALPHA 3 handguard"),
    ],
    cols: 4,
  },
  {
    id: "m2",
    name: "VOERE M2",
    title: "THE MARKSMAN RIFLE FOR HIGHTEST DEMANDS",
    body: "The VOERE M2 is characterised by extreme stability when shooting, an outstanding precision, as well as a high level of flexibility due to its modular design for all conceivable deployment scenarios. This modular design (switch barrel system) also allows the user to reduce maintenance and servicing times to an absolute minimum in order to achieve maximum possible operating times.",
    slides: [
      slide("m2/voere-m2-fde-full-rifle.png", "VOERE M2 FDE"),
      slide("m2/voere-m2-tactical-rifle.jpg", "VOERE M2 Tactical"),
      { ...slide("m2/voere-m2-special-od-green-edition.jpg", "VOERE M2 Special OD Green Edition"), fit: undefined },
    ],
    tiles: [
      tile("m2/voere-m2-fde-buttstock.jpg", "VOERE M2 FDE buttstock"),
      tile("m2/voere-m2-trigger-guard.jpg", "VOERE M2 trigger guard"),
      tile("m2/voere-m2-tactical-adjustable-stock.jpg", "VOERE M2 Tactical adjustable stock"),
      tile("m2/voere-m2-tactical-hand-rail.jpg", "VOERE M2 Tactical hand rail"),
      tile("m2/voere-m2-tactical-stock.jpg", "VOERE M2 Tactical stock"),
    ],
    cols: 5,
  },
  {
    id: "x3",
    name: "VOERE X3",
    title: "THE IDEAL RIFLE FOR LONGRANGE APPLICATIONS",
    body: "The VOERE X3 is characterised by extreme stability when shooting, a very high precision, as well as a high level of flexibility due to its modular design for all conceivable deployment scenarios. This modular design (switch barrel system) also allows the user to reduce maintenance and servicing times to an absolute minimum in order to achieve maximum possible operating times. Large and stable enough to accommodate calibres up to 408 CT, it is precisely this stability of our design that creates the basis for low-vibration and thus precise shooting.",
    slides: [
      slide("x3/voere-x3-black.png", "VOERE X3 Black", "Black"),
      slide("x3/voere-x3-camo.png", "VOERE X3 Camo", "Camo"),
      slide("x3/voere-x3-fde.png", "VOERE X3 FDE", "FDE"),
    ],
    colours: true,
    tiles: [
      tile("x3/voere-x3-adjustable-buttstock.jpg", "VOERE X3 adjustable buttstock"),
      tile("x3/voere-x3-bds-edition.jpg", "VOERE X3 BDS Edition"),
      tile("x3/voere-x3-bds-forend.jpg", "VOERE X3 BDS forend"),
      tile("x3/voere-x3-bds-grip.jpg", "VOERE X3 BDS grip"),
    ],
    cols: 4,
  },
  {
    id: "x5",
    name: "VOERE X5",
    title: "THE AUSTRIAN HIGH-TECH BIG FIFTY",
    body: "The VOERE X5 has an interchangeable barrel system. Barrels and calibers are interchangeable. The rifle is equipped with a ball-bearing steel bolt, which is typically found on artillery guns. The system is flexibly designed for right- and left-handed users and can be modularly adjusted to eject the cartridges on the right or left side. The bolt handle can easily be mounted on the left or right side to enable a true left/right system.",
    slides: [
      slide("x5/voere-x5-black.jpg", "VOERE X5 Black", "Black"),
      slide("x5/voere-x5-50-bmg.png", "VOERE X5 .50 BMG", ".50 BMG"),
      slide("x5/voere-x5-camo.jpg", "VOERE X5 Camo", "Camo"),
    ],
    colours: true,
    tiles: [
      tile("x5/voere-x5-picatinny-rails.jpg", "VOERE X5 Picatinny rails"),
      tile("x5/voere-x5-trigger-guard-mag-release.jpg", "VOERE X5 trigger guard and mag release"),
      tile("x5/voere-x5-mlok-rail.jpg", "VOERE X5 M-Lok rail"),
      tile("x5/voere-x5-straight-grip.jpg", "VOERE X5 straight grip"),
      tile("x5/voere-x5-trigger.jpg", "VOERE X5 trigger"),
    ],
    cols: 5,
  },
  {
    id: "victor-3-rimfire",
    name: "VOERE VICTOR 3 RIMFIRE",
    title: "Championship winning rimfire rifle",
    body: "The VOERE VICTOR 3 is an universal bolt action rifle for dynamic precision disciplines in standard calibres for sport shooters, such as PRS, as well as for hunting applications. The high-quality VOERE V3 action is compatible with Remington® 700 accessories and AICS magazines (Remington® 700 footprint).",
    slides: [
      slide("victor-3/voere-victor-3-5738881776.jpg", "VOERE VICTOR 3 Rimfire"),
      slide("victor-3/voere-victor-3.jpg", "VOERE VICTOR 3 Rimfire — left"),
    ],
    specs: [
      {
        label: "SPECIFICATIONS",
        subheading: "VOERE VICTOR 3 Rimfire - Sport-Match",
        lines: [
          { text: "WEIGHT: approx. 4.0 kg" },
          { text: "BARREL LENGHT: 45 cm" },
          { text: "OVERALL LENGTH: approx. 97 cm" },
          { text: "SCOPE OF DELIVERY: VOERE VICTOR 3, 2x 5-rounds polymer magazine, rifle case" },
        ],
      },
      {
        label: "PRODUCT OVERVIEW",
        lines: [
          { text: "ACTION: Bolt action rifle with interchangeable stock, barrel and calibre" },
          { text: "BOLT: robust 3-lug bolt" },
          { text: "STOCK: VOERE Tactical Chassis Remington 700 SA, folding stock, AR15 connection" },
          { text: "BARREL: Match steel-barrel" },
          { text: 'MUZZLE THREAD: 1/2"-20 UNF / length: 12 mm' },
          { text: "TRIGGER: Two-stage Match trigger, adjustable" },
          { text: "MAGAZINE: 5-rounds polymer magazine" },
          { text: "SAFETY: Trigger-Safety | Option: Finger-Stop" },
          { text: "SCOPE MOUNT: One-part aluminium Picatinny-base integrated in the action (20 MOA)" },
        ],
      },
    ],
    tiles: [
      tile("victor-3/voere-victor-3-4294373374.jpg", "VOERE VICTOR 3 folding stock"),
      tile("victor-3/voere-victor-3-4378300807.jpg", "VOERE VICTOR 3 barrel and rail"),
      tile("victor-3/voere-victor-3-4378300812.jpg", "VOERE VICTOR 3 grip"),
      tile("victor-3/voere-victor-3-4378302565.jpg", "VOERE VICTOR 3 rear action"),
      tile("victor-3/voere-victor-3-4378303770.jpg", "VOERE VICTOR 3 action"),
      tile("victor-3/voere-victor-3-4378303775.jpg", "VOERE VICTOR 3 magazine well"),
    ],
    cols: 3,
  },
];

export const voereHuntingHeading = "VOERE Hunting rifles";
export const voereHuntingBody = [
  "Voere has a special place in South African hunting history and have proven their status of one of the most reliable hunting rifles in the world today. Our stores have rifles dating back to 1971, over 50 years ago, that are not just able to work but are shooting with the same reliable accuracy as one would expect from a brand-new rifle.",
  "Voere has not lost its roots, it remains a brand built on trust with its massive following and we are proud to be able to re-launch their legacy in South Africa. We will be launching the Voere Hunting line up in November 2026 with the aim to have a true legend in South Africa before the next hunting season in 2027.",
] as const;

export const voereHuntingPhotos: readonly HouseImg[] = [
  { src: `${V}/hunting/voere-2165.png`, alt: "VOERE 2165", fit: "contain" },
  { src: `${V}/hunting/voere-lbw-deluxe.png`, alt: "VOERE LBW Deluxe", fit: "contain" },
  { src: `${V}/hunting/voere-s16-carbon-barrel.png`, alt: "VOERE S16 Carbon Barrel", fit: "contain" },
  { src: `${V}/hunting/voere-tirolerin.png`, alt: "VOERE Tirolerin", fit: "contain" },
  { src: `${V}/hunting/voere-victor-3-hunter.png`, alt: "VOERE Victor 3 Hunter", fit: "contain" },
];

export const voereQuoteModels = [
  ...voereModels.map((model) => model.name),
  "VOERE 2165",
  "VOERE LBW Deluxe",
  "VOERE S16 Carbon Barrel",
  "VOERE Tirolerin",
  "VOERE Victor 3 Hunter",
] as const;
