import type { BrandFilm } from "./catalogue";

/** Copy is the supplied Hardy page text. Do not paraphrase it. */
export const hardyHero = {
  eyebrow: "HARDY RIFLES",
  headline: "Hardy Rifle",
  body: "In a quiet corner of New Zealand, Hardy Rifle Engineering was born from a belief that rifles should be made with as much intention as they’re carried. Built in-house, Hardy rifles are a blend of modern innovation and traditional craftsmanship, trusted by those who know the difference.",
};

/** Figma 311:306 overview heading (kept in data; the component never hard-codes it). */
export const hardyOverviewHeading = { eyebrow: "HARDY RIFLES", heading: "PRECISION CRAFTED HUNTING RIFLES" } as const;

export const hardySlogan =
  "Lead from the front, relentless innovation with a commitment to service & quality.";

export const hardyDifference = [
  {
    id: "process",
    label: "The Process",
    body: "Every Hardy rifle starts with a conversation. Tell us about the game you want to hunt, the distance you want to shoot and the terrain you will be navigating. Once we understand your vision, we specify the optimal Hardy platform to suit your needs, then begin turning that vision into a precision-built reality.",
  },
  {
    id: "machining",
    label: "Machining",
    body: "Nearly every component of a Hardy rifle is designed and manufactured in house, from the complexities of the receiver to the basics of the flush cup. Drawing on years of engineering and manufacturing expertise, we select and machine your components with unmatched precision in our New Zealand based factory.",
  },
  {
    id: "assembly",
    label: "Assembly",
    body: "Our skilled machinists and gunsmiths meticulously assemble your rifle. From hand fitting components to chambering the barrel and applying expert finishing touches, every detail is crafted with care and purpose.",
  },
  {
    id: "quality",
    label: "Quality Control and Testing",
    body: "From in process gauging and coordinate measuring machines to test firing and final inspection, your rifle is rigorously scrutinised at every stage. We do not just check for quality, we prove it.",
  },
] as const;

export type HardyFrame = { src?: string; missing?: string; width?: number; height?: number };

const ROOT = "/images/brands/hardy";

/** Intrinsic pixels of the files already in the repo. Not a new derivative. */
const HARDY_IMAGE_SIZE: Record<string, readonly [number, number]> = {
  "/images/brands/hardy/page/Hardy Rifle Hero Image.jpeg": [2400, 1350],
  "/images/brands/heroes/Hardy Rifle.jpeg": [2400, 1350],
  "/images/brands/hardy/page/Hardy Rifle Hybrid Banner.png": [2400, 750],
  "/images/brands/hardy/page/hardy-camo-finishes.jpg": [1429, 750],
  "/images/brands/hardy/logos/The Hybrid.jpeg": [800, 200],
  "/images/brands/hardy/logos/Project X.jpeg": [800, 200],
  "/images/brands/hardy/logos/Project X Hunter.jpeg": [800, 200],
  "/images/brands/hardy/logos/Project X Carbon Hunter.jpeg": [800, 200],
  "/images/brands/hardy/hybrid/2Q7A9538.jpg": [6720, 4134],
  "/images/brands/hardy/hybrid/2Q7A9587.jpg": [6720, 4480],
  "/images/brands/hardy/hybrid/Hardy_CASO_SamY_2024-129.jpg": [1200, 800],
  "/images/brands/hardy/hybrid/Hardy_CASO_SamY_2024-18.jpg": [1200, 800],
  "/images/brands/hardy/hybrid/hardy-rifle-hybrid-the-custom-nation-Forest-1.jpg": [5500, 3667],
  "/images/brands/hardy/project-x/20241014-DSC_5789.jpg": [6048, 4024],
  "/images/brands/hardy/project-x/8b10a8_3247a199782947d5a269444099ec00c7~mv2.avif": [2146, 752],
  "/images/brands/hardy/project-x/DSC_3022.jpg": [8256, 5504],
  "/images/brands/hardy/project-x/PROJECT-X-300-PRC-TAKE-6-CUSTOM-NATION.jpg": [5500, 3659],
  "/images/brands/hardy/project-x/project-x-take-6-custom-nation-tactical-nation.jpg": [3000, 1595],
  "/images/brands/hardy/project-x-hunter/CamHenderson_GohuntNZ_2025-294.jpg": [8192, 5464],
  "/images/brands/hardy/project-x-hunter/CamHenderson_GohuntNZ_2025-342.jpg": [8192, 5464],
  "/images/brands/hardy/project-x-hunter/CamHenderson_GohuntNZ_2025-348.jpg": [8192, 5464],
  "/images/brands/hardy/project-x-hunter/CamHenderson_GohuntNZ_2025-389.jpg": [8192, 5464],
  "/images/brands/hardy/project-x-hunter/hadry-rilfe-project-hunter-custom-nation.jpg": [8192, 5464],
  "/images/brands/hardy/project-x-hunter/hardy-rifle-project-x-hunter-custom-nation.jpg": [8192, 5464],
  "/images/brands/hardy/project-x-carbon-hunter/project-x-carbon-hunter-take-6-custom-nation-tactical-nation-2026-1.jpg": [6720, 4480],
  "/images/brands/hardy/project-x-carbon-hunter/project-x-carbon-hunter-take-6-custom-nation-tactical-nation-2026-2.jpg": [6720, 4480],
  "/images/brands/hardy/project-x-carbon-hunter/project-x-carbon-hunter-take-6-custom-nation-tactical-nation-2026.jpg": [6720, 4480],
};

