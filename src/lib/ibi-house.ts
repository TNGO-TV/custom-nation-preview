/**
 * IBI Precision Systems brand house — Jonathan's IBI brief, 12 Oct 2026 (verbatim copy),
 * laid out on the shared house template (Figma "IBI Precision Systems • Desktop" 309:766 order).
 */

const IBI = "/images/ibi";
const H = "/images/ibi/house";
const LOGOS = "/images/ibi/logos";

/** Hero title, on the photo. */
export const ibiMindset = "IBI Precision Systems";
export const ibiTagline = "We Engineer Consistency";
export const ibiHero = "/images/brands/heroes/IBI Precision Systems.jpeg";
export const ibiLogo = `${IBI}/ibi-precision-systems-logo.png`;

export const ibiHeadline = "WHEN WINNING MATTERS, COMPROMISE ISN'T AN OPTION.";

export const ibiIntro = [
  "Founded by shooters, for shooters, IBI is a Canadian company that designs, engineers and produces precision barrels and bolt actions driven by a relentless pursuit of excellence. Whether you're on the competition line, in the field, or refining your skills at the range, we build barrels and actions for those who know that every shot counts.",
  "At International Barrels not only do we enjoy making fine barrels, but we enjoy shooting them too!",
  "Our mission is to make the best shooting barrels possible, and get them into your hands in a reasonable and timely manner.",
  "The Custom Nation spent time at Shot Show 2026 which allowed us to have great conversations on the future expansion of their company. The IBI management and ownership consisting of current shooters including Olympians and World Champions so we knew they would be a perfect fit for our plans for the industry in South Africa.",
] as const;

/** Strip below the intro. */
export const ibiFitmentHeading = "IBI HAS PREFIT AND DROP IN BARRELS FOR THE FOLLOWING BRANDS:";
export const ibiFitmentLogos = [
  { src: `${LOGOS}/tikka.jpg`, alt: "Tikka" },
  { src: `${LOGOS}/sako.png`, alt: "Sako" },
  { src: `${LOGOS}/ruger.png`, alt: "Ruger" },
  { src: `${LOGOS}/winchester.jpg`, alt: "Winchester" },
  { src: `${LOGOS}/remington.png`, alt: "Remington" },
  { src: `${LOGOS}/bergara.png`, alt: "Bergara" },
  { src: `${LOGOS}/cz.png`, alt: "CZ" },
] as const;

export const ibiBarrels = {
  heading: "BARRELS",
  paragraphs: [
    "Our dedication to every barrel is clear, starting with the highest quality German 416R stainless steel. Each barrel receives the ultimate treatment: double stress relieving, precise honing on a Sunnen 1600 (to within 0.0001″), and a final hand lapping pass. We proudly offer 5R rifling as standard, with no extra charge for different rifling options. With profiles to cover any situation, and lengths available up to 32″, you get the sub-MOA performance you deserve",
    "IBI Barrels and actions are currently used by the world’s elite shooting professionals, and they continue to build on their expertise by rapidly expanding their production capability to meet a growing demand. The Custom Nation provides an unwavering and committed endorsement for IBI Precision Systems and will stand firm on our belief that IBI Barrels is the new leader in precision barrels.",
  ],
  hero: { src: `${H}/barrels-in-the-field.jpg`, alt: "IBI barrels in the field" },
  factory: [
    { src: `${H}/factory-chamber.webp`, alt: "IBI factory: chambering a barrel" },
    { src: `${H}/factory-lathe.webp`, alt: "IBI factory: barrel blanks on the lathe" },
    { src: `${H}/factory-cnc.webp`, alt: "IBI factory: CNC machining centre" },
  ],
  options: [
    "Centrefire and Rimfire Barrels",
    "Various Twist Rates and Contour Options",
    "Barrel lengths up to 32”",
    "Finest Stainless steel and Carbon Fiber Options",
  ],
  optionsImage: { src: `${H}/barrel-options.png`, alt: "IBI stainless and carbon fiber barrels" },
  contours: [
    { src: `${IBI}/contours/ibi-centrefire-contours-diameters.png`, alt: "IBI centrefire contours and diameters" },
    { src: `${IBI}/contours/ibi-carbon-blanks-contour-sizes.png`, alt: "IBI carbon blank contour sizes" },
  ],
};

