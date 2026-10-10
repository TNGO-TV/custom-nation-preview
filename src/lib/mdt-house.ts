/** MDT TAC brand house — copy from Jonathan brief 2026-09-19. Features scraped from mdttac.com. Do not invent kit/copy. */

/** `video` is a short silent loop (webm) that plays in the tile; `src` stays as its still poster. */
export type MdtFeatureTile = { caption: string; src: string; video?: string };
export type MdtIncludedItem = { name: string; image?: string };
export type MdtSpecGroup = { title: string; lines: string[] };
export type MdtFilm = { title: string; url: string };
export type MdtProduct = {
  id: string;
  slug: string;
  name: string;
  heroImage: string;
  heroAlt: string;
  cartImage: string;
  quoteHref: string;
  features: MdtFeatureTile[];
  specs: MdtSpecGroup[];
  included: MdtIncludedItem[];
  dimensionsImage?: string;
  dimensionsLabel?: string;
  films: MdtFilm[];
  lifestyle?: { src: string; caption: string }[];
};

/** Story copy stripped — ALL THE COPY GONE (Jonathan gate). Empty for compatibility. */
export const mdtMindset = "";
export const mdtFounded: string[] = [];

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
    heroImage: "/images/brands/mdt/drt/DRT-Hero-One.jpg",
    heroAlt: "DRT Chassis System",
    cartImage: "/images/brands/mdt/drt/DRT-Hero-One.jpg",
    quoteHref: "/customise?lock=mdt&product=drt",
    features: [
  { caption: "Adjustable Length of Pull", src: "/images/brands/mdt/features/drt/13-adjustable-length-of-pull.jpg", video: "/videos/mdt/drt/drt-adjustable-length-of-pull.webm" },
  { caption: "Integral Adjustable Cheekpiece", src: "/images/brands/mdt/features/drt/10-integral-adjustable-cheekpiece.jpg", video: "/videos/mdt/drt/drt-adjustable-cheek-piece.webm" },
  { caption: "Integrated Adjustable Friction Folder", src: "/images/brands/mdt/features/drt/02-integrated-adjustable-friction-folder.jpg", video: "/videos/mdt/drt/drt-folding-stock.webm" },
  { caption: "Skeletonized Magnesium Chassis & Buttstock", src: "/images/brands/mdt/features/drt/01-skeletonized-magnesium-chassis-buttstock.jpg" },
  { caption: "Skeletonized 20 MOA NV Bridge", src: "/images/brands/mdt/features/drt/03-skeletonized-20-moa-nv-bridge.jpg" },
  { caption: "Integrated Barricade Stop", src: "/images/brands/mdt/features/drt/04-integrated-barricade-stop.jpg" },
  { caption: "Structurally Designed Rigid Forend", src: "/images/brands/mdt/features/drt/05-structurally-designed-rigid-forend.jpg" },
  { caption: "Multi-Material Construction (Magnesium, Aluminum, Titanium, Carbon Fiber)", src: "/images/brands/mdt/features/drt/06-multi-material-construction-magnesium-aluminum-titanium-carb.jpg" },
  { caption: "Adjustable Mag Latch with Delrin Dowel Pins", src: "/images/brands/mdt/features/drt/07-adjustable-mag-latch-with-delrin-dowel-pins.jpg" },
  { caption: "Fold-Over Bolt Design", src: "/images/brands/mdt/features/drt/08-fold-over-bolt-design.jpg" },
  { caption: "Lockable Mag Latch", src: "/images/brands/mdt/features/drt/09-lockable-mag-latch.jpg" },
  { caption: "Textured Adjustable Carbon Fiber Vertical Grip", src: "/images/brands/mdt/features/drt/11-textured-adjustable-carbon-fiber-vertical-grip.jpg" },
  { caption: "Multifunction ARCA Rail with ARCALock & RRS Lock", src: "/images/brands/mdt/features/drt/12-multifunction-arca-rail-with-arcalock-rrs-lock.jpg" },
  { caption: "Offset Picatinny Rail Accessory Mount", src: "/images/brands/mdt/features/drt/14-offset-picatinny-rail-accessory-mount.jpg" },
  { caption: "M-LOK Compatible Forend", src: "/images/brands/mdt/features/drt/15-m-lok-compatible-forend.jpg" },
  { caption: "Adjustable M-LOK Thumbshelf", src: "/images/brands/mdt/features/drt/16-adjustable-m-lok-thumbshelf.jpg" },
],
    specs: [
      {
        title: "Material / Finish",
        lines: [
          "Magnesium (Chassis Body & Buttstock)",
          "Aluminum (NV Bridge & ARCA Rail)",
          "Titanium (LOP Pins, LOP Clamp, Action Screws)",
          "Carbon Fiber (Grip)",
        ],
      },
      {
        title: "Dimensions",
        lines: ['33.7" x 1.99" x 7.33"'],
      },
      {
        title: "Length of Pull Adjustment (LOP)",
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
      { src: "/images/brands/mdt/drt/DRT-Lifestyle-2.webp", caption: "DRT lifestyle" },
      { src: "/images/brands/mdt/drt/DRT-Lifestyle-3.webp", caption: "DRT lifestyle" },
      { src: "/images/brands/mdt/drt/DRT-Lifestyle-4.webp", caption: "DRT lifestyle" }
    ],
    films: [
      { title: "DRT Chassis System", url: "https://youtu.be/y_lYtpV_pyM" },
      { title: "DRT", url: "https://youtu.be/6mY18OiiGOQ" },
      { title: "DRT", url: "https://youtu.be/GnB6HAgEDds" },
    ],
  },
  {
    id: "acc-elite",
    slug: "mdt-acc-elite",
    name: "ACC Elite Chassis System",
    heroImage: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp",
    heroAlt: "ACC Elite Chassis System",
    cartImage: "/images/brands/mdt/acc-elite/ACC-Elite.webp",
    quoteHref: "/customise?lock=mdt&product=acc-elite",
    features: [
  { caption: "Adjustable M-LOK Thumb Rest on Both Sides", src: "/images/brands/mdt/features/acc-elite/01-adjustable-m-lok-thumb-rest-on-both-sides.jpg" },
  { caption: "Full-Length ARCA Forend with M-LOK Slots", src: "/images/brands/mdt/features/acc-elite/02-full-length-arca-forend-with-m-lok-slots.jpg" },
  { caption: "Accessory Mounting Ports for M-LOK Accessories", src: "/images/brands/mdt/features/acc-elite/03-accessory-mounting-ports-for-m-lok-accessories.jpg" },
  { caption: "Integrated Wide & Aggressive Barricade Stop", src: "/images/brands/mdt/features/acc-elite/04-integrated-wide-agressive-barricade-stop.jpg" },
  { caption: "Magnetic Hex Key Storage under Cheek Rest", src: "/images/brands/mdt/features/acc-elite/05-magnetic-hex-key-storage-under-cheek-rest.jpg" },
  { caption: "Ambidesxtrous & Adjustable Mag Latch", src: "/images/brands/mdt/features/acc-elite/06-ambidesxtrous-adjustable-mag-latch.jpg" },
  { caption: "QD Sling Cups on Forend & Buttstock", src: "/images/brands/mdt/features/acc-elite/07-qd-sling-cups-on-forend-buttstock.jpg" },
  { caption: "Connector Bar for Increased Stability & Rigidity", src: "/images/brands/mdt/features/acc-elite/08-connector-bar-for-increased-stability-rigidity.jpg" },
  { caption: "Drilled & Tapped Holes for Mounting NV & Control Bridges", src: "/images/brands/mdt/features/acc-elite/09-drilled-tapped-holes-for-mounting-nv-control-bridges.jpg" },
  { caption: "Optional Grip Tape for an Increased Tactile Feel & Reference Point", src: "/images/brands/mdt/features/acc-elite/10-optional-grip-tape-for-an-increased-tactile-feel-reference-p.jpg" },
  { caption: "M-LOK Slot on Buttstock for Bag Riders & Other Accessories", src: "/images/brands/mdt/features/acc-elite/11-m-lok-slot-on-buttstock-for-bag-riders-other-accessories.jpg" },
  { caption: "RRS Lock Interface along Bottom Surface of the Forend", src: "/images/brands/mdt/features/acc-elite/12-rrs-lock-interface-along-bottom-surface-of-the-forend.jpg" },
  { caption: "Large Buttpad for Straight-Line Recoil", src: "/images/brands/mdt/features/acc-elite/13-large-buttpad-for-straight-line-recoil.jpg" },
  { caption: "Hole in Trigger Guard for Easy Trigger Adjustment Access", src: "/images/brands/mdt/features/acc-elite/14-hole-in-trigger-guard-for-easy-trigger-adjustment-access.jpg" },
  { caption: "Pre-Installed 1-Inch Buttstock Spacer", src: "/images/brands/mdt/features/acc-elite/15-pre-installed-1-inch-buttstock-spacer.jpg" },
  { caption: "Space for Optional Dowels for Tighter Magazine Fit", src: "/images/brands/mdt/features/acc-elite/16-space-for-optional-dowels-for-tighter-magazine-fit.jpg" },
],
    specs: [
      {
        title: "Materials & Finish",
        lines: ["Hard anodized 6061 aluminum with Cerakote finish"],
      },
      {
        title: "Length of Pull (LOP)",
        lines: ['12.25" - 14.75" with included buttstock'],
      },
      {
        title: "Weight",
        lines: ["6.10 lbs"],
      },
      {
        title: "Length",
        lines: ['27" - Chassis base', '37.4" - Chassis with buttstock'],
      },
    ],
    included: [
      { name: "ACC Elite Chassis System", image: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp" },
    ],
    dimensionsImage: "/images/brands/mdt/acc-elite/ACC-Elite-Dimensions-Diagram.avif",
    dimensionsLabel: "MDT TAC ACC Elite Dimensions Hero",
    lifestyle: [
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Full-Rifle.webp", caption: "ACC Elite full rifle" },
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Thumb-Rest.webp", caption: "ACC Elite" },
      { src: "/images/brands/mdt/acc-elite/ACC-Elite-Adjustable-Cheek-Piece.webp", caption: "ACC Elite" },
      { src: "/images/brands/mdt/acc-elite/ACC-Skeleton.webp", caption: "ACC Elite" }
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
    heroImage: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp",
    heroAlt: "ACC Premier Chassis GEN2",
    cartImage: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp",
    quoteHref: "/customise?lock=mdt&product=acc-premier-gen2",
    features: [
  { caption: "Compact 15\" Forend", src: "/images/brands/mdt/features/acc-premier/01-compact-15-forend.jpg" },
  { caption: "Accessory Mounting Points", src: "/images/brands/mdt/features/acc-premier/02-accessory-mounting-points.jpg" },
  { caption: "Wide Integrated Thumb Shelf", src: "/images/brands/mdt/features/acc-premier/03-wide-integrated-thumb-shelf.jpg" },
  { caption: "Full-Length Integrated ARCA Rail", src: "/images/brands/mdt/features/acc-premier/04-full-length-integrated-arca-rail.jpg" },
  { caption: "QD Sling Cups", src: "/images/brands/mdt/features/acc-premier/05-qd-sling-cups.jpg" },
  { caption: "Adjustable Premier Vertical Grip Included", src: "/images/brands/mdt/features/acc-premier/06-adjustable-premier-vertical-grip-included.jpg" },
  { caption: "Integrated Tall Barricade Stop", src: "/images/brands/mdt/features/acc-premier/07-integrated-tall-barricade-stop.jpg" },
  { caption: "Drilled & Tapped Holes for NV & Control Bridges", src: "/images/brands/mdt/features/acc-premier/08-drilled-tapped-holes-for-nv-control-bridges.jpg" },
  { caption: "Compatible with Interior Forend Weights", src: "/images/brands/mdt/features/acc-premier/09-compatible-with-interior-forend-weights.jpg" },
  { caption: "Adjustable SRS-X Lite Buttstock Included", src: "/images/brands/mdt/features/acc-premier/10-adjustable-srs-x-lite-buttstock-included.jpg" },
  { caption: "Adjustable LOP via Spacers", src: "/images/brands/mdt/features/acc-premier/11-adjustable-lop-via-spacers.jpg" },
  { caption: "M-LOK Slot under Buttstock", src: "/images/brands/mdt/features/acc-premier/12-m-lok-slot-under-buttstock.jpg" },
  { caption: "Hole in Trigger Guard for Easy Trigger Adjustments", src: "/images/brands/mdt/features/acc-premier/13-hole-in-trigger-guard-for-easy-trigger-adjustments.jpg" },
  { caption: "Ambidextrous Mag Latch", src: "/images/brands/mdt/features/acc-premier/14-ambidextrous-mag-latch.jpg" },
  { caption: "Adjustable Cheek Riser", src: "/images/brands/mdt/features/acc-premier/15-adjustable-cheek-riser.jpg" },
],
    specs: [
      {
        title: "Materials / Finish",
        lines: ["Hard anodized 6061 aluminum", "Cerakote finish"],
      },
      {
        title: "Length of Pull Adjustments",
        lines: [
          '1" via 1/4" spacers',
          '12.32" - 13.32" - SRS-X Lite Buttstock',
          '12.5" - 13.5" - SRS-XF Premier Folding Buttstock',
        ],
      },
      {
        title: "Weight",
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
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_10.webp", caption: "ACC Premier GEN2" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_12.webp", caption: "ACC Premier GEN2" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_09.webp", caption: "ACC Premier GEN2" },
      { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_08.webp", caption: "ACC Premier GEN2" }
    ],
    films: [
      { title: "ACC Premier GEN2", url: "https://youtu.be/f0nRPu4lBdg" },
      { title: "ACC Premier GEN2", url: "https://youtu.be/1t71VTChdOM" },
      { title: "ACC Premier GEN2", url: "https://youtu.be/Fs8CikYKTu8" },
    ],
  },
  {
    id: "hnt26",
    slug: "mdt-hnt26",
    name: "HNT26 Chassis",
    heroImage: "/images/brands/mdt/hnt26/HNT26-Full-Build-Custom-Nation.webp",
    heroAlt: "HNT26 Chassis",
    cartImage: "/images/brands/mdt/hnt26/HNT26-Full-Build-Custom-Nation.webp",
    quoteHref: "/customise?lock=mdt&product=hnt26",
    features: [
      { caption: "Vertical Adjustable Foam Cheek Riser", src: "/images/brands/mdt/hnt26/Vertical-Adjustable-Foam-Cheek-Riser.jpg" },
      { caption: "AICS Magazine Compatible", src: "/images/brands/mdt/hnt26/AICS-Magazine-Compatible.avif" },
      { caption: "Carbon Fiber Pistol Grip", src: "/images/brands/mdt/hnt26/Carbon-Fiber-Pistol-Grip.avif" },
      { caption: "Foam Filled Carbon Fiber Buttstock", src: "/images/brands/mdt/hnt26/Foam-Filled-Carbon-Fiber-Buttstock.avif" },
    ],
    specs: [
      { title: "Weight", lines: ["26–31 oz, buttstock and forend dependent"] },
      { title: "Materials and finish", lines: ["AZ61A magnesium alloy chassis base. Carbon fiber buttstock, forend, and grip"] },
      { title: "Length of pull", lines: ['12.5"–13.5"'] },
      { title: "Length", lines: ['29.8" buttstock deployed. 20.6" buttstock folded'] },
      { title: "Grip compatibility", lines: ["MDT pistol grips, MDT vertical grips, AR-15 style grips"] },
      { title: "Magazine compatibility", lines: ["AICS"] },
      { title: "Buttstock interface", lines: ["XTN"] },
      { title: "Forend length", lines: ['11.9"'] },
      { title: "Max barrel diameter", lines: ['1.250"'] },
    ],
    included: [
      { name: "HNT26 chassis" },
      { name: "enclosed carbon fiber forend" },
      { name: "carbon fiber pistol grip" },
      { name: "four buttstock spacers" },
      { name: "buttstock" },
      { name: "action hardware" },
      { name: "sling studs" },
    ],
    lifestyle: [
      { src: "/images/brands/mdt/hnt26/HNT26-Full-Build-Custom-Nation.webp", caption: "HNT26 Full Build Custom Nation" },
      { src: "/images/brands/mdt/hnt26/HNT26-cutom-nation-chassis.webp", caption: "HNT26-cutom-nation-chassis" },
      { src: "/images/brands/mdt/hnt26/HNT26_106129-BCF_5.webp", caption: "HNT26_106129-BCF_5" },
      { src: "/images/brands/mdt/hnt26/HNT26_106129-BCF_6.webp", caption: "HNT26_106129-BCF_6" },
      { src: "/images/brands/mdt/hnt26/HNT26_106129-BCF_8.webp", caption: "HNT26_106129-BCF_8" },
      { src: "/images/brands/mdt/hnt26/HNT26-CKG_Folding-ARCA.webp", caption: "HNT26-CKG_Folding-ARCA" },
    ],
    films: [
      { title: "HNT26", url: "https://youtu.be/CTyEpqMZ7Nc" },
      { title: "HNT26", url: "https://youtu.be/S0AP9UAnvJI" },
    ],
  },
  {
    id: "timbr",
    slug: "mdt-timbr-core",
    name: "TIMBR CORE",
    heroImage: "/images/brands/mdt/timbr/TIMBRCore-Walnut-Side.webp",
    heroAlt: "TIMBR CORE",
    cartImage: "/images/brands/mdt/timbr/TIMBRCore-Walnut-Side.webp",
    quoteHref: "/customise?lock=mdt&product=timbr",
    features: [
      { caption: "22 degree grip angle", src: "/images/brands/mdt/timbr/22-degree-grip-angle.avif" },
      { caption: "Aluminium Micro-Chassis", src: "/images/brands/mdt/timbr/Aluminium-Micro-Chassis.avif" },
      { caption: "Compatible with AICS Magazines", src: "/images/brands/mdt/timbr/Compatible-with-AICS-Magazines.avif" },
      { caption: "Dual Back and Forend Sling Studs", src: "/images/brands/mdt/timbr/Dual-Back-and-Forend-Sling-Studs.avif" },
    ],
    specs: [
      {
        title: "Materials / finish",
        lines: ["Clear coated black walnut. Clear coated laminate birch. Aluminum micro-chassis."],
      },
      {
        title: "Weight",
        lines: [
          "Without bottom metal: 2.6 lbs.",
          "With MDT CORE Bottom Metal: 2.83 lbs.",
          "With MDT Hunting Bottom Metal: 2.81 lbs.",
          "With MDT Precision Bottom Metal: 2.92 lbs.",
        ],
      },
      {
        title: "Length of pull",
        lines: ['1" via 1/4" spacers.', '13.6"–14.6", shortest to longest.'],
      },
      {
        title: "Magazine compatibility",
        lines: ["AICS magazine compatible using an MDT CORE bottom metal."],
      },
      { title: "Overall length", lines: ['32.6"'] },
      { title: "Forend length", lines: ['11"'] },
    ],
    included: [],
    lifestyle: [
      { src: "/images/brands/mdt/timbr/TIMBRCore-Walnut-Side.webp", caption: "TIMBRCore Walnut Side" },
      { src: "/images/brands/mdt/timbr/TIMBRCore-Walnut-Back-Right.webp", caption: "TIMBRCore Walnut Back Right" },
      { src: "/images/brands/mdt/timbr/TIMBRCore-Walnut-Forend.webp", caption: "TIMBRCore Walnut Forend" },
      { src: "/images/brands/mdt/timbr/TIMBRCore-Walnut-Grip.webp", caption: "TIMBRCore Walnut Grip" },
      { src: "/images/brands/mdt/timbr/TIMBRCore-Buttstock-Walnut.webp", caption: "TIMBRCore Buttstock Walnut" },
      { src: "/images/brands/mdt/timbr/TIMBRCore-Charcoal.webp", caption: "TIMBRCore Charcoal" },
      { src: "/images/brands/mdt/timbr/TIMBRCore-Charcoal-Trigger-Guard.webp", caption: "TIMBRCore Charcoal Trigger Guard" },
      { src: "/images/brands/mdt/timbr/TIMBRCore-Buttpad-Charcoal.webp", caption: "TIMBRCore Buttpad Charcoal" },
    ],
    films: [
      { title: "TIMBR CORE", url: "https://youtu.be/qvWYGEMoTkY" },
      { title: "TIMBR CORE", url: "https://youtu.be/OJZJRR9jM4w" },
    ],
  },
];



/** Chassis chooser band — Drive lifestyle / field photos (not white cutout product trio). */
export const mdtChassisChooser: { src: string; caption: string; href: string }[] = [
  { src: "/images/brands/mdt/drt/DRT-Lifestyle.webp", caption: "DRT Chassis System", href: "#drt" },
  { src: "/images/brands/mdt/acc-elite/ACC-Elite-Action.webp", caption: "ACC Elite", href: "#acc-elite" },
  { src: "/images/brands/mdt/acc-premier/ACCPremierGEN2_11.webp", caption: "ACC Premier GEN2", href: "#acc-premier-gen2" },
];

/** Srcs reserved by chassis chooser — product lifestyle must not repeat these in-view. */
export const mdtChassisChooserSrcs = new Set(mdtChassisChooser.map((item) => item.src));

export const mdtProductById = Object.fromEntries(mdtProducts.map((p) => [p.id, p]));
