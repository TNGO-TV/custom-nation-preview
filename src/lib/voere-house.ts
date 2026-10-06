/** VOERE brand-house copy — Zenas brief 2026-10-05. Victor/Alpha assets stored; no product sections until copy. */

export type HousePhoto = { src: string; caption: string };

const VOERE = "/images/voere";

export const voereHero = "/images/brands/heroes/Voere Rifles.jpeg";
export const voereLogo = "/images/brands/voere.png";

/** Hero title, on the photo (verbatim). */
export const voereHeroLine =
  "FOR DECADES, THE VOERE BRAND HAS STOOD FOR QUALITY, RELIABILITY, AND PRECISION.";

export const voereTagline = "Tradition, technology, future – VOERE";

/** Opening body (verbatim). */
export const voereBody = [
  "For many years, the VOERE brand has been one of the most innovative and modern companies in the fields of weapons and precision technology. VOERE offers the perfect hunting experience for every hunter! The extensive assortment ranges from hunting and sporting rifles to small-bore calibre rifles and weapon accessories such as suppressors, scope mounts, etc.",
  "VOERE's core experience is reflected in the sophisticated technology and reliability of the rifles, which have delighted hunters and shooters all over the world for decades.",
] as const;

export const voereCornerstonesHeading =
  "Our cornerstones – together strong in the VOERE Group:";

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

export const voerePrecisionHeading = "PRECISION RIFLES";

export const voereM2Heading = "| VOERE M2";
export const voereM2Title = "THE MARKSMAN RIFLE FOR HIGHEST DEMANDS";
/** Expanded only from: extreme stability, precision, modular switch-barrel, min maintenance / max operating times. */
export const voereM2Body = [
  "Built for extreme stability and precision under the highest demands. The modular switch-barrel design supports configuration without compromise, while engineering focused on minimum maintenance delivers maximum operating times.",
] as const;

export const voereM2Photos = [
  { src: `${VOERE}/m2/voere-m2-fde-full-rifle.png`, caption: "VOERE M2 FDE" },
  { src: `${VOERE}/m2/voere-m2-special-od-green-edition.jpg`, caption: "VOERE M2 Special OD Green Edition" },
  { src: `${VOERE}/m2/voere-m2-tactical-rifle.jpg`, caption: "VOERE M2 Tactical" },
  { src: `${VOERE}/m2/voere-m2-tactical-adjustable-stock.jpg`, caption: "VOERE M2 adjustable stock" },
  { src: `${VOERE}/m2/voere-m2-tactical-hand-rail.jpg`, caption: "VOERE M2 hand rail" },
  { src: `${VOERE}/m2/voere-m2-tactical-stock.jpg`, caption: "VOERE M2 tactical stock" },
  { src: `${VOERE}/m2/voere-m2-fde-buttstock.jpg`, caption: "VOERE M2 FDE buttstock" },
  { src: `${VOERE}/m2/voere-m2-trigger-guard.jpg`, caption: "VOERE M2 trigger guard" },
] satisfies HousePhoto[];

export const voereX3Heading = "| VOERE X3";
export const voereX3Title = "THE IDEAL RIFLE FOR LONGRANGE APPLICATIONS";
/** Expanded only from: stability, precision, modular switch-barrel, up to 408 CT, low-vibration. */
export const voereX3Body = [
  "Engineered for stability and precision on longrange applications. The modular switch-barrel system supports calibres up to 408 CT, with a low-vibration platform that keeps the shot consistent.",
] as const;

export const voereX3Photos = [
  { src: `${VOERE}/x3/voere-x3-black.png`, caption: "VOERE X3 Black" },
  { src: `${VOERE}/x3/voere-x3-camo.png`, caption: "VOERE X3 Camo" },
  { src: `${VOERE}/x3/voere-x3-fde.png`, caption: "VOERE X3 FDE" },
] satisfies HousePhoto[];

