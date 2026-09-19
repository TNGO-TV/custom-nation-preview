export type MdtLine = {
  id: string;
  name: string;
  line: string;
};

export const mdtMindset = "Chassis, stocks and the parts around them. Custom Nation prices MDT properly in South Africa.";

export const mdtFounded = [
  "MDT — Modular Driven Technologies — machines chassis systems in Pitt Meadows, British Columbia. Drop the barreled action in. Tighten the screws. No bedding, no gunsmithing.",
  "Custom Nation holds the line because the chassis is popular and the dealer book is strong. South African selling prices are quoted here. We do not publish the dealer sheet.",
];

export const mdtGen3 = {
  title: "LSS GEN3",
  kicker: "The chassis you configure",
  copy: [
    "The GEN3 starts as a centre section inletted for your action. Everything else bolts around it. Swap the forend, the grip and the buttstock without pulling the barreled action, so the zero stays.",
    "MDT’s own builder is a six-step chassis configurator with a live total and a 3D view. Scope and barrel on that screen are visualisation only. We spec the real rifle with you — action, chassis, barrel — and quote it in rand.",
  ],
  steps: [
    {
      name: "Chassis base / action",
      copy: "Pick the inlet that matches the rifle. Remington 700 short and long, Tikka, Howa, Savage, Ruger, CZ and the rest of the book. Colour lives here too — Black or FDE on the GEN3.",
    },
    {
      name: "Buttstock interface",
      copy: "XTN, Carbine or Picatinny. This gate decides which stocks will fit. The site greys out the rest. Ruger inlets do not take the HNT stock.",
    },
    {
      name: "Buttstock",
      copy: "SCS, STS, HNT folding, carbine furniture — whatever the interface allows. Skip it if you are buying the interface only.",
    },
    {
      name: "Grip",
      copy: "Vertical, elite, overmolded. Or none. It comes off with one screw.",
    },
    {
      name: "Forend",
      copy: "Competition, tactical, hunting carbon. The base already has a short forend and panels. Longer tubes bolt on without losing zero.",
    },
    {
      name: "Quote",
      copy: "MDT shows a running dollar total and a live weight. We quote the chassis with the rifle, in South Africa, from the book we actually hold.",
    },
  ],
};

export const mdtLines: MdtLine[] = [
  {
    id: "lss-gen3",
    name: "LSS GEN3",
    line: "The modular chassis. One centre section, then interface, stock, grip and forend. Keep the zero when you swap.",
  },
  {
    id: "acc-elite",
    name: "ACC Elite",
    line: "Competition chassis. Remington 700 and Tikka kits on the book, Black, FDE and Titanium Blue.",
  },
  {
    id: "premier-gen2",
    name: "ACC Premier Gen 2",
    line: "The later Premier system. Remington 700, Tikka, Howa, Savage and CZ 457.",
  },
  {
    id: "hnt26",
    name: "HNT26",
    line: "The lightweight hunting chassis. Carbon where it counts.",
  },
  {
    id: "xrs",
    name: "XRS",
    line: "A wide inlet book — Remington 700, Tikka, Howa, Savage, CZ, Ruger American, T1x.",
  },
  {
    id: "ess",
    name: "ESS",
    line: "The ESS chassis and kits. Remington 700, Howa, Savage, Tikka. Colours through the range.",
  },
  {
    id: "oryx",
    name: "ORYX",
    line: "Sportsman chassis and the Field Stock. The volume line for working rifles.",
  },
  {
    id: "crbn",
    name: "CRBN",
    line: "Carbon rifle stock. Hunter and Precision kits on Remington 700 short.",
  },
  {
    id: "lss",
    name: "LSS, LSS XL and LSS-RF",
    line: "The earlier LSS family, including carbine, fixed and rimfire.",
  },
];
