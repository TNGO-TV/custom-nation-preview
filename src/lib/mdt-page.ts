import type { HouseImg } from "@/components/house-blocks";

/**
 * MDT page — copy verbatim from Jonathan's Figma master
 * "MDT • Desktop — DESIGN COMPLETE" (file YvT9CpFZxa1eXdwHxzrvtS, node 106:26), 10 Oct 2026.
 * Tab copy comes from the spec-tab component variants in the same file.
 *
 * Image slots: provisional picks from photography already on the site.
 * The image pass swaps in full-resolution files from Drive; src: null keeps an empty slot.
 */

const M = "/images/brands/mdt";
const F = `${M}/features`;

export type MdtVideo = { id: string; title: string; shape?: "wide" | "tall" };

export type MdtTab = { label: string; body: string; images?: { title?: string; text?: string; img: HouseImg }[] };

export type MdtBlock = {
  id: string;
  /** "drt": tiles + diagram sit in a dark band; "elite": tile row then dark band with films; "hunt": all on white */
  layout: "drt" | "elite" | "hunt";
  heading: string;
  intro: string;
  slides: HouseImg[];
  loops?: HouseImg[];
  diagram?: HouseImg;
  tiles: HouseImg[];
  tabs: MdtTab[];
  videos: MdtVideo[];
};

export const MDT_SLUG = "mdt";

export const mdtHeroBlock = {
  country: "CANADA",
  title: "MDT",
  tagline: "YOUR BEST SHOT.",
  cta: { label: "Build with MDT", href: "/customise?lock=mdt" },
  image: { src: `${M}/root/MDT-Hero-One.jpg`, alt: "MDT chassis rifle in the field" } satisfies HouseImg,
};

export const mdtOverview = {
  logo: { src: `${M}/root/MDT-Logo.png`, alt: "MDT", width: 136, height: 50 },
  heading: "A PASSION FOR\nPRECISION & INNOVATION",
  paragraphs: [
    "Our engineers verified every function and feature based on the input from competitive shooters. The end result was a game changing product called the TAC21 that continues to perform at the range, in the field and in competitions around the world.",
    "Today, MDT chassis, magazines and accessories are still developed the same way.",
    "We collaborate, question and verify our concepts with precision shooters from around the globe to ensure that every MDT product is designed with the same single purpose: to provide our customers with the absolute best product possible.",
  ],
};

const img = (src: string | null, alt: string, extra: Partial<HouseImg> = {}): HouseImg => ({ src, alt, ...extra });