export const ibiHmbTactical = {
  id: "hmb-tactical",
  title: "IBI HMB Tactical",
  paragraphs: [
    "Build your custom precision rifle on the HMB Tactical action. Featuring a standard Remington 700 footprint and a robust thick tang, it provides the ultimate foundation for reliability and accuracy.",
    "Every HMB action is machined in-house, featuring wire-EDM’d raceways for ultra-smooth cycling and a precision-engineered design. Whether you’re chasing podiums or big game, the HMB is the foundation you can trust.",
  ],
  photos: [
    { src: `${H}/hmb-tactical-c.png`, alt: "IBI HMB Tactical, satin" },
    { src: `${H}/hmb-tactical-a.png`, alt: "IBI HMB Tactical, nitride" },
    { src: `${H}/hmb-tactical-b.png`, alt: "IBI HMB Tactical, nitride with port" },
    { src: `${IBI}/hmb-tactical-satin-blast-right.png`, alt: "IBI HMB Tactical, satin blast" },
  ],
  tabs: [
    {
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
      label: "Action & Compatibility",
      items: [
        "Remington 700 footprint (compatible with existing stocks, chassis, and triggers).",
        "Accepts Savage Small Shank threaded barrels (1 1/16-20 thread pitch) and Savage Small Shank flat-faced prefits.",
        "Wire EDM’d bolt raceway for precision.",
      ],
    },
    {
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
      label: "Additional Hardware",
      items: [
        "Notched feed ramp for long loading.",
        "Side bolt stop.",
        "Hard anodized 20 MOA rail (includes four 8-40 Torx screws).",
        "Pinned recoil lug included.",
      ],
    },
  ],
};

export const ibiDeuce = {
  id: "deuce-2-0",
  title: "Deuce 2.0",
  intro:
    "The DEUCE 2.0 is the next evolution of the Ultimatum Deuce full-size 22LR action. Engineered for shooters who demand a robust, reliable, and smooth-cycling rimfire platform, the DEUCE 2.0 retains the versatility of the original Remington 700 footprint while eliminating complicated components for a simpler, more functional design. Key Features:",
  features: [
    "Remington 700 Compatibility: Drops into most 700 chassis and stock systems.",
    "Trigger Versatility: Compatible with most 700 triggers using a trigger hanger.",
    "Precision Specs: Includes a standard 20 MOA one-piece scope rail and durable Nitride finish.",
    "Feeding Reliability: Controlled feed design allows snapping over rounds directly in the chamber without damaging extractors.",
    "Fast Action: Three-lug design with a 60-degree bolt throw for rapid cycling.",
    "Custom Fit: Supports AICS pattern rimfire magazines.",
  ],
  photos: [
    { src: `${IBI}/deuce-2-0-nitride.png`, alt: "Deuce 2.0 Nitride" },
    { src: `${IBI}/deuce-2-0-nitride-side.png`, alt: "Deuce 2.0 Nitride side" },
    { src: `${IBI}/deuce-2-0-satin.png`, alt: "Deuce 2.0 Satin" },
    { src: `${IBI}/deuce-2-0-satin-bolt-side.png`, alt: "Deuce 2.0 Satin bolt side" },
  ],
  video: "BMPjYmowedc",
};

/** CTA strip to the Go Custom pages. */
export const ibiCtaTiles = [
  { title: "Barreled Actions", href: "/go-custom/barreled-actions", image: `${H}/tile-barreled-actions.png` },
  { title: "IBI Barrels", href: "/go-custom/barrels", image: `${H}/tile-barrels.png` },
  { title: "IBI Actions", href: "/go-custom/actions", image: `${H}/tile-actions.png` },
] as const;

export const ibiField = [
  { src: `${H}/field-ridge.jpg`, alt: "IBI barrels on a ridge in the field" },
  { src: `${H}/field-competition.jpg`, alt: "IBI barrel on the competition line" },
  { src: `${H}/field-snow.jpg`, alt: "IBI rifle in the snow" },
  { src: `${H}/field-indoor.jpg`, alt: "IBI precision rifle on a bipod" },
] as const;

/** Quote model choices — names only, no prices. */
export const ibiQuoteModels = [
  "IBI HMB Tactical",
  "IBI Rimfire Deuce 2.0",
  "IBI Barrels",
  "IBI Barreled Action",
] as const;