export const voereX3Tiles = [
  { src: `${VOERE}/x3/voere-x3-forend.jpg`, caption: "X3 forend" },
  { src: `${VOERE}/x3/voere-x3-buttstock-adjustable.jpg`, caption: "X3 adjustable buttstock" },
  { src: `${VOERE}/x3/voere-x3-folded-stock.jpg`, caption: "X3 folded stock" },
  { src: `${VOERE}/x3/voere-x3-adjustable-buttstock.jpg`, caption: "X3 adjustable buttstock detail" },
  { src: `${VOERE}/x3/voere-x3-bds-edition.jpg`, caption: "X3 BDS Edition" },
  { src: `${VOERE}/x3/voere-x3-bds-forend.jpg`, caption: "X3 BDS forend" },
  { src: `${VOERE}/x3/voere-x3-bds-grip.jpg`, caption: "X3 BDS grip" },
] satisfies HousePhoto[];

export const voereX5Heading = "| VOERE X5";
export const voereX5Title = "THE AUSTRIAN HIGH-TECH BIG FIFTY - 50 Browning";
/** Expanded only from: interchangeable barrel/calibers, ball-bearing steel bolt, L/R modular eject + bolt handle. */
export const voereX5Body = [
  "The Austrian high-tech Big Fifty in .50 Browning. Interchangeable barrels and calibres, a ball-bearing steel bolt, and left/right modular eject plus bolt handle give shooters a fully adaptable big-bore platform.",
] as const;

export const voereX5Photos = [
  { src: `${VOERE}/x5/voere-x5-black.jpg`, caption: "VOERE X5 Black" },
  { src: `${VOERE}/x5/voere-x5-50-bmg.png`, caption: "VOERE X5 .50 BMG" },
  { src: `${VOERE}/x5/voere-x5-camo.jpg`, caption: "VOERE X5 Camo" },
] satisfies HousePhoto[];

export const voereX5Tiles = [
  { src: `${VOERE}/x5/voere-x5-picatinny-rails.jpg`, caption: "X5 Picatinny rails" },
  { src: `${VOERE}/x5/voere-x5-trigger-guard-mag-release.jpg`, caption: "X5 trigger guard and mag release" },
  { src: `${VOERE}/x5/voere-x5-mlok-rail.jpg`, caption: "X5 M-Lok rail" },
  { src: `${VOERE}/x5/voere-x5-straight-grip.jpg`, caption: "X5 straight grip" },
  { src: `${VOERE}/x5/voere-x5-trigger.jpg`, caption: "X5 trigger" },
] satisfies HousePhoto[];

export const voereHuntingHeading = "| VOERE HUNTING RIFLES";
/** SA history — expanded only from brief facts. */
export const voereHuntingBody = [
  "Across South Africa, Custom Nation stores still hold VOERE rifles from 1971 that shoot with lasting accuracy. We are re-launching that legacy in South Africa, with the hunting lineup arriving in November 2026 — a true legend ready before the 2027 season.",
] as const;

export const voereHuntingPhotos = [
  { src: `${VOERE}/hunting/voere-2165.png`, caption: "VOERE 2165" },
  { src: `${VOERE}/hunting/voere-lbw-deluxe.png`, caption: "VOERE LBW Deluxe" },
  { src: `${VOERE}/hunting/voere-s16-carbon-barrel.png`, caption: "VOERE S16 Carbon Barrel" },
  { src: `${VOERE}/hunting/voere-tirolerin.png`, caption: "VOERE Tirolerin" },
  { src: `${VOERE}/hunting/voere-victor-3-hunter.png`, caption: "VOERE Victor 3 Hunter" },
] satisfies HousePhoto[];

export const voereQuoteModels = [
  "VOERE M2",
  "VOERE X3",
  "VOERE X5",
  "VOERE 2165",
  "VOERE LBW Deluxe",
  "VOERE S16 Carbon Barrel",
  "VOERE Tirolerin",
  "VOERE Victor 3 Hunter",
] as const;