export const mdtDrt: MdtBlock = {
  id: "drt",
  layout: "drt",
  heading: "DRT Chassis",
  intro:
    "Dead Right There. That's the only outcome you're hunting for tonight.\n\nNo wind. No distractions. Just the cold, dark night and the faint shape of a hog working the fence line two hundred yards out, its signature ghosting through your thermal. You've been sitting on this field for three hours, and your legs are stiff, but the rifle at your feet hasn't asked anything of you all night.\n\nGet closer, and the ground turns to broken pasture and deadfall. A heavy rig punishes you here, every extra pound another reason to second guess the stalk. The DRT doesn't. Magnesium construction keeps it light for the walk in, then locks down hard the second you settle into position. Fold it for the fence line crossing. Drop into a tripod when the shot presents itself.\n\nBehind the glass, the white heat washes in and everything else drops away. No noise. No stiff knees. Just the reticle and the shape moving through your scope. The DRT's NV bridge keeps your clip on running true to that reticle, so the crosshair and the signature are always tracking on the same spot. There's no guessing here. You settle the shot, and you send it.\n\nDead Right There. Every time",
  slides: [
    img(`${M}/drt/DRT-Hero-One.jpg`, "MDT DRT chassis"),
    img(`${M}/drt/DRT-Lifestyle.webp`, "MDT DRT chassis in the field"),
    img(`${M}/drt/DRT-Lifestyle-2.webp`, "MDT DRT chassis and carbon fibre grip on a plate carrier"),
    img(`${M}/drt/DRT-Lifestyle-3.webp`, "Shooter behind a suppressed MDT DRT rifle with a night-vision clip-on"),
    img(`${M}/drt/DRT-Lifestyle-4.webp`, "Hunter moving through long grass with an MDT DRT rifle"),
  ],
  loops: [
    img(`${F}/drt/13-adjustable-length-of-pull.jpg`, "DRT adjustable length of pull", { video: "/videos/mdt/drt/drt-adjustable-length-of-pull.webm" }),
    img(`${F}/drt/10-integral-adjustable-cheekpiece.jpg`, "DRT adjustable cheek piece", { video: "/videos/mdt/drt/drt-adjustable-cheek-piece.webm" }),
    img(`${F}/drt/02-integrated-adjustable-friction-folder.jpg`, "DRT folding stock", { video: "/videos/mdt/drt/drt-folding-stock.webm" }),
  ],
  diagram: img(`${M}/root/drt-scope-nv.jpg`, "DRT 20 MOA scope base and 20 MOA NV bridge alignment", { fit: "contain" }),
  tiles: [
    img(`${F}/drt/01-skeletonized-magnesium-chassis-buttstock.jpg`, "Skeletonized magnesium chassis and buttstock"),
    img(`${F}/drt/03-skeletonized-20-moa-nv-bridge.jpg`, "Skeletonized 20 MOA NV bridge"),
    img(`${F}/drt/12-multifunction-arca-rail-with-arcalock-rrs-lock.jpg`, "Multifunction ARCA rail"),
    img(`${F}/drt/04-integrated-barricade-stop.jpg`, "Integrated barricade stop"),
    img(`${F}/drt/15-m-lok-compatible-forend.jpg`, "M-LOK compatible forend"),
    img(`${F}/drt/11-textured-adjustable-carbon-fiber-vertical-grip.jpg`, "Carbon fiber vertical grip"),
  ],
  tabs: [
    {
      label: "FEATURES",
      body: "NIGHT HUNTING PREPARED\n\nThe full length 20 MOA NV bridge keeps your clip on locked in true alignment with your riflescope. A rigid forend and bridge system keep that alignment from wandering under pressure, so your sight picture stays clean and your zero stays consistent in the dark.\n\nMORE GROUND, MORE OPPORTUNITY\n\nA heavy chassis wears on you long before the shot ever presents itself, and tired muscles mean an elevated heart rate, shakier hold, and a harder time settling the crosshair right when it counts. Magnesium construction holds the whole system to 3.2 lbs without giving up the strength you need behind the glass, so you're steady and settled when the moment finally comes, not gassed from the walk in.\n\nZERO ONCE.\n\nMagnesium structure, an aluminum ARCA rail and NV bridge reinforce the forend against the flex that causes point of impact shift. Loaded on a bipod, braced on a tripod, or shooting off a bag, the zero holds.\n\nACCESSORIES READY\n\nA bolted on ARCA rail, M-LOK mounting points, and offset Picatinny rail give your tripod, rangefinder, and IR laser their own dedicated space. Nothing fights for room when it's time to move fast.",
    },
    {
      label: "SPECIFICATIONS",
      body: 'MATERIAL / FINISH\n\nMagnesium (Chassis Body & Buttstock)\nAluminum (NV Bridge & ARCA Rail)\nTitanium (LOP Pins, LOP Clamp, Action Screws)\nCarbon Fiber (Grip)\n\nDIMENSIONS\n33.7” x 1.99” x 7.33”\n\nLength of Pull Adjustment (LOP)\n\n2.25" LOP Adjustment\nMIN: 12" (305mm)\nMAX: 14.25" (362mm)\n1.15" Cheekriser Height Adjustment\n\nMAX BARREL DIAMETER\n\nAllows up to 1.25" straight contour Barrels\n(With included NV Bridge Spacer Kit)',
    },
    {
      label: "WHAT’S IN THE BOX",
      body: "• DRT Chassis System\n• Magnesium Chassis Base With Integrated Folding Buttstock\n• Carbon Fiber Vertical Grip GEN2\n• Aluminum ARCA Rail\n• Aluminum Offset Picatinny Rail\n• Adjustable M-LOK Thumb Rest\n• LOP Adjustment Knob\n• x4 Magwell Dowels\n• Grip Tape",
    },
  ],
  videos: [],
};

