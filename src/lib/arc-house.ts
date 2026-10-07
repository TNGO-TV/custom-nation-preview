/** American Rifle Company brand-house copy — Zenas sheet 2026-10-05. */

export type HousePhoto = { src: string; caption: string };

const ARC = "/images/arc";
const ARC_PHOTO = "/images/brand-photography/american-rifle-company";

/** Hero title, on the photo. */
export const arcHeroLine = "American Rifle Company";

export const arcHeroLabel = "United States";

export const arcHeroLede = "Dispatching the competition.";

/** Existing American Rifle Company.jpeg — wide enough for the 1440 by 682 hero. */
export const arcHero = "/images/brands/heroes/American Rifle Company.jpeg";

/** Existing brand menu logo; no logo in the ARC asset pack. */
export const arcLogo = "/images/brands/american-rifle-company.png";

export const arcTitleBandEyebrow = "Partner brand / Actions and chassis";

export const arcTitleBandLine = "The Coup de Grâce and the Xylo.";

export const arcStoryLabel = "American Rifle Company";

export const arcStoryHeading = "Defining the American dream";

export const arcStoryOrigin = "Made in Mukilteo, WA, USA";

/** Mission paragraph (verbatim). */
export const arcMission =
  "American Rifle Company's mission is offering a means for securing your right to life, liberty, and the pursuit of happiness.  To that end, we seek truth about technical fundamentals from which we engineer high performance and reliable quality products.";

export const arcXyloHeading = "XYLO Chassis";

export const arcXyloIntro = [
  "The Custom Nation is very excited that our vision for the American Rifle Company brand is coming to life, slowly but surely. The XYLO Chassis is not just eye catching, it is packed full of features from their internal level to the ultimate adjustibility that provides shooters a level of comfort not seen in any other chassis on the market.",
  "When you see the detail in this chassis it is striking to comprehend that it is machined from a single piece of 7075 aluminum for exceptional strength. The walnut grip just adds a touch of class and ultimate comfort.",
] as const;

export const arcXyloSpecs = [
  "Machined from a single piece of 7075 aluminum for exceptional strength",
  "Short action chassis weighs 4.6 pounds",
  "Long action chassis weighs 4.7 pounds",
  "Aluminum bag rider is included",
  "All American Rifle Company actions, Remington M700 actions and clones",
] as const;

export const arcXyloSpecGroups = [
  { label: "General information", items: arcXyloSpecs.slice(0, 4) },
  { label: "Compatibility", items: arcXyloSpecs.slice(4) },
] as const;

export const arcXyloPhotos = [
  { src: `${ARC_PHOTO}/american-rifle-company-xylo-chassis-custom-nation.jpg`, caption: "Xylo" },
  { src: `${ARC_PHOTO}/american-rifle-company-xylo-lifestyle-custom-nation.jpg`, caption: "Xylo" },
  { src: `${ARC}/xylo-lifestyle.jpg`, caption: "Xylo" },
] satisfies HousePhoto[];

export const arcCoupHeading = "Coup de Grâce";

export const arcCoupIntro = [
  "Whether it puts competitors out of their misery or puts an end to the confusion resulting from the myriad of other bolt actions with little or nothing to distinguish one from the other, American Rifle Company's Coup De Grâce is certainly worthy of its name.",
  "The Coup De Grâce does more with less and looks great doing it with its beautiful and simplified design. The bolt assembly is composed of only sixteen parts, but can function with as few as twelve, of which two are springs and one is a pin. The entire bolt, even the striker assembly, can be disassembled in the field without the use of tools.",
  "The Coup De Grâce is explosively tested for safety at pressures that greatly exceed standard proof loads.",
] as const;

export const arcCoupSpecs = [
  "Remington 700 footprint",
  "Tool-less bolt assembly",
  "70° bolt rotation",
  "Integral 20 or 30 MOA Picatinny rail",
  "DLC coated",
] as const;

export const arcCoupPhotos = [
  { src: `${ARC_PHOTO}/american-rifle-company-coup-de-grace-a-custom-nation.jpg`, caption: "Coup de Grâce" },
  { src: `${ARC_PHOTO}/american-rifle-company-coup-de-grace-custom-nation.jpg`, caption: "Coup de Grâce" },
  { src: `${ARC}/coup-de-grace-render-a.png`, caption: "Coup de Grâce" },
] satisfies HousePhoto[];

export const arcGalleryEyebrow = "Explore the essentials";

export const arcGalleryHeading = "In the field across the world";

export const arcGallery = [
  { src: `${ARC_PHOTO}/american-rifle-company-xylo-chassis-custom-nation.jpg`, caption: "Xylo" },
  { src: `${ARC_PHOTO}/american-rifle-company-coup-de-grace-a-custom-nation.jpg`, caption: "Coup de Grâce" },
  { src: `${ARC_PHOTO}/american-rifle-company-xylo-lifestyle-custom-nation.jpg`, caption: "Xylo" },
] satisfies HousePhoto[];

export const arcJourneyTitle = "Sign up to track your order journey";

export const arcJourneyLine =
  "Already a customer? Follow your Order Journey in the client portal, with milestones and progress updates as we receive them.";

export const arcJourneyCta = { label: "Client login", href: "/account" } as const;

export const arcNewsletterEyebrow = "Start a conversation";

export const arcNewsletterHeading = "Newsletter strip";

export const arcNewsletterLine =
  "A question about gear, a partner brand or your business? Tell us what you have in mind.";

export const arcCta = { label: "Build with ARC", href: "/customise" } as const;
