import type { HouseImg } from "@/components/house-blocks";

/**
 * HST Mechanik page — layout from the Figma draft "HST Mechanik • Desktop" (node 306:306, ARC template);
 * copy from Jonathan's HST brief, 10 Oct 2026, with the typo fixes he approved. Hero lines stay as in Figma.
 *
 * Images: Jonathan's HST Drive folder (10 Oct 2026), cropped square for tiles; white-backed shots
 * whitened to pure white so they sit flush on white panels (no "sticker" edges).
 */

const HST = "/images/brand-photography/hst-mechanik";

export const HST_SLUG = "hst-mechanik";

export const hstPage = {
  hero: {
    country: "Germany",
    title: "HST Mechanik",
    tagline: "We don’t just talk about precision — we deliver it.",
    cta: { label: "Build with an HST action", href: "/customise" },
    image: { src: `${HST}/hst-field-hero-custom-nation.jpg`, alt: "Shooter behind an HST-actioned rifle" } satisfies HouseImg,
  },

  overview: {
    logo: { src: "/images/brands/hst-mechanik.png", alt: "HST Mechanik", width: 120, height: 40 },
    heading: "HAHN SYSTEMS AND\nTECHNOLOGY",
    paragraphs: [
      "Your search for uncompromising quality in hunting and shooting sports ends here.",
      "As a weapons manufacturer that handles development, design, and manufacturing, we are setting new standards and shaking up the market.",
      "We don't just talk about precision - we deliver it. Challenge us.",
    ],
  },

  a30: {
    id: "a30",
    heading: "A30",
    intro:
      "The A30 marks the first milestone in the German-speaking world for custom actions. Whether you are a sport shooter or a hunter, the A30 provides a solid foundation for your endeavors.",
    tabs: [
      {
        label: "Specifications",
        body: [
          '• Rem. 700 Footprint (1.35" Multi Flat)',
          "• 60° opening angle (bolt throw)",
          "• Weight 880 grams",
          '• Integral Recoil Lug (recoil lug) - thickness: 6.35 mm / 0.25"',
          "• Integral Picatinny Rail (1913 MIL-Spec) with 20 MOA forward tilt",
          "• Plasma nitrided surfaces for maximum durability",
          "• PVD coating (DLC) for optimum sliding properties and corrosion protection",
          "• Lock Time 1.6 ms (nominal)",
          "• Ignition energy adjustable - particularly important when using high-quality ignition caps",
          "• Material: 1.6582+QT / AISI 4340 prehardened",
          '• Headspace guaranteed ±0.025 mm / ±0.001"',
          '• Barrel thread: 1.1/16"-16 UN with centering via interference fit',
          "• Wire EDM'ed Race Ways",
          "• Gas nitrided surfaces on all small parts",
          "• Extractor & Ejector (plunger ejector)",
          "• Bolt handle made of 7000 series aluminum - black hard anodized (50 µm)",
          "• AICS Magazine compatible",
          "• Extended Magazine Cutout",
          "• Bolt Handle (5/16-24 UNF thread)",
        ].join("\n"),
      },
      {
        label: "Manufacturing",
        body: [
          "All A30 components are manufactured in-house using our own machinery. We rely on state-of-the-art 5-axis machining centers and innovative machining strategies, and maintain minimal tolerances thanks to closed-loop processes.",
          "The raw material for every A30 comes from European steel manufacturers, and we process all parts in a hardened state. This allows us to ensure that no hardening distortion occurs and that the parts correspond exactly to the desired final state.",
          "After machining, plasma nitriding uses nitrogen diffusion to increase the hardness of the surface—precisely where hardness is needed. This step ensures maximum wear protection and serves to support the PVD coating. In the case of the A30, an approx. 3µm thick DLC coating is applied to the components. This reduces the coefficient of friction and ensures optimum corrosion protection.",
        ].join("\n\n"),
      },
    ],
    main: { src: `${HST}/hst-a30-white-custom-nation.jpg`, alt: "HST A30 action" } satisfies HouseImg,
    tiles: [
      { src: `${HST}/hst-precision-manufacturing-custom-nation.jpg`, alt: "5-axis machining of an HST receiver" },
      { src: `${HST}/hst-wire-edm-raceways-custom-nation.jpg`, alt: "Wire EDM cutting the A30 raceways" },
      { src: `${HST}/hst-plasma-nitriding-custom-nation.jpg`, alt: "Plasma nitrided A30 receiver" },
      { src: `${HST}/hst-a30-rail-custom-nation.jpg`, alt: "HST A30 integral rail" },
    ] satisfies HouseImg[],
  },

  a30s: {
    id: "a30s",
    heading: "A30S",
    intro:
      "Continuing the journey...\n\nA small letter with a big impact. The A30s is a special model based on the A30 and lives up to its name.\n\nWith this short action, we are taking on all the established industry giants. HST is here to ensure German Engineering continues its legacy into the precision manufacturing arena.",
    tabs: [
      {
        label: "Specifications",
        body: [
          "Whilst they are the same in function there are key differences between the A30 and A30S:",
          [
            "Available in three different bolt face sizes:",
            '• .384" - Caliber such as .223 Remington',
            '• .470" - calibers such as 6.5 Creedmoor and .308 Winchester',
            '• .540" - calibers such as 6.5 PRC',
          ].join("\n"),
          [
            "Incredibly smooth repeating due to:",
            "• optimized geometry at the closure",
            "• Significantly more complex pretreatment processes for PVD coating",
            "• 2-stage Ejector (plunger ejector)",
          ].join("\n"),
          [
            "Additional Coatings",
            "• Receiver in DLC (anthracite) and bolt in TiN (titanium nitride) (gold)",
            "• Even more optimized layer adhesion of PVD coatings",
          ].join("\n"),
        ].join("\n\n"),
      },
      {
        label: "Manufacturing",
        body: [
          "All parts of the A30s are manufactured in-house using our own machinery. We rely on state-of-the-art 5-axis machining centers and innovative machining strategies, and maintain minimal tolerances thanks to closed-loop processes.",
          "The raw material for every A30s comes from European steel manufacturers, and we process all parts in a hardened state. This allows us to ensure that no hardening distortion occurs and that the parts correspond exactly to the desired final state.",
          "After machining, plasma nitriding uses nitrogen diffusion to increase the hardness of the surface—precisely where hardness is needed. This step ensures maximum wear protection and serves to support the PVD coating. In the case of the A30s, depending on the variant, an approx. 3µm thick DLC or TiN layer is applied to the components. This reduces the coefficient of friction and ensures optimum corrosion protection.",
        ].join("\n\n"),
      },
    ],
    main: { src: `${HST}/hst-a30s-white-custom-nation.jpg`, alt: "HST A30S action with gold TiN bolt" } satisfies HouseImg,
    tiles: [
      { src: `${HST}/hst-a30s-hand-custom-nation.jpg`, alt: "HST A30S in hand" },
      { src: `${HST}/hst-a30s-inspection-custom-nation.jpg`, alt: "Inspecting the A30S TiN-coated bolt" },
      { src: `${HST}/hst-precision-extractor-custom-nation.jpg`, alt: "A30S bolt with precision extractor" },
      { src: `${HST}/hst-precision-engineered-custom-nation.jpg`, alt: "HST machinist at work" },
    ] satisfies HouseImg[],
    ctas: [
      { label: "Build with A30S", href: "/customise", tone: "sage" },
      { label: "Current Specials", href: "/specials", tone: "outline" },
    ] as const,
  },

  barreled: {
    id: "barreled-actions",
    heading: "BARRELED ACTIONS",
    intro:
      "When it comes to recommendations we have listed not just our most popular builds but the exact specifications used by active professional shooters and hunters across Europe and our international dealer network. Using this data we have designed what we believe is the perfect barrel to complement your HST action.\n\nOur barreled actions are supplied as a system with Barrel CIP Proof.",
    photo: { src: `${HST}/hst-barreled-action-custom-nation.jpg`, alt: "HST barreled action", fit: "contain" } satisfies HouseImg,
    tiles: [
      { src: `${HST}/hst-barrel-breach-custom-nation.jpg`, alt: "Sectioned barrel breach with chambered round", fit: "contain" },
      { src: `${HST}/hst-barrel-inspection-custom-nation.jpg`, alt: "Barrel bore inspection" },
      { src: `${HST}/hst-lothar-walther-barrels-custom-nation.jpg`, alt: "Lothar Walther barrel blanks", fit: "contain" },
    ] satisfies HouseImg[],
    barrels: { src: `${HST}/hst-lothar-walther-barrels-2-custom-nation.jpg`, alt: "Lothar Walther barrel blanks, hand inspected and fitted by HST" } satisfies HouseImg,
    diagram: { src: `${HST}/hst-barrel-contour-diagram.jpg`, alt: "HST barrel contour diagram", fit: "contain" } satisfies HouseImg,
    lead: "HST recommends Lothar Walther who remain the preferred choice for shooters across Europe. We hand inspect, polish and fit the HST A30 or A30s perfectly.",
    groups: [
      {
        title: "PRS | NRL",
        contours: [
          {
            name: '28" BULL (~3.7 kg)',
            nickname: "The beater",
            text: "Whenever the goal is to achieve as much weight as possible (e.g., in PRS) or when minimal running vibrations are desired.",
          },
          {
            name: '26" M24/MTU mix (~2.9 kg)',
            nickname: "The solid one",
            text: "For anyone who shoots long distances competitively, wants a fairly heavy barrel, but doesn't really like the heavy Palma contour.",
          },
        ],
      },
      {
        title: "OLD SCHOOL ALL ROUNDER",
        contours: [
          {
            name: '26" Heavy Palma (~2.4 kg)',
            nickname: "The classic",
            text: "Excellent balance between weight and achievable precision. Widely used in sports, visually rather old-school - but by no means unattractive.",
          },
        ],
      },
      {
        title: "PERFECT HUNTING COMPANION",
        contours: [
          {
            name: '22" Medium Weight Varmint (~2.0 kg)',
            nickname: "The Wolf in Sheep's Clothing",
            text: "Incredible accuracy, despite its short length. We always say that this is the ideal choice for hunters who want significantly greater accuracy without sacrificing maneuverability.",
            note: "Note: Compared to many Contours from traditional hunting rifle manufacturers, this model is still bulkier and paired with a carbon fiber stock you have the ultimate hunting set-up.",
          },
        ],
      },
    ],
  },

  /** Quote form kept from the previous HST page. */
  quoteModels: ["A30", "A30S", "A30 barreled action", "A30S barreled action"],
};