export const mdtElite: MdtBlock = {
  id: "acc-elite",
  layout: "elite",
  heading: "ACC Elite Chassis",
  intro:
    "BUILT TO WIN\n\nThe ACC Elite is built for winning matches. Used by thousands of competitors worldwide, it’s the #1 chassis in the PRS, backed by countless podium finishes. A full-length ARCA forend, tunable weight system, and fully adjustable ergonomics give competitors the balance, stability, and control needed to run stages efficiently and make consistent hits under pressure.\n\nA PROVEN PLATFORM TRUSTED BY CHAMPIONS!",
  slides: [
    img(`${M}/acc-elite/ACC-Elite-Full-Rifle.webp`, "MDT ACC Elite chassis, full rifle"),
    img(`${M}/acc-elite/ACC-Elite-Black.webp`, "MDT ACC Elite chassis, black"),
    img(`${M}/acc-elite/ACC-Elite-FDE.webp`, "MDT ACC Elite chassis, FDE"),
    img(`${M}/acc-elite/ACC-Elite-Blue.webp`, "MDT ACC Elite chassis, blue"),
  ],
  tiles: [
    img(`${F}/acc-elite/01-adjustable-m-lok-thumb-rest-on-both-sides.jpg`, "Adjustable M-LOK thumb rest"),
    img(`${F}/acc-elite/02-full-length-arca-forend-with-m-lok-slots.jpg`, "Full-length ARCA forend"),
    img(`${F}/acc-elite/08-connector-bar-for-increased-stability-rigidity.jpg`, "Connector bar"),
    img(`${F}/acc-elite/06-ambidesxtrous-adjustable-mag-latch.jpg`, "Ambidextrous adjustable mag latch"),
    img(`${F}/acc-elite/04-integrated-wide-agressive-barricade-stop.jpg`, "Integrated barricade stop"),
    img(`${F}/acc-elite/16-space-for-optional-dowels-for-tighter-magazine-fit.jpg`, "Magazine well"),
  ],
  tabs: [
    {
      label: "FEATURES",
      body: "GET ON TARGET, FAST\n\nThe ACC Elite gives you the balance and recoil control to settle fast and stay locked in. Using MDT Weights, you can build a perfectly balanced rifle that naturally settles under recoil and stays on target. It's the kind of stability that buys you time and points.\n\nAN EXTENSION OF YOU\n\nVarious adjustments via the grip and buttstock enable you to fine-tune the chassis to fit you perfectly.\n\nThe SRS-X Elite buttstock gives you fast, toolless cheek rest height, back, and front adjustments, as well as length-of-pull (LOP) and buttpad height, positioning you naturally behind your rifle every time.\n\nThe Vertical Grip - Elite's back, front, and angle adjustments, paired with the adjustable M-LOK thumb rest let you achieve natural, comfortable, and tailored hand placement.\n\nNO FLEX. NO SHIFT. NO DOUBT\n\nThe ACC Elite gives you a platform that stays rigid under pressure. The strengthened forend, solid center base, and connector bar linking the grip to the buttstock create a chassis that does not twist or bend under recoil or when you load into a prop. The underside grip tape helps the rifle dig into barricades and bags, giving you a stable hold from the first shot to the last.",
    },
    {
      label: "SPECIFICATIONS",
      body: 'MATERIALS & FINISH\nHard anodized 6061 aluminum with Cerakote finish\n\nLENGTH OF PULL (LOP)\n12.25" - 14.75" with included buttstock\n\nWEIGHT\n6.10 lbs\n\nMAGAZINE COMPATIBLITY\nAICS magazines\n\nBUTTSTOCK INTERFACE\nXTN Interface - Buttstock included\n\nMAX BARREL DIAMETER\n1.350"',
      images: [{ img: img(`${M}/acc-elite/ACC-Elite-Dimensions-Diagram.avif`, "ACC Elite dimensions diagram", { fit: "contain" }) }],
    },
    {
      label: "WHAT’S IN THE BOX",
      body: "• MDT ACC Elite Chassis Base\n• MDT SRS-X Elite Buttstock\n• MDT Vertical Grip Elite W/ Connector Bar\n• MDT M-LOK Adjustable Thumb Rest (x2)",
    },
  ],
  videos: [
    { id: "EebBoyFGh2g", title: "MDT ACC Elite" },
    { id: "qQYg68ZPs9Y", title: "MDT ACC Elite in depth look" },
  ],
};

