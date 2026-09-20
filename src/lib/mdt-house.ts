/** MDT TAC brand house — copy from Jonathan brief 2026-09-19. Features scraped from mdttac.com. Do not invent kit/copy. */

export type MdtFeatureTile = { caption: string; src: string };
export type MdtIncludedItem = { name: string; image?: string };
export type MdtSpecGroup = { title: string; lines: string[] };
export type MdtFilm = { title: string; url: string };
export type MdtProduct = {
  id: string;
  slug: string;
  name: string;
  kicker: string;
  headline: string;
  story: string[];
  heroImage: string;
  heroAlt: string;
  cartImage: string;
  cartLine: string;
  quoteHref: string;
  features: MdtFeatureTile[];
  specs: MdtSpecGroup[];
  included: MdtIncludedItem[];
  dimensionsImage?: string;
  dimensionsLabel?: string;
  films: MdtFilm[];
  lifestyle?: { src: string; caption: string }[];
};

export const mdtMindset =
  "Founded on a passion for precision & Innovation";

export const mdtFounded = [
  "MDT was born out of a single purpose: to provide better value and better accuracy for precision rifles. The first MDT chassis was developed from the ground up based on the needs of shooters.",
  "Our engineers verified every function and feature based on the input from competitive shooters. The end results was a game-changing product called the TAC21 that continues to perform at the range, in the field and in competitions around the world.",
  "Today, MDT chassis, magazines and accessories are still developed the same way.",
  "We collaborate, question and verify our concepts with precision shooters from around the globe to ensure that every MDT product is designed with the same single purpose: to provide our customers with the absolute best product possible.",
];

export const mdtHero = {
  image: "/images/brands/mdt/root/MDT-Hero-One.jpg",
  logo: "/images/brands/mdt/root/MDT-Logo.png",
  alt: "MDT TAC",
};

