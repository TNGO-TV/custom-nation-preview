import type { HouseImg } from "@/components/house-blocks";

/**
 * American Rifle Company page — copy verbatim from Jonathan's Figma master
 * "ARC • Desktop" (file YvT9CpFZxa1eXdwHxzrvtS, node 10:2), 10 Oct 2026.
 *
 * Image slots: provisional picks from photography already on the site.
 * The image pass swaps in full-resolution files from Drive; src: null keeps an empty slot.
 */

const ARC = "/images/arc";

export const ARC_SLUG = "american-rifle-company";

export const arcPage = {
  hero: {
    country: "United States",
    title: "American Rifle Company",
    tagline: "Dispatching the competition.",
    cta: { label: "Build with an ARC action", href: "/customise?lock=american-rifle-company" },
    image: { src: "/images/brand-heroes/american-rifle-company.jpeg", alt: "American Rifle Company rifle in the field" } satisfies HouseImg,
  },

  overview: {
    logo: { src: "/images/arc/american-rifle-company-logo-black.png", alt: "American Rifle Company", width: 500, height: 42 },
    heading: "DEFINING THE\nAMERICAN DREAM",
    paragraphs: [
      "American Rifle Company's mission is offering a means for securing your right to life, liberty, and the pursuit of happiness. To that end, we seek truth about technical fundamentals from which we engineer high performance and reliable quality products.",
    ],
    origin: "Made in Mukilteo, WA, USA",
  },

  xylo: {
    id: "xylo",
    heading: "XYLO Chassis",
    intro: [
      "The Custom Nation is very excited that our vision for the American Rifle Company brand is coming to life, slowly but surely. The XYLO Chassis is not just eye catching, it is packed full of features from their internal level to the ultimate adjustibility that provides shooters a level of comfort not seen in any other chassis on the market.",
      "When you see the detail in this chassis it is striking to comprehend that it is machined from a single piece of 7075 aluminum for exceptional strength. The walnut grip just adds a touch of class and ultimate comfort.",
    ],
    tabs: [
      {
        label: "General Info",
        body: [
          "• Machined from a single piece of 7075 aluminum for exceptional strength",
          "• Short action chassis weighs 4.6 pounds",
          "• Long action chassis weighs 4.7 pounds",
          "• Aluminum bag rider is included",
        ].join("\n"),
      },
      {
        label: "Compatibility",
        body: [
          "• All American Rifle Company actions, Remington M700 actions and clones",
          '• Short action chassis takes AICS magazines | Long action takes 3.850" (CIP) length mags',
          '• Clearance for up to 1.25" diameter straight barrel',
          "• Max weight is about 10.4 pounds with full weight kit",
        ].join("\n"),
      },
    ],
    /** Close-ups only. The full-rifle banner stays off this column. */
    main: { src: `${ARC}/xylo-chassis.png`, alt: "XYLO chassis, machined from one piece of 7075", fit: "cover" } satisfies HouseImg,
    tiles: [
      { src: `${ARC}/xylo-chassis-level.png`, alt: "XYLO bubble level", fit: "cover" },
      { src: `${ARC}/xylo-chassis-walnut-grip.png`, alt: "XYLO walnut grip", fit: "cover" },
      { src: null, alt: "XYLO folding stock hinge" },
    ] satisfies HouseImg[],
  },

  cdg: {
    id: "coup-de-grace",
    heading: "Coup De Grâce",
    intro: [
      "Whether it puts competitors out of their misery or puts an end to the confusion resulting from the myriad of other bolt actions with little or nothing to distinguish one from the other, American Rifle Company's Coup De Grâce is certainly worthy of its name.",
      "The Coup De Grâce does more with less and looks great doing it with its beautiful and simplified design. The bolt assembly is composed of only sixteen parts, but can function with as few as twelve, of which two are springs and one is a pin. The entire bolt, even the striker assembly, can be disassembled in the field without the use of tools.",
    ],
    tabs: [
      {
        label: "Receiver",
        body: [
          "• Remington 700 footprint",
          '• .1875" thick Integral recoil lug',
          "• Integral 20 or 30 MOA Picatinny rail",
          '• Center of bore to top of Picatinny rail 1.036"',
          "• AIAW optimized - no mag latch modifications necessary (short action)",
          "• AICS compatible with optional forward hard stop piece (short action)",
          '• AICS 3.850"/CIP magazine compatibility (long action)',
          "• DLC coated",
        ].join("\n"),
      },
      {
        label: "Bolt",
        body: [
          "• Tool-less bolt assembly",
          '• 3 lug interchangeable floating bolt heads 0.378" to 0.588"',
          "• 70° bolt rotation",
          "• Controlled-round-feed extractor with ability to push/single feed",
          "• Pivoting handle primary extraction",
          "• Fixed handle option for conventional cam extraction",
          "• Dual cocking cams",
          "• Toroidal bolt-lug bearing surfaces",
          "• Standard 5/16-24 UNF 2A bolt knob thread",
          "• Black nitride finish",
        ].join("\n"),
      },
    ],
    /** The Bolt Face tab has no copy in Figma; it shows the bolt face dimension drawing already on the site. */
    boltFace: { src: `${ARC}/arc-bolt-face-dimensions-white.png`, alt: "Coup De Grâce bolt face dimensions", fit: "contain" } satisfies HouseImg,
    main: { src: `${ARC}/coup-de-grace-bolt-action.webp`, alt: "ARC Coup De Grâce bolt action" } satisfies HouseImg,
    tiles: [
      { src: `${ARC}/coup-de-grace-render-a.png`, alt: "Coup De Grâce render" },
      { src: `${ARC}/coup-de-grace-render-b.png`, alt: "Coup De Grâce render" },
      { src: `${ARC}/coup-de-grace-render-c.png`, alt: "Coup De Grâce render" },
      { src: `${ARC}/coup-de-grace-render-e.png`, alt: "Coup De Grâce render" },
    ] satisfies HouseImg[],
    ctas: [
      { label: "Build with CDG", href: "/customise?lock=american-rifle-company", tone: "sage" },
      { label: "Current Specials", href: "/specials", tone: "outline" },
    ] as const,
  },

  hotspots: ["american-rifle-company-hotspot"],

  /** Figma has placeholders here; the hero already uses the XYLO field photo, so these wait for the image pass. */
  field: [
    { src: null, alt: "American Rifle Company in the field" },
    { src: null, alt: "American Rifle Company in the field" },
    { src: null, alt: "American Rifle Company in the field" },
  ] satisfies HouseImg[],
};