export const mdtPremier: MdtBlock = {
  id: "acc-premier",
  layout: "elite",
  heading: "ACC Premier GEN2",
  intro:
    'An all round refresh to the industry defining ACC Premier. The ACC Premier GEN2 borrows improvements made with the ACC Elite, such as the taller integrated barricade stop, thicker and more rigid forend, and drilled holes along the top of the fore end to take advantage of our NV and Control Bridge system. Rimfire competition shooting is on the rise, so we made the fore end a compact 15" long to better accommodate a wider variety of barrel sizes.\n\nAn evolution of competitive shooting, the MDT ACC Premier GEN2 Chassis System offers superior precision, stability, rigidity, and customization, ensuring you have the edge needed to excel in every match.',
  slides: [
    img(`${M}/acc-premier/ACCPremierGEN2_01.webp`, "MDT ACC Premier GEN2 chassis"),
    img(`${M}/acc-premier/ACCPremierGEN2_Folding-Buttstock_FDE_1.webp`, "ACC Premier GEN2 with folding buttstock, FDE"),
    img(`${M}/acc-premier/ACCPremierGEN2_Folding-Buttstock_CCG_1.webp`, "ACC Premier GEN2 with folding buttstock"),
  ],
  tiles: [
    img(`${F}/acc-premier/01-compact-15-forend.jpg`, 'Compact 15" forend'),
    img(`${F}/acc-premier/03-wide-integrated-thumb-shelf.jpg`, "Wide integrated thumb shelf"),
    img(`${F}/acc-premier/04-full-length-integrated-arca-rail.jpg`, "Full-length ARCA rail"),
    img(`${F}/acc-premier/06-adjustable-premier-vertical-grip-included.jpg`, "Premier vertical grip"),
    img(`${F}/acc-premier/07-integrated-tall-barricade-stop.jpg`, "Integrated tall barricade stop"),
    img(`${F}/acc-premier/10-adjustable-srs-x-lite-buttstock-included.jpg`, "SRS-X Lite buttstock"),
  ],
  tabs: [
    {
      label: "FEATURES",
      body: 'SHORT BARREL COMPATIBLE\n\nFeatures a compact 15" forend, comfortably accommodating barrels starting at 17".\n\nDROP IN READY\n\nUpgrade your rifle with ease and hit the range in no time. Simply drop your action into place and tighten two screws. No need for complicated gunsmithing.\n\nFAST TARGET ACQUISITION\n\nBalancing your competition rifle is important for finding targets quickly and landing follow up shots. The MDT ACC Premier GEN2 is compatible with a variety of weights to help you achieve that perfect balance.\n\nTHE PERFECT FIT\n\nThe ability to finely tune your hand position, cheek weld, and length of pull provides a comfortable shooting experience tailored to you. A wide array of optional accessories that expand and enhance functionality are also available.',
    },
    {
      label: "SPECIFICATIONS",
      body: 'MATERIALS / FINISH\nHard anodized 6061 aluminum\nCerakote finish\n\nLENGTH OF PULL ADJUSTMENTS\n1" via 1/4" spacers\n12.32" - 13.32" - SRS-X Lite Buttstock\n12.5" - 13.5" - SRS-XF Premier Folding Buttstock\n\nWEIGHT\n4.8 lbs - System with SRS-X Lite Buttstock\n5.2 lbs - System SRS-XF Premier Folding Buttstock\n(Depending on rifle model and added weights)',
      images: [
        { img: img(`${M}/acc-premier/ACC-Premier-Non-Folding-Buttstock.avif`, "ACC Premier GEN2 dimensions with the SRS-X Lite buttstock", { fit: "contain" }) },
        { img: img(`${M}/acc-premier/ACC-Premier-Folding-Buttstock-Out.avif`, "ACC Premier GEN2 dimensions with the SRS-XF Premier folding buttstock, out", { fit: "contain" }) },
        { img: img(`${M}/acc-premier/ACC-Premier-Folding-Buttstock-Folded-In.avif`, "ACC Premier GEN2 dimensions with the SRS-XF Premier folding buttstock, folded", { fit: "contain" }) },
      ],
    },
    {
      label: "WHAT’S IN THE BOX",
      body: "• MDT ACC Premier GEN2 Base\n• SRS-X Lite Buttstock OR SRS-XF Premier Folding Buttstock\n• Premier Vertical Grip",
    },
  ],
  videos: [
    { id: "f0nRPu4lBdg", title: "MDT ACC Premier GEN2" },
    { id: "1t71VTChdOM", title: "MDT ACC Premier GEN2" },
  ],
};

const LSS = `${M}/lss`;

