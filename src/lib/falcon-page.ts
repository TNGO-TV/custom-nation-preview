import type { HouseImg } from "@/components/house-blocks";

/**
 * Falcon Optical Systems — copy verbatim from Jonathan's Figma frame
 * "Falcon Optical Systems • Desktop — DRAFT (ARC template)" (309:306) and its review sheet (318:708), 11 Oct 2026.
 */

const F = "/images/brands/falcon";
const ph = (folder: string, file: string, alt: string): HouseImg => ({ src: `${F}/${folder}/${file}`, alt, fit: "contain" });

export type FalconFact = { label: string; value: string };
export type FalconScope = {
  id: string;
  heading: string;
  /** First line of the intro (category), shown in bold. */
  lead?: string;
  intro: string;
  marks?: readonly string[];
  specs: readonly FalconFact[];
  dimensions: readonly FalconFact[];
  photos: readonly HouseImg[];
  reticles: readonly HouseImg[];
  ctas?: readonly { label: string; href: string; tone: "sage" | "outline" }[];
};

export const falconHero = {
  country: "UNITED KINGDOM",
  title: "Falcon Optical Systems",
  tagline: "",
  cta: { label: "Build a rifle", href: "/customise" },
  image: { src: `${F}/x40i/X40iA-Full-Front-scaled.jpg`, alt: "Falcon X40i Ultra riflescope" } satisfies HouseImg,
};

export const falconOverview = {
  logo: { src: "/images/brands/falcon-optics.png", alt: "Falcon Optical Systems", width: 400, height: 200 },
  heading: "Competition Optics Are Falcon Optical Systems!",
  paragraphs: [
    "From 3-Gun to PRS and HFT to FT and Bench, we make optics that are built to compete. They do exactly that but with no gimmicks or fanfare, our priority is great glass and robust, yet understated design.",
    "Honest product, honest price. We build the best optics that we can, at the very best prices that we can, with a commitment to service and aftercare that goes beyond standard warranty coverage.",
    "Be it the X50 10-50×60 Field Target scope, through to the Endura S10i, watch out for these accomplished performers to be in medal position at your next match.",
  ],
};

const fact = (label: string, value: string): FalconFact => ({ label, value });