export function hardyImageSize(src: string) {
  const size = HARDY_IMAGE_SIZE[src];
  return size ? { width: size[0], height: size[1] } : {};
}

function shot(folder: string, file: string): HardyFrame {
  const src = `${ROOT}/${folder}/${file}`;
  return { src, ...hardyImageSize(src) };
}

export const hardyHeroImage = "/images/brands/heroes/Hardy Rifle.jpeg";
export const hardyHybridBanner = `${ROOT}/page/Hardy Rifle Hybrid Banner.png`;
/** Hardy camo sheet (Jonathan, 12 Oct 2026): the five finishes offered in the quote. */
export const hardyCamoFinishes = `${ROOT}/page/hardy-camo-finishes.jpg`;
export const hardyDifferencePhoto = `${ROOT}/hybrid/hardy-rifle-hybrid-the-custom-nation-Forest-1.jpg`;

export type HardyFact = { label: string; value: string };
export type HardyFeature = { title: string; body: string };

export type HardyModel = {
  id: string;
  logo: string;
  headline: string;
  intro: string[];
  specs: HardyFact[];
  features: HardyFeature[];
  photos: HardyFrame[];
  /** Short highlight chips under the headline (Figma Hybrid band). */
  chips?: string[];
  /** Optional film button under the copy. */
  film?: { label: string; url: string };
};

/** Hardy clips from The Custom Nation channel. Titles are the film names, without hashtags. */
export const hardyFilms: BrandFilm[] = [
  {
    title: "Hardy Rifle launching in South Africa with the Custom Nation!",
    description: "",
    url: "https://www.youtube.com/shorts/eP-p1OvEj1o",
  },
  {
    title: "Hardy Rifle Project X Hunter",
    description: "",
    url: "https://www.youtube.com/shorts/2KQNkY_yhZU",
  },
  {
    title: "Hardy Rifle Project X Carbon Hunter",
    description: "",
    url: "https://www.youtube.com/shorts/-UOdvwzb0AM",
  },
  {
    title: "Hardy Rifle Project X",
    description: "",
    url: "https://www.youtube.com/shorts/I2xbvEks5Us",
  },
  {
    title: "Hardy Rifle HYBRID",
    description: "",
    url: "https://www.youtube.com/shorts/3k8OCcZZyGI",
  },
  {
    title: "WHY Hardy Rifle",
    description: "",
    url: "https://www.youtube.com/shorts/JatbLcw97Ac",
  },
];