export const mdtLss = {
  id: "lss-gen3",
  heading: "LSS GEN 3",
  intro:
    "The LSS Gen 3 was launched by MDT at Shot Shot 2025 and in under 18 months has become one of the most popular chassis kits in the USA.\n\nThe Custom Nation will be building a number of full rifles using both the Tactical Kit and the Competitors Kit and we look forward to bringing these rifles that have been built on the quality of chassis MDT represents.\n\nThe Tactical Kit and Competitors Kit for the LSS Gen 3 remain the most popular models on the PRS circuit and below we introduce both of these options.",
  slides: [
    img(`${LSS}/LSS-GEN3-Competitor-white.jpeg`, "MDT LSS GEN 3 chassis"),
    img(`${LSS}/LSS-GEN3-Tactical-FDE.webp`, "MDT LSS GEN 3 Tactical Kit chassis in FDE"),
    img(`${LSS}/LSS-GEN3-Competitor_01.jpeg`, "MDT LSS GEN 3 chassis"),
    img(`${LSS}/LSS-GEN3-Tactical-Full-Tripod.webp`, "MDT LSS GEN 3 Tactical Kit rifle on a tripod"),
    img(`${LSS}/LSS-GEN3-Competitor_06.jpeg`, "MDT LSS GEN 3 chassis"),
  ],
  kits: [
    {
      id: "lss-tactical",
      heading: "The Tactical Kit",
      intro:
        "Need one rifle that can do it all? Start here. The MDT LSS GEN3 Tactical Kit is built around flexibility, reliability, and rugged performance. Whether it’s your go-to truck gun, your backcountry bolt rig, or something you just want to trick out at the range—this kit is your answer.\n\nSporting a similar AR-15 feel that you’re used to, with bolt-action precision. Fully capable, and fully upgradeable",
      build: img(`${LSS}/LSS-GEN3-Tactical-Full-Build.webp`, "MDT LSS GEN 3 Tactical Kit, full build"),
      points: [
        "A MODULAR MONSTER\n\nA pre configured kit built on the LSS GEN3 platform. That means you can swap parts down the line. New grip or forend? New stock for a different job? All doable.",
        "ROOM TO CUSTOMIZE\n\nThe Tactical Forend features M-LOK slots on all 5 faces. Mount a bipod, weights, a sling, a light, spare rounds whatever your mission calls for.",
        "BUILT FOR ANYTHING\n\nRugged reliability and endless flexibility. A build for tactical use, truck carry, or just want a build that can do a bit of everything this is the chassis system for the job.",
      ],
      tiles: [
        img(`${LSS}/LSS-GEN3-Tactical-1.avif`, "LSS GEN 3 Tactical Kit: fitting the barreled action"),
        img(`${LSS}/LSS-GEN3-Tactical-2.avif`, "LSS GEN 3 Tactical Kit: adjusting the SCS buttstock"),
        img(`${LSS}/LSS-GEN3-Tactical-3.avif`, "LSS GEN 3 Tactical Kit: SCS buttstock and cheek riser"),
        img(`${LSS}/LSS-GEN3-Tactical-4.avif`, "LSS GEN 3 Tactical Kit: Elite pistol grip and magazine well"),
      ],
    },
    {
      id: "lss-competitors",
      heading: "The Competitors Kit",
      intro:
        "If you're building a match rifle and want to skip the guesswork, this is it. The MDT LSS GEN3 Competitors Kit takes the most modular rifle chassis system on the market and dials it in for one thing: winning stages.\n\nNo picking parts. No mismatched accessories. Just a rock solid, competition ready rifle foundation—straight out of the box.",
      build: img(`${LSS}/LSS-GEN3-Competitor_07.jpeg`, "MDT LSS GEN 3 Competitors Kit, full build"),
      points: [
        "NO FLEX, NO GUESSWORK\n\nYou get the same rock-solid fitment and zero-retention the GEN3 is known for—with competition-ready parts already installed.",
        "SHOOT FAST, STAY STEADY\n\nThe flat, wide Competition Forend with an integrated ARCA rail makes running barricades feel automatic. Lock in a tripod, clamp your bipod, and go.",
        "PURPOSE-BUILT TO COMPETE\n\nEvery piece in this kit is selected for one thing: to give you a leg up in PRS, NRL, and precision competitions. It’s not just modular. It’s optimized.",
      ],
      tiles: [
        img(`${LSS}/LSS-GEN3-Competitor1.jpeg`, "LSS GEN 3 Competitors Kit detail"),
        img(`${LSS}/LSS-GEN3-Competitor3-white.jpeg`, "LSS GEN 3 Competitors Kit detail"),
        img(`${LSS}/LSS-GEN3-Competitor4-white.jpeg`, "LSS GEN 3 Competitors Kit detail"),
        img(`${LSS}/LSS-GEN3-Competitor_06.jpeg`, "LSS GEN 3 Competitors Kit detail"),
      ],
    },
  ],
  tabs: [
    {
      label: "SPECIFICATIONS",
      body: "",
      images: [
        {
          text: 'TACTICAL KIT\n\nMax barrel diameter 1.25" contour barrel\nForend length from recoil lug pocket 13.7"\nWeight 4.3 lbs\nMaterial / finish 6061 aluminum, Cerakote finish',
          img: img(`${LSS}/LSS-GEN3-Tactical-Dimensions.webp`, "LSS GEN 3 Tactical Kit dimension drawing", { fit: "contain" }),
        },
        {
          text: 'COMPETITORS KIT\n\nMax barrel diameter 1.25" straight diameter barrel\nForend length from recoil lug pocket 14.32"\nWeight 4.6 lbs (73.6 oz)\nMaterial 6061 aluminum, Cerakote finish',
          img: img(`${LSS}/LSS-GEN3-Competitor-Dimensions.webp`, "LSS GEN 3 Competitors Kit dimension drawing", { fit: "contain" }),
        },
      ],
    },
    {
      label: "WHAT’S IN THE KIT",
      body: "TACTICAL KIT\n\nLSS GEN3 Chassis Body. Trigger Guard. Carbine Buttstock Interface. Tactical Forend. Elite Pistol Grip. SCS Buttstock.\n\nCOMPETITORS KIT\n\nLSS GEN3 Chassis Body. Trigger Guard. Carbine Buttstock Interface. Competition Forend. Elite Vertical Grip. SRS-X Lite Buttstock.",
    },
  ] satisfies MdtTab[],
  videos: [
    { id: "m7hCc_gLIP8", title: "MDT LSS GEN 3 deep dive", shape: "wide" },
    { id: "pWVJJs5YPzU", title: "MDT LSS GEN 3", shape: "tall" },
    { id: "wWKl5b1iTZ4", title: "MDT LSS GEN 3", shape: "tall" },
  ] satisfies MdtVideo[],
};