export const mdtProducts: MdtProduct[] = [
  {
    id: "drt",
    slug: "mdt-drt-chassis-system",
    name: "DRT Chassis System",
    kicker: "Dead Right There",
    headline: "Dead Right There. That's the only outcome you're hunting for tonight.",
    story: [
      "No wind. No distractions. Just the cold, dark night and the faint shape of a hog working the fence line two hundred yards out, its signature ghosting through your thermal. You've been sitting on this field for three hours, and your legs are stiff, but the rifle at your feet hasn't asked anything of you all night.",
      "Get closer, and the ground turns to broken pasture and deadfall. A heavy rig punishes you here, every extra pound another reason to second-guess the stalk. The DRT doesn't. Magnesium construction keeps it light for the walk in, then locks down hard the second you settle into position. Fold it for the fence-line crossing. Drop into a tripod when the shot presents itself.",
      "Behind the glass, the white heat washes in and everything else drops away. No noise. No stiff knees. Just the reticle and the shape moving through your scope. The DRT's NV bridge keeps your clip-on running true to that reticle, so the crosshair and the signature are always tracking on the same spot. There's no guessing here. You settle the shot, and you send it.",
      "Dead Right There. Every time.",
    ],
    heroImage: "/images/brands/mdt/drt/DRT-Hero-One.jpg",
    heroAlt: "DRT Chassis System",
    cartImage: "/images/brands/mdt/drt/DRT-Hero-One.jpg",
    cartLine: "DRT Chassis System — South African quote from the book we hold.",
    quoteHref: "/customise?lock=mdt&product=drt",
    features: [
  { caption: "SKELETONIZED MAGNESIUM CHASSIS & BUTTSTOCK", src: "/images/brands/mdt/features/drt/01-skeletonized-magnesium-chassis-buttstock.jpg" },
  { caption: "INTEGRATED ADJUSTABLE FRICTION FOLDER", src: "/images/brands/mdt/features/drt/02-integrated-adjustable-friction-folder.jpg" },
  { caption: "SKELETONIZED 20 MOA NV BRIDGE", src: "/images/brands/mdt/features/drt/03-skeletonized-20-moa-nv-bridge.jpg" },
  { caption: "INTEGRATED BARRICADE STOP", src: "/images/brands/mdt/features/drt/04-integrated-barricade-stop.jpg" },
  { caption: "STRUCTURALLY DESIGNED RIGID FOREND", src: "/images/brands/mdt/features/drt/05-structurally-designed-rigid-forend.jpg" },
  { caption: "MULTI-MATERIAL CONSTRUCTION (MAGNESIUM, ALUMINUM, TITANIUM, CARBON FIBER)", src: "/images/brands/mdt/features/drt/06-multi-material-construction-magnesium-aluminum-titanium-carb.jpg" },
  { caption: "ADJUSTABLE MAG LATCH WITH DELRIN DOWEL PINS", src: "/images/brands/mdt/features/drt/07-adjustable-mag-latch-with-delrin-dowel-pins.jpg" },
  { caption: "FOLD-OVER BOLT DESIGN", src: "/images/brands/mdt/features/drt/08-fold-over-bolt-design.jpg" },
  { caption: "LOCKABLE MAG LATCH", src: "/images/brands/mdt/features/drt/09-lockable-mag-latch.jpg" },
  { caption: "INTEGRAL ADJUSTABLE CHEEKPIECE", src: "/images/brands/mdt/features/drt/10-integral-adjustable-cheekpiece.jpg" },
  { caption: "TEXTURED ADJUSTABLE CARBON FIBER VERTICAL GRIP", src: "/images/brands/mdt/features/drt/11-textured-adjustable-carbon-fiber-vertical-grip.jpg" },
  { caption: "MULTIFUNCTION ARCA RAIL WITH ARCALOCK & RRS LOCK", src: "/images/brands/mdt/features/drt/12-multifunction-arca-rail-with-arcalock-rrs-lock.jpg" },
  { caption: "ADJUSTABLE LENGTH OF PULL", src: "/images/brands/mdt/features/drt/13-adjustable-length-of-pull.jpg" },
  { caption: "OFFSET PICATINNY RAIL ACCESSORY MOUNT", src: "/images/brands/mdt/features/drt/14-offset-picatinny-rail-accessory-mount.jpg" },
  { caption: "M-LOK COMPATIBLE FOREND", src: "/images/brands/mdt/features/drt/15-m-lok-compatible-forend.jpg" },
  { caption: "ADJUSTABLE M-LOK THUMBSHELF", src: "/images/brands/mdt/features/drt/16-adjustable-m-lok-thumbshelf.jpg" },
],
    specs: [
      {
        title: "MATERIAL / FINISH",
        lines: [
          "Magnesium (Chassis Body & Buttstock)",
          "Aluminum (NV Bridge & ARCA Rail)",
          "Titanium (LOP Pins, LOP Clamp, Action Screws)",
          "Carbon Fiber (Grip)",
        ],
      },
      {
        title: "DIMENSIONS",
        lines: ['33.7" x 1.99" x 7.33"'],
      },
      {
        title: "LENGTH OF PULL ADJUSTMENT (LOP)",
        lines: [
          '2.25" LOP Adjustment',
          'MIN: 12" (305mm)',
          'MAX: 14.25" (362mm)',
          '1.15" Cheekriser Height Adjustment',
        ],
      },
    ],
    included: [
      { name: "DRT Chassis System", image: "/images/brands/mdt/drt/DRT-Hero-One.jpg" },
      { name: "Magnesium Chassis Base With Integrated Folding Buttstock", image: "/images/brands/mdt/drt/DRT-Lifestyle.webp" },
      { name: "Carbon Fiber Vertical Grip GEN2" },
      { name: "Aluminum ARCA Rail" },
      { name: "Aluminum Offset Picatinny Rail" },
      { name: "Adjustable M-LOK Thumb Rest" },
      { name: "LOP Adjustment Knob" },
      { name: "x4 Magwell Dowels" },
      { name: "Grip Tape" },
    ],
    lifestyle: [
      { src: "/images/brands/mdt/drt/DRT-Lifestyle.webp", caption: "DRT in the field" },
      { src: "/images/brands/mdt/drt/DRT-Lifestyle-2.webp", caption: "DRT lifestyle" },
      { src: "/images/brands/mdt/drt/DRT-Lifestyle-3.webp", caption: "DRT lifestyle" },
      { src: "/images/brands/mdt/drt/DRT-Lifestyle-4.webp", caption: "DRT lifestyle" },
    ],
    films: [
      { title: "DRT Chassis System", url: "https://youtu.be/y_lYtpV_pyM" },
      { title: "DRT", url: "https://youtu.be/6mY18OiiGOQ" },
    ],
  },
  {
    id: "acc-elite",
    slug: "mdt-acc-elite",
    name: "ACC Elite Chassis System",
    kicker: "Built to win",
    headline: "BUILT TO WIN — All THAT'S LEFT IS TO TRAIN",
    story: [
      "The ACC Elite is built for winning matches. Used by thousands of competitors worldwide, it's the #1 chassis in the PRS, backed by countless podium finishes. A full-length ARCA forend, tunable weight system, and fully adjustable ergonomics give competitors the balance, stability, and control needed to run stages efficiently and make consistent hits under pressure. It's a proven platform trusted by champions.",
    ],
    heroImage: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp",
    heroAlt: "ACC Elite Chassis System",
    cartImage: "/images/brands/mdt/acc-elite/ACC-Elite.webp",
    cartLine: "ACC Elite Chassis System — quote the competition chassis in rand.",
    quoteHref: "/customise?lock=mdt&product=acc-elite",
    features: [
  { caption: "ADJUSTABLE M-LOK THUMB REST ON BOTH SIDES", src: "/images/brands/mdt/features/acc-elite/01-adjustable-m-lok-thumb-rest-on-both-sides.jpg" },
  { caption: "FULL-LENGTH ARCA FOREND WITH M-LOK SLOTS", src: "/images/brands/mdt/features/acc-elite/02-full-length-arca-forend-with-m-lok-slots.jpg" },
  { caption: "ACCESSORY MOUNTING PORTS FOR M-LOK ACCESSORIES", src: "/images/brands/mdt/features/acc-elite/03-accessory-mounting-ports-for-m-lok-accessories.jpg" },
  { caption: "INTEGRATED WIDE & AGRESSIVE BARRICADE STOP", src: "/images/brands/mdt/features/acc-elite/04-integrated-wide-agressive-barricade-stop.jpg" },
  { caption: "MAGNETIC HEX KEY STORAGE UNDER CHEEK REST", src: "/images/brands/mdt/features/acc-elite/05-magnetic-hex-key-storage-under-cheek-rest.jpg" },
  { caption: "AMBIDESXTROUS & ADJUSTABLE MAG LATCH", src: "/images/brands/mdt/features/acc-elite/06-ambidesxtrous-adjustable-mag-latch.jpg" },
  { caption: "QD SLING CUPS ON FOREND & BUTTSTOCK", src: "/images/brands/mdt/features/acc-elite/07-qd-sling-cups-on-forend-buttstock.jpg" },
  { caption: "CONNECTOR BAR FOR INCREASED STABILITY & RIGIDITY", src: "/images/brands/mdt/features/acc-elite/08-connector-bar-for-increased-stability-rigidity.jpg" },
  { caption: "DRILLED & TAPPED HOLES FOR MOUNTING NV & CONTROL BRIDGES", src: "/images/brands/mdt/features/acc-elite/09-drilled-tapped-holes-for-mounting-nv-control-bridges.jpg" },
  { caption: "OPTIONAL GRIP TAPE FOR AN INCREASED TACTILE FEEL & REFERENCE POINT", src: "/images/brands/mdt/features/acc-elite/10-optional-grip-tape-for-an-increased-tactile-feel-reference-p.jpg" },
  { caption: "M-LOK SLOT ON BUTTSTOCK FOR BAG RIDERS & OTHER ACCESSORIES", src: "/images/brands/mdt/features/acc-elite/11-m-lok-slot-on-buttstock-for-bag-riders-other-accessories.jpg" },
  { caption: "RRS LOCK INTERFACE ALONG BOTTOM SURFACE OF THE FOREND", src: "/images/brands/mdt/features/acc-elite/12-rrs-lock-interface-along-bottom-surface-of-the-forend.jpg" },
  { caption: "LARGE BUTTPAD FOR STRAIGHT-LINE RECOIL", src: "/images/brands/mdt/features/acc-elite/13-large-buttpad-for-straight-line-recoil.jpg" },
  { caption: "HOLE IN TRIGGER GUARD FOR EASY TRIGGER ADJUSTMENT ACCESS", src: "/images/brands/mdt/features/acc-elite/14-hole-in-trigger-guard-for-easy-trigger-adjustment-access.jpg" },
  { caption: "PRE-INSTALLED 1-INCH BUTTSTOCK SPACER", src: "/images/brands/mdt/features/acc-elite/15-pre-installed-1-inch-buttstock-spacer.jpg" },
  { caption: "SPACE FOR OPTIONAL DOWELS FOR TIGHTER MAGAZINE FIT", src: "/images/brands/mdt/features/acc-elite/16-space-for-optional-dowels-for-tighter-magazine-fit.jpg" },
],
    specs: [
      {
        title: "MATERIALS & FINISH",
        lines: ["Hard anodized 6061 aluminum with Cerakote finish"],
      },
      {
        title: "LENGTH OF PULL (LOP)",
        lines: ['12.25" - 14.75" with included buttstock'],
      },
      {
        title: "WEIGHT",
        lines: ["6.10 lbs"],
      },
      {
        title: "LENGTH",
        lines: ['27" - Chassis base', '37.4" - Chassis with buttstock'],
      },
    ],
    included: [
      { name: "ACC Elite Chassis System", image: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp" },
    ],
    dimensionsImage: "/images/brands/mdt/acc-elite/ACC-Elite-Dimensions-Diagram.avif",
    dimensionsLabel: "MDT TAC ACC ELITE DIMENSIONS HERO",
    lifestyle: [
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Action.webp", caption: "ACC Elite" },
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp", caption: "ACC Elite full rifle" },
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Thumb-Rest.webp", caption: "ACC Elite" },
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Adjustable-Cheek-Piece.webp", caption: "ACC Elite" },
      { src: "/images/brands/mdt/acc-elite/ACC-Skeleton.webp", caption: "ACC Elite" },
    ],
    films: [
      { title: "ACC Elite", url: "https://youtu.be/qQYg68ZPs9Y" },
      { title: "ACC Elite", url: "https://youtu.be/EebBoyFGh2g" },
      { title: "ACC Elite", url: "https://youtu.be/SOoJgi0uwBg" },
    ],
  },
  {
    id: "acc-premier-gen2",
    slug: "mdt-acc-premier-gen2",
    name: "ACC Premier Chassis GEN2",
    kicker: "ACC Premier GEN2",
    headline: "An all-round refresh to the industry-defining ACC Premier.",
    story: [
      "The ACC Premier GEN2 borrows improvements made with the ACC Elite, such as the taller integrated barricade stop, thicker and more rigid forend, and drilled holes along the top of the fore end to take advantage of our NV and Control Bridge system. Rimfire competition shooting is on the rise, so we made the fore end a compact 15\" long to better accommodate a wider variety of barrel sizes.",
    ],
    heroImage: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp",
    heroAlt: "ACC Premier Chassis GEN2",
    cartImage: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp",
    cartLine: "ACC Premier GEN2 — quote the chassis system in rand.",
    quoteHref: "/customise?lock=mdt&product=acc-premier-gen2",
    features: [
  { caption: "COMPACT 15\" FOREND", src: "/images/brands/mdt/features/acc-premier/01-compact-15-forend.jpg" },
  { caption: "ACCESSORY MOUNTING POINTS", src: "/images/brands/mdt/features/acc-premier/02-accessory-mounting-points.jpg" },
  { caption: "WIDE INTEGRATED THUMB SHELF", src: "/images/brands/mdt/features/acc-premier/03-wide-integrated-thumb-shelf.jpg" },
  { caption: "FULL-LENGTH INTEGRATED ARCA RAIL", src: "/images/brands/mdt/features/acc-premier/04-full-length-integrated-arca-rail.jpg" },
  { caption: "QD SLING CUPS", src: "/images/brands/mdt/features/acc-premier/05-qd-sling-cups.jpg" },
  { caption: "ADJUSTABLE PREMIER VERTICAL GRIP INCLUDED", src: "/images/brands/mdt/features/acc-premier/06-adjustable-premier-vertical-grip-included.jpg" },
  { caption: "INTEGRATED TALL BARRICADE STOP", src: "/images/brands/mdt/features/acc-premier/07-integrated-tall-barricade-stop.jpg" },
  { caption: "DRILLED & TAPPED HOLES FOR NV & CONTROL BRIDGES", src: "/images/brands/mdt/features/acc-premier/08-drilled-tapped-holes-for-nv-control-bridges.jpg" },
  { caption: "COMPATIBLE WITH INTERIOR FOREND WEIGHTS", src: "/images/brands/mdt/features/acc-premier/09-compatible-with-interior-forend-weights.jpg" },
  { caption: "ADJUSTABLE SRS-X LITE BUTTSTOCK INCLUDED", src: "/images/brands/mdt/features/acc-premier/10-adjustable-srs-x-lite-buttstock-included.jpg" },
  { caption: "ADJUSTABLE LOP VIA SPACERS", src: "/images/brands/mdt/features/acc-premier/11-adjustable-lop-via-spacers.jpg" },
  { caption: "M-LOK SLOT UNDER BUTTSTOCK", src: "/images/brands/mdt/features/acc-premier/12-m-lok-slot-under-buttstock.jpg" },
  { caption: "HOLE IN TRIGGER GUARD FOR EASY TRIGGER ADJUSTMENTS", src: "/images/brands/mdt/features/acc-premier/13-hole-in-trigger-guard-for-easy-trigger-adjustments.jpg" },
  { caption: "AMBIDEXTROUS MAG LATCH", src: "/images/brands/mdt/features/acc-premier/14-ambidextrous-mag-latch.jpg" },
  { caption: "ADJUSTABLE CHEEK RISER", src: "/images/brands/mdt/features/acc-premier/15-adjustable-cheek-riser.jpg" },
],
    specs: [
      {
        title: "MATERIALS / FINISH",
        lines: ["Hard anodized 6061 aluminum", "Cerakote finish"],
      },
      {
        title: "LENGTH OF PULL ADJUSTMENTS",
        lines: [
          '1" via 1/4" spacers',
          '12.32" - 13.32" - SRS-X Lite Buttstock',
          '12.5" - 13.5" - SRS-XF Premier Folding Buttstock',
        ],
      },
      {
        title: "WEIGHT",
        lines: [
          "4.8 lbs - System with SRS-X Lite Buttstock",
          "5.2 lbs - System SRS-XF Premier Folding Buttstock",
          "(Depending on rifle model and added weights)",
        ],
      },
    ],
    included: [
      {
        name: "MDT ACC Premier GEN2 Base",
        image: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp",
      },
      {
        name: "SRS-X Lite Buttstock OR SRS-XF Premier Folding Buttstock",
        image: "/images/brands/mdt/acc-premier/ACCPremierGEN2_Folding-Buttstock_FDE_1.webp",
      },
      {
        name: "Premier Vertical Grip",
        image: "/images/brands/mdt/acc-premier/ACCPremierGEN2_08.webp",
      },
    ],
    lifestyle: [
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_11.webp", caption: "ACC Premier GEN2" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_10.webp", caption: "ACC Premier GEN2" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_12.webp", caption: "ACC Premier GEN2" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_09.webp", caption: "ACC Premier GEN2" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_08.webp", caption: "ACC Premier GEN2" },
    ],
    films: [
      { title: "ACC Premier GEN2", url: "https://youtu.be/f0nRPu4lBdg" },
      { title: "ACC Premier GEN2", url: "https://youtu.be/1t71VTChdOM" },
      { title: "ACC Premier GEN2", url: "https://youtu.be/Fs8CikYKTu8" },
    ],
  },
];



/** Chassis chooser band — Drive lifestyle / field photos (not white cutout product trio). */
export const mdtChassisChooser: { src: string; caption: string; href: string }[] = [
  { src: "/images/brands/mdt/drt/DRT-Lifestyle.webp", caption: "DRT Chassis System", href: "#drt" },
  { src: "/images/brands/mdt/drt/DRT-Lifestyle-2.webp", caption: "DRT", href: "#drt" },
  { src: "/images/brands/mdt/drt/DRT-Lifestyle-4.webp", caption: "DRT", href: "#drt" },
  { src: "/images/brands/mdt/drt/DRT-Hero-One.jpg", caption: "DRT Hero", href: "#drt" },
  { src: "/images/brands/mdt/acc-elite/ACC-Elite-Action.webp", caption: "ACC Elite", href: "#acc-elite" },
  { src: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp", caption: "ACC Elite", href: "#acc-elite" },
  { src: "/images/brands/mdt/acc-elite/ACC-Elite-Thumb-Rest.webp", caption: "ACC Elite", href: "#acc-elite" },
  { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_11.webp", caption: "ACC Premier GEN2", href: "#acc-premier-gen2" },
  { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_10.webp", caption: "ACC Premier GEN2", href: "#acc-premier-gen2" },
  { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_12.webp", caption: "ACC Premier GEN2", href: "#acc-premier-gen2" },
  { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_09.webp", caption: "ACC Premier GEN2", href: "#acc-premier-gen2" },
];

export const mdtProductById = Object.fromEntries(mdtProducts.map((p) => [p.id, p]));