export const falconScopes: readonly FalconScope[] = [
  {
    id: "x40i-ultra",
    heading: "X40i Ultra ELR 5-40x56i",
    lead: "Long Range / Extreme Long Range / Benchrest / PRS",
    intro: "Our top tier optical system paired with Dense Fluo-Crown ED Glass, developed in the United Kingdom and hand-built to our tolerances in Japan.",
    marks: ["JAPANESE ED GLASS", "NO TIME LIMIT WARRANTY", "40MM TUBE, 40 X MAGNIFICATION, 40+MRAD", "42 MRAD ZERO STOP"],
    specs: [
      fact("Magnification Range", "5-40x"),
      fact("Field of View @ 100M", "7.2M – 0.9M"),
      fact("Eye Relief", "95mm"),
      fact("Minimum Parallax Distance", "10.0M"),
      fact("Total Elevation Adjustment Range", "+42.0MRAD"),
      fact("Total Windage Adjustment Range", "+20.0MRAD"),
      fact("Adjustment Value Per Click", "0.1MRAD"),
      fact("Adjustment Per Turn", "10.0MRAD"),
    ],
    dimensions: [
      fact("Total Length", "425mm"),
      fact("Weight", "1140g"),
      fact("Tube Diameter", "40mm"),
      fact("Construction", "1 Piece Tube/ Saddle / Objective"),
      fact("Objective Lens Diameter", "56mm"),
      fact("Outer Objective Diameter", "66mm"),
      fact("Outer Ocular Diameter", "46.5mm"),
    ],
    photos: [
      ph("x40i", "X40iA-Full-Front-scaled.jpg", "X40i Ultra front"),
      ph("x40i", "X40iA-Right-scaled.jpg", "X40i Ultra right"),
      ph("x40i", "X40iA-Stock-w-Covers-scaled.jpg", "X40i Ultra with covers"),
      ph("x40i", "X40iA-Stock-Rear-scaled.jpg", "X40i Ultra rear"),
      ph("x40i", "X40iA-Stock-Rear-w-Rings-and-Covers-scaled.jpg", "X40i Ultra rear with rings and covers"),
    ],
    reticles: [
      ph("x40i", "MP2-Full-Illumination-Heavy-10x-scaled.jpg", "MP2 reticle at 10x"),
      ph("x40i", "MP2-Full-Illumination-Heavy-30x-scaled.jpg", "MP2 reticle at 30x"),
    ],
  },
  {
    id: "endura-s10i",
    heading: "Endura S10i+ 1-10x24",
    intro: "Competition crossover scope with side focus. 3-Gun, HFT, Gallery Rifle.\nBacked by a no charge, no time limit warranty and service commitment.",
    specs: [
      fact("Magnification Range", "1-10x"),
      fact("Field of View @ 100m", "37.2M – 3.8M (122FT – 12FT)"),
      fact("Eye Relief", "85mm"),
      fact("Parallax Distance", "7M > Infinity"),
      fact("Total Elevation Adjustment Range", "30.0 MRAD"),
      fact("Adjustment Value Per Click", "0.1 MRAD"),
      fact("Adjustment Per Turn", "10.0 MRAD"),
    ],
    dimensions: [
      fact("Total Length", "282mm"),
      fact("Weight", "711g"),
      fact("Tube Diameter", "30mm"),
      fact("Construction", "1 Piece Tube/Saddle/Objective"),
      fact("Objective Lens Diameter", "24mm"),
      fact("Outer Objective Diameter", "30mm"),
      fact("Outer Ocular Diameter", "45mm"),
    ],
    photos: [
      ph("endura", "Stock-Right.jpg", "Endura S10i+ right"),
      ph("endura", "Stock-Left.jpg", "Endura S10i+ left"),
      ph("endura", "Stock.jpg", "Endura S10i+ turrets"),
      ph("endura", "Stock-Top.jpg", "Endura S10i+ top"),
      ph("endura", "Stock-Rear.jpg", "Endura S10i+ rear"),
      ph("endura", "Stock-Rear-Full.jpg", "Endura S10i+ eyepiece"),
      ph("endura", "Stock-Sunshade.jpg", "Endura S10i+ with sunshade"),
      { src: `${F}/endura/S10i-Leaves-LG400.jpg`, alt: "Endura S10i+ in the field" },
      { src: `${F}/endura/S10i-Snow-LG400.jpg`, alt: "Endura S10i+ in the snow" },
    ],
    reticles: [
      ph("endura", "MP1-SFP-Reticle.jpg", "MP1 SFP reticle"),
      ph("endura", "MP1-SFP-Reticle-Diagram.jpg", "MP1 SFP reticle diagram"),
    ],
    ctas: [
      { label: "Build with Endura S10i+", href: "/customise", tone: "sage" },
      { label: "Current Specials", href: "/specials", tone: "outline" },
    ],
  },
  {
    id: "s30i",
    heading: "S30i+ 3-30x56i",
    intro: "3-30 magnification FFP precision scope with HOYA FCD1A ED Glass and fully illuminated reticle.  Built around a 34mm main-tube with unrestricted zero stop and over 39 MRAD elevation travel. Side parallax from 10m to infinity.",
    specs: [
      fact("Magnification Range", "3-30x"),
      fact("Field of View @ 100m", "13.1 – 1.31M"),
      fact("Eye Relief", "103mm (3x) / 99mm (30x)"),
      fact("Minimum Parallax Distance", "10M"),
      fact("Total Elevation Adjustment Range", "+39.0MRAD"),
      fact("Adjustment Value Per Click", "0.1MRAD"),
      fact("Adjustment Per Turn", "10.0MRAD"),
    ],
    dimensions: [
      fact("Total Length", "365mm"),
      fact("Weight", "1050g"),
      fact("Tube Diameter", "34mm"),
      fact("Construction", "1 Piece Tube/Saddle/Objective"),
      fact("Objective Lens Diameter", "56mm"),
      fact("Outer Objective Diameter", "66.5mm"),
      fact("Outer Ocular Diameter", "47.5mm"),
    ],
    photos: [
      ph("s30i", "Top-scaled.jpg", "S30i+ top"),
      ph("s30i", "Stock-Rear-scaled.jpg", "S30i+ rear"),
      ph("s30i", "Rear-scaled.jpg", "S30i+ eyepiece"),
      ph("s30i", "Right-scaled.jpg", "S30i+ right"),
    ],
    reticles: [
      ph("s30i", "MP2-Fine-Grid-10x-scaled.jpg", "MP2 fine grid at 10x"),
      ph("s30i", "MP2-Fine-Grid-40x-scaled.jpg", "MP2 fine grid at 40x"),
    ],
  },
  {
    id: "s40i",
    heading: "S40i+ 4-40x58i",
    intro: "Very high magnification FFP competition scope with HOYA FCD1A ED Glass.  Built around a 34mm main-tube with unrestricted zero stop and 30 MRAD elevation travel. Side parallax from 10m to infinity.",
    specs: [
      fact("Magnification Range", "4-40x"),
      fact("Field of View @ 100m", "9.72m – 0.99M"),
      fact("Eye Relief", "112mm (4x) / 100mm (40x)"),
      fact("Minimum Parallax Distance", "10M"),
      fact("Total Elevation Adjustment Range", "29.0MRAD"),
      fact("Adjustment Value Per Click", "0.1MRAD"),
      fact("Adjustment Per Turn", "10.0MRAD"),
    ],
    dimensions: [
      fact("Total Length", "356mm"),
      fact("Weight", "1120g"),
      fact("Tube Diameter", "34mm"),
      fact("Construction", "1 Piece Tube/Saddle/Objective"),
      fact("Objective Lens Diameter", "58mm"),
      fact("Outer Objective Diameter", "68.5mm"),
      fact("Outer Ocular Diameter", "47.5mm"),
    ],
    photos: [
      ph("s40i", "S40i-Left.jpg", "S40i+ left"),
      ph("s40i", "S40i-Right.jpg", "S40i+ right"),
      ph("s40i", "S40i-Top.jpg", "S40i+ top"),
      ph("s40i", "S40i-Rear.jpg", "S40i+ rear"),
      ph("s40i", "S40i-Stock.jpg", "S40i+ side"),
      ph("s40i", "S40i-Stock-Rear.jpg", "S40i+ stock rear"),
      ph("s40i", "S40i-Stock-Shade.jpg", "S40i+ with sunshade"),
      ph("s40i", "S40i-Metal-Flips.jpg", "S40i+ flip caps"),
      ph("s40i", "S40i-Metal-Flips-Stock.jpg", "S40i+ with flip caps"),
      ph("s40i", "S40i-Zero-Stop.jpg", "S40i+ zero stop"),
      ph("s40i", "S40i-ZeroStop-Installed-Stock.jpg", "S40i+ zero stop fitted"),
      ph("s40i", "S40i-Kit-Stock-copy.jpg", "S40i+ kit"),
      ph("s40i", "S40i-Promo-Hoya-Left.jpg", "S40i+ HOYA glass"),
      ph("s40i", "S40i-Promo-Hoya-Right.jpg", "S40i+ profile"),
      { src: `${F}/s40i/IMG_6469.jpg`, alt: "S40i+ on the rifle" },
      { src: `${F}/s40i/IMG_6473.jpg`, alt: "S40i+ mounted" },
      { src: `${F}/s40i/1000002526-Reduced-copy.jpg`, alt: "S40i+ at the range" },
    ],
    reticles: [
      ph("s40i", "2-Mil-Grid-10x-Revised-Heavy-Bahnschrift.jpg", "2 mil grid at 10x"),
      ph("s40i", "Point2-Mil-Grid-Bahnschrift-Heavy.jpg", "0.2 mil grid"),
      ph("s40i", "S40i-Promo-Point-2-MRAD-Grid.jpg", "0.2 MRAD grid"),
    ],
    ctas: [
      { label: "Build with S40i+", href: "/customise", tone: "sage" },
      { label: "Current Specials", href: "/specials", tone: "outline" },
    ],
  },
  {
    id: "x60i-ultra",
    heading: "X60i Ultra 10-60x56i",
    lead: "Long Range / Field Target / Benchrest",
    intro: "Built in Japan the X60i Ultra is our 4th Generation Competition Optic.",
    specs: [
      fact("Magnification Range", "10-60x"),
      fact("Field of View @ 100M", "3.47 – 0.64m"),
      fact("Eye Relief", "100 – 87mm"),
      fact("Minimum Parallax Distance", "8.0M"),
      fact("Total Elevation Adjustment Range", "+70.MOA"),
      fact("Adjustment Value Per Click", "1/8MOA"),
      fact("Adjustment Per Turn", "10.0MOA"),
    ],
    dimensions: [
      fact("Total Length", "424mm"),
      fact("Weight", "1020g"),
      fact("Tube Diameter", "34mm"),
      fact("Construction", "1 Piece Tube/ Saddle / Objective"),
      fact("Objective Lens Diameter", "56mm"),
      fact("Outer Objective Diameter", "66mm"),
      fact("Outer Ocular Diameter", "45.5mm"),
    ],
    photos: [
      ph("x60i", "X60i-Ultra-Stock-Front-scaled.jpg", "X60i Ultra front"),
      ph("x60i", "X60i-Ultra-Full-Front-scaled.jpg", "X60i Ultra objective"),
      ph("x60i", "X60i-Ultra-Right-Angle-scaled.jpg", "X60i Ultra right"),
      ph("x60i", "X60i-Ultra-Stock-Rear-scaled.jpg", "X60i Ultra rear"),
      ph("x60i", "X60i-Ultra-Full-Rear-scaled.jpg", "X60i Ultra eyepiece"),
      ph("x60i", "X60i-Ultra-Top-scaled.jpg", "X60i Ultra top"),
    ],
    reticles: [],
  },
];

export const falconQuoteModels = falconScopes.map((scope) => `Falcon ${scope.heading}`);