export const mdtHnt26: MdtBlock = {
  id: "hnt26",
  layout: "hunt",
  heading: "HNT26 Chassis",
  intro:
    "The MDT HNT26 Chassis System is our first truly purpose built hunting rifle chassis. This rifle stock provides you with all of the usual benefits that you expect from a chassis system such as V-block bedding, LOP and comb adjustment, AICS magazine compatibility etc, but weighs in starting at a mere 26oz (for our standard fixed version).\n\nThe MDT HNT26 Chassis is constructed of a magnesium alloy rifle stock/base, with a carbon fiber forend, a carbon fiber pistol grip and a foam filled carbon fiber buttstock. With the increased number of hunters using ARCA tripods, we have included an option to choose a carbon fiber forend with an integral ARCA rail, as well as a foldable buttstock version for compact storage.\n\nWe truly value the feedback that you have given us over the years, and we are proud to bring the MDT HNT26 Chassis System to the market, knowing that this is a product that we have all worked on together to give you the ultimate hunting rifle experience!",
  slides: [
    img(`${M}/hnt26/HNT26-Full-Build-Custom-Nation.webp`, "MDT HNT26 chassis, full build"),
    img(`${M}/hnt26/HNT26-cutom-nation-chassis.webp`, "MDT HNT26 chassis"),
    img(`${M}/hnt26/HNT26_106129-BCF_5.webp`, "MDT HNT26 chassis"),
    img(`${M}/hnt26/HNT26_106129-BCF_6.webp`, "MDT HNT26 chassis"),
    img(`${M}/hnt26/HNT26_106129-BCF_8.webp`, "MDT HNT26 chassis"),
  ],
  tiles: [
    img(`${M}/hnt26/Vertical-Adjustable-Foam-Cheek-Riser.jpg`, "HNT26 vertical adjustable foam cheek riser"),
    img(`${M}/hnt26/AICS-Magazine-Compatible.avif`, "HNT26 AICS magazine compatible"),
    img(`${M}/hnt26/Carbon-Fiber-Pistol-Grip.avif`, "HNT26 carbon fiber pistol grip"),
    img(`${M}/hnt26/Foam-Filled-Carbon-Fiber-Buttstock.avif`, "HNT26 foam filled carbon fiber buttstock"),
  ],
  tabs: [
    {
      label: "FEATURES",
      body: 'LIGHTWEIGHT PLATFORM\n\nManufactured using magnesium and carbon fiber, two of the highest quality, and most lightweight materials around. The HNT26 Chassis total package weights in starting at just 26oz, with the folding and ARCA options going up to approx. 31oz.\n\nCOMFORT IN ALL CONDITIONS\n\nCarbon fiber touch points on the HNT26 Chassis System not only help with weight savings, but also remove the "cold to the touch" feeling that can be associated with some metal materials in extreme conditions.\n\nREDUCED FELT RECOIL\n\nThe foam filled carbon buttstock helps to dampen vibration and felt recoil, improving the steadiness of your follow up shots.\n\nSNAG FREE\n\nThe HNT26 rifle stock has been designed to drastically diminish snag points. From its smoother, less aggressive shape to the seamless integration of the magazine latch into the trigger guard, every part of this chassis system was truly designed with the hunter in mind.',
    },
    {
      label: "SPECIFICATIONS",
      body: 'WEIGHT\n26–31 oz, buttstock and forend dependent\n\nMATERIALS AND FINISH\nAZ61A magnesium alloy chassis base. Carbon fiber buttstock, forend, and grip\n\nLENGTH OF PULL\n12.5"–13.5"\n\nLENGTH\n29.8" buttstock deployed. 20.6" buttstock folded\n\nGRIP COMPATIBILITY\nMDT pistol grips, MDT vertical grips, AR-15 style grips\n\nMAGAZINE COMPATIBILITY\nAICS\n\nBUTTSTOCK INTERFACE\nXTN\n\nFOREND LENGTH\n11.9"\n\nMAX BARREL DIAMETER\n1.250"',
      images: [{ img: img(`${M}/hnt26/HNT26-Dimensions.avif`, "HNT26 chassis dimensions diagram", { fit: "contain" }) }],
    },
    {
      label: "WHAT’S IN THE BOX",
      body: "• HNT26 chassis\n• enclosed carbon fiber forend\n• carbon fiber pistol grip\n• four buttstock spacers\n• buttstock\n• action hardware\n• sling studs",
    },
  ],
  videos: [
    { id: "CTyEpqMZ7Nc", title: "How to install the MDT HNT26" },
    { id: "S0AP9UAnvJI", title: "MDT HNT26 hunting chassis" },
  ],
};