export const hardyModels: HardyModel[] = [
  {
    id: "hybrid",
    logo: `${ROOT}/logos/The Hybrid.jpeg`,
    headline: "The ultimate switch barrel rifle",
    chips: ["Next level adjustability", "Multi-caliber capability", "Carbon fiber stock"],
    film: { label: "Watch the Hybrid film", url: "https://www.youtube.com/shorts/3k8OCcZZyGI" },
    intro: [
      "The pinnacle of modern firearm innovation combines cutting-edge engineering with uncompromising field performance. Its advanced buttress thread primary extraction feature ensures flawless cycling, while carbon-fibre construction provides the lightweight strength needed for long-range accuracy.",
      "Built for versatility, it allows effortless barrel and calibre changes, enabling shooters to adapt to any environment or mission. Precision, adaptability, and performance without compromise.",
    ],
    specs: [
      {
        label: "Weight",
        value:
          "24\" carbon wrapped barrel 6.7lbs. 24\" stainless steel barrel 9.6lbs. Includes bolt and magazine, excludes optic and bipod.",
      },
      { label: "Trigger", value: "TriggerTech Special, user adjustable from 1-3.5lbs." },
      { label: "Caliber range", value: "a large range from .223 Rem to .338 Lapua." },
    ],
    features: [
      {
        title: "CARBON FIBER STOCK",
        body: "New Zealand is at the forefront of carbon fiber innovation. The HYBRID utilizes this proven technology to bring you a stock that epitomizes our vision of bringing you the apex of revolutionary equipment. Made from moulded carbon fiber so there is no compromise in strength and integrity. We also assure an ergonomic, lightweight and rigid stock that performs flawlessly on recoil no matter the caliber, no matter the application.",
      },
      {
        title: "NEXT LEVEL ADJUSTABILITY",
        body: "The all new Hybrid Cheek Riser is perfect for the discerning marksman who needs that little something extra in their shooting life. It allows you to set up the rifle to suit your shooting, not changing your shooting to suit the rifle.",
      },
      {
        title: "LIGHTWEIGHT OPTIMIZED DESIGN",
        body: "The HYBRID blends cutting-edge materials like 4140 steel, H13 tool metal, 7075-T6 aluminum, chrome silicon, and carbon fiber. Each selected for purpose-built strength and weight. The result? A rifle that’s lighter, stronger, and performance-optimized at every level.",
      },
    ],
    photos: [
      shot("hybrid", "2Q7A9538.jpg"),
      shot("hybrid", "2Q7A9587.jpg"),
      shot("hybrid", "hardy-rifle-hybrid-the-custom-nation-Forest-1.jpg"),
      shot("hybrid", "Hardy_CASO_SamY_2024-129.jpg"),
      shot("hybrid", "Hardy_CASO_SamY_2024-18.jpg"),
    ],
  },
  {
    id: "project-x",
    logo: `${ROOT}/logos/Project X.jpeg`,
    headline: "Introducing Project X",
    intro: [
      "Purpose-built for shooters demanding uncompromising performance, the Project X shares advanced engineering with the Hybrid, featuring carbon-fibre construction for lightweight strength and long precision. It ensures flawless cycling with its buttress thread advanced primary extraction feature. For those seeking precision without barrel changes, this is the ultimate single-calibre solution.",
    ],
    specs: [
      {
        label: "Weight",
        value:
          "dependent on your specific build, from full carbon fibre to full chassis competition rifle, between 6-25lb.",
      },
      { label: "Trigger", value: "TriggerTech special, user adjustable from 1-3.5lbs." },
      { label: "Caliber range", value: "from .223 Rem to .338 Lapua and everything in-between." },
    ],
    features: [
      {
        title: "WHY DID WE CREATE PROJECT X?",
        body: "Simple. There's nothing else out there that contains all the features that we wanted from a rifle of this kind. We wanted to use our cutting-edge Hybrid technology but incorporate it into a simplified version without the interchangeable barrel feature. Here at Hardy Rifle, we pride ourselves on our courage to continually push the boundaries and to challenge and disrupt the market. We see failure only as an opportunity to learn, grow and better exceed your expectations. We are guided and stay true to our core values.",
      },
    ],
    photos: [
      shot("project-x", "20241014-DSC_5789.jpg"),
      shot("project-x", "8b10a8_3247a199782947d5a269444099ec00c7~mv2.avif"),
      shot("project-x", "DSC_3022.jpg"),
      shot("project-x", "PROJECT-X-300-PRC-TAKE-6-CUSTOM-NATION.jpg"),
      shot("project-x", "project-x-take-6-custom-nation-tactical-nation.jpg"),
    ],
  },
  {
    id: "project-x-hunter",
    logo: `${ROOT}/logos/Project X Hunter.jpeg`,
    headline: "Introducing Project X Hunter",
    intro: [
      "Purpose-built for hunters who value accuracy, dependability, and weight, it is the lightest rifle we produce, perfect for long days in the field and challenging terrain. The Project X Hunter combines proven engineering with streamlined, weight-conscious build for unmatched handling and performance in a conventional hunting platform.",
    ],
    specs: [
      { label: "Weight", value: "dependent on your specific build, from 5.5 lbs." },
      { label: "Trigger", value: "TriggerTech Primary, user adjustable from 1.5-4lbs." },
      { label: "Caliber range", value: "from .223 Rem to .300 PRC and everything in-between." },
    ],
    features: [
      {
        title: "WEIGHT-CONSCIOUS ENGINEERING",
        body: "Project X Hunter is engineered with purpose-selected materials like 4140 alloy steel, 7075-T6 aluminum, carbon fiber, and chrome silicon, delivering a rifle that’s lighter, stronger, and precision-optimized where it matters most.",
      },
      {
        title: "HUNTER CARBON STOCK DESIGN",
        body: "Lightweight yet feature-rich, the Project X Hunter features a conventional hunting stock with an adjustable cheek-riser for the optimum eye to optic alignment. Made from molded carbon fiber, it ensures strength and integrity, providing an ergonomic, rigid stock that performs flawlessly regardless of caliber or application.",
      },
      {
        title: "FLUTED STEEL BARREL",
        body: "The Hardy match grade barrel — contoured and fluted specifically for optimised weight while maintaining accuracy.",
      },
    ],
    photos: [
      shot("project-x-hunter", "CamHenderson_GohuntNZ_2025-294.jpg"),
      shot("project-x-hunter", "CamHenderson_GohuntNZ_2025-342.jpg"),
      shot("project-x-hunter", "CamHenderson_GohuntNZ_2025-348.jpg"),
      shot("project-x-hunter", "CamHenderson_GohuntNZ_2025-389.jpg"),
      shot("project-x-hunter", "hadry-rilfe-project-hunter-custom-nation.jpg"),
      shot("project-x-hunter", "hardy-rifle-project-x-hunter-custom-nation.jpg"),
    ],
  },
  {
    id: "project-x-carbon-hunter",
    logo: `${ROOT}/logos/Project X Carbon Hunter.jpeg`,
    headline: "Introducing Project X Carbon Hunter",
    intro: [
      "Born from the same spirit of innovation and precision that defined our previous rifles. This rifle refines these strengths into a rifle purpose-built for traditional hunting applications delivering a firearm that is both rooted in our legacy and suited to real hunting environments.",
    ],
    specs: [
      { label: "Weight", value: "dependent on your specific build, from 5.5 lbs." },
      { label: "Trigger", value: "TriggerTech Primary, user adjustable from 1.5-4lbs." },
      { label: "Caliber range", value: "from .223 Rem to .300 PRC and everything in-between." },
    ],
    features: [
      {
        title: "CARBON WRAPPED BARREL",
        body: "The Hardy match-grade barrel features a carbon-wrapped design, specifically crafted to reduce weight while ensuring high levels of accuracy.",
      },
      {
        title: "CARBON STOCK DESIGN",
        body: "Lightweight yet feature-rich, the Project X Carbon Hunter features a conventional hunting stock with an adjustable cheek riser for the optimum eye to optic alignment. Made from molded carbon fiber, it ensures strength and integrity, providing an ergonomic, rigid stock that performs flawlessly regardless of caliber or application.",
      },
    ],
    photos: [
      shot("project-x-carbon-hunter", "project-x-carbon-hunter-take-6-custom-nation-tactical-nation-2026-1.jpg"),
      shot("project-x-carbon-hunter", "project-x-carbon-hunter-take-6-custom-nation-tactical-nation-2026-2.jpg"),
      shot("project-x-carbon-hunter", "project-x-carbon-hunter-take-6-custom-nation-tactical-nation-2026.jpg"),
    ],
  },
];

export const hardyQuoteModels = ["Hybrid", "Project X", "Project X Hunter", "Project X Carbon Hunter"] as const;
export const hardyQuoteColours = ["Carbon", "Hybrid", "Forest", "Tundra", "Dusky"] as const;
export const hardyQuoteActions = ["Short", "Long"] as const;
export const hardyQuoteAccessories = ["muzzle brake", "suppressor"] as const;

export const hardyYouTube = { label: "More on YouTube: @customnationsa", url: "https://www.youtube.com/@customnationsa" };