const T = `${M}/timbr`;

export const mdtTimbr: MdtBlock = {
  id: "timbr-core",
  layout: "hunt",
  heading: "TIMBR CORE",
  intro:
    "TRADITION REINFORCED\n\nThe MDT TIMBR CORE is what happens when you stop choosing between beauty and performance.\n\nCrafted from solid walnut and built around our proven aluminum micro chassis, it’s old world style with a modern backbone. The V-block bedding system locks your action into place with zero guesswork, no bedding, no gunsmith. Just torque it down and shoot. From whitetail woods to weekend ranges, TIMBR CORE rifle stock delivers the warmth of wood and the repeatability of metal.",
  slides: [
    img(`${T}/TIMBRCore-Walnut-Side.webp`, "MDT TIMBR CORE, walnut"),
    img(`${T}/TIMBRCore-Charcoal.webp`, "MDT TIMBR CORE, charcoal"),
    img(`${T}/TIMBRCore-Walnut-Back-Right.webp`, "MDT TIMBR CORE, walnut"),
    img(`${T}/TIMBRCore-Walnut-Forend.webp`, "MDT TIMBR CORE forend"),
    img(`${T}/TIMBRCore-Walnut-Grip.webp`, "MDT TIMBR CORE grip"),
    img(`${T}/TIMBRCore-Buttstock-Walnut.webp`, "MDT TIMBR CORE buttstock"),
  ],
  tiles: [
    img(`${T}/Aluminium-Micro-Chassis.avif`, "TIMBR CORE aluminum micro chassis"),
    img(`${T}/22-degree-grip-angle.avif`, "TIMBR CORE 22 degree grip angle"),
    img(`${T}/Compatible-with-AICS-Magazines.avif`, "TIMBR CORE AICS magazine compatible"),
    img(`${T}/Dual-Back-and-Forend-Sling-Studs.avif`, "TIMBR CORE sling studs"),
  ],
  tabs: [
    {
      label: "FEATURES",
      body: "READY TO RUN\n\nNo bedding required. No custom work needed. Drop in your action and bottom metal, torque the screws, and get to the range.\n\nUNIQUE TO YOU\n\nEvery TIMBR CORE is crafted from real natural wood, so the grain, color, and finish are 100% unique. This isn’t just a rifle stock, it’s your rifle stock.\n\nMODERN ACCURACY, CLASSIC FEEL\n\nInside that smooth walnut exterior is an aluminum micro chassis with V-block bedding. That means precise action fit, no flex, and repeatable groups, every time.\n\nTRADITIONAL IS UPGRADED\n\nErgonomic cues from our chassis systems, like refined grip angles, LOP spacers, and improved geometry, make the TIMBR CORE more comfortable to shoot, without losing the classic look and feel of a wood stock.\n\nSOAKS UP RECOIL\n\nWood naturally dampens felt recoil, giving you a dead stable shot. That means spotting your trace, staying on target, and making faster follow ups.",
    },
    {
      label: "SPECIFICATIONS",
      body: 'MATERIALS / FINISH\nClear coated black walnut. Clear coated laminate birch. Aluminum micro chassis.\n\nWEIGHT\nWithout bottom metal: 2.6 lbs.\nWith MDT CORE Bottom Metal: 2.83 lbs.\nWith MDT Hunting Bottom Metal: 2.81 lbs.\nWith MDT Precision Bottom Metal: 2.92 lbs.\n\nLENGTH OF PULL\n1" via 1/4" spacers.\n13.6"–14.6", shortest to longest.\n\nMAGAZINE COMPATIBILITY\nAICS magazine compatible using an MDT CORE bottom metal.\n\nOVERALL LENGTH\n32.6"\n\nFOREND LENGTH\n11"',
      images: [{ img: img(`${T}/TMBR-Walnut-Dimensions.avif`, "TIMBR CORE dimensions diagram", { fit: "contain" }) }],
    },
    {
      label: "BOTTOM METALS",
      body: "MDT BOTTOM METALS\n\nThe MDT TIMBR CORE requires a bottom metal with AICS magazine compatibility.",
      images: [
        {
          title: "Hunting Bottom Metal",
          text: "Low profile with minimal snag points. Lockable mag latch eliminates accidental mag releases. Corrosion resistant hardware. AICS magazine compatible.",
          img: img(`${T}/HUNTING-BOTTOM-METAL.avif`, "MDT Hunting Bottom Metal", { fit: "contain" }),
        },
        {
          title: "Precision Bottom Metal",
          text: "Integrated barricade stop protecting the magazine. Adjustable mag latch for fine tuned magazine fitment. Flared magwell for quick and easy mag changes. AICS magazine compatible.",
          img: img(`${T}/Precision-Bottom-Metal.avif`, "MDT Precision Bottom Metal", { fit: "contain" }),
        },
        {
          title: "Core Bottom Metal",
          text: "Anodized 6061-T6 aluminum. Compatible with MDT Adjustable Mag Latch. AICS magazine compatible. Ambidextrous magazine latch.",
          img: img(`${T}/Core-Bottom-Metal.avif`, "MDT Core Bottom Metal", { fit: "contain" }),
        },
      ],
    },
  ],
  videos: [
    { id: "qvWYGEMoTkY", title: "MDT TIMBR CORE" },
    { id: "OJZJRR9jM4w", title: "MDT TIMBR CORE" },
  ],
};

/** Page order from the Figma master. A client-portal band follows every product except the last. */
export const MDT_ORDER = ["drt", "acc-elite", "acc-premier", "lss-gen3", "hnt26", "timbr-core"] as const;

export const mdtHotspots = ["mdt-acc-elite-hotspot", "mdt-acc-premier-hotspot", "mdt-hnt26-hotspot"];

/** In the field — the three photos Jonathan placed in the Figma gallery (106:222: Gallery 1–3). */
export const mdtField: HouseImg[] = [
  img(`${M}/drt/DRT-Lifestyle-2.webp`, "MDT DRT chassis and carbon fibre grip on a plate carrier", { fit: "cover" }),
  img(`${M}/drt/DRT-Lifestyle-3.webp`, "Shooter behind a suppressed MDT DRT rifle with a night-vision clip-on", { fit: "cover" }),
  img(`${M}/drt/DRT-Lifestyle-4.webp`, "Hunter moving through long grass with an MDT DRT rifle", { fit: "cover" }),
];
