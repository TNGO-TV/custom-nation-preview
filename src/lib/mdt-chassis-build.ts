export type MdtColour = { id: string; name: string };
export type MdtAddon = { id: string; label: string; options: string[] };

export type MdtChassis = {
  id: string;
  name: string;
  tileNo: string;
  image: string;
  video: string;
  colours: MdtColour[];
  actions: string[];
  addons: MdtAddon[];
};

export const MDT_CHASSIS: MdtChassis[] = [
  {
    id: "acc-elite",
    name: "ACC Elite",
    tileNo: "MD-01",
    image: "/images/brands/mdt/acc-elite/ACC-Elite.webp",
    video: "https://youtu.be/qQYg68ZPs9Y",
    colours: [
      { id: "black", name: "Black" },
      { id: "fde", name: "FDE" },
      { id: "titanium-blue", name: "Titanium Blue" },
    ],
    actions: [
      "Remington 700 SA",
      "Remington 700 LA CIP 3.850\"",
      "Tikka T3/T3x SA",
      "CZ 457",
      "Savage SA",
      "Ruger American SA",
    ],
    addons: [
      { id: "hand", label: "Hand", options: ["Right", "Left"] },
      { id: "weights", label: "Weights", options: ["None", "Forend weight kit"] },
      { id: "bag-rider", label: "Bag rider", options: ["None", "Elite Bag Rider"] },
      { id: "bridge", label: "Bridge", options: ["None", "Control Bridge", "NV Bridge"] },
    ],
  },
  {
    id: "acc-premier-gen2",
    name: "ACC Premier GEN2",
    tileNo: "MD-02",
    image: "/images/brands/mdt/acc-premier/ACCPremierGEN2_01.webp",
    video: "https://youtu.be/f0nRPu4lBdg",
    colours: [
      { id: "black", name: "Black" },
      { id: "fde", name: "FDE" },
      { id: "charcoal-green", name: "Charcoal Green" },
    ],
    actions: [
      "Remington 700 SA",
      "Remington 700 LA CIP 3.850\"",
      "Savage SA",
      "Tikka T3/T3x SA",
      "Tikka T3/T3x LA",
      "Tikka T1x",
      "Ruger American SA",
      "Ruger American - Rimfire",
      "Ruger 10/22",
      "Howa 1500 SA / Weatherby Vanguard SA",
      "CZ 457",
    ],
    addons: [
      { id: "buttstock", label: "Buttstock type", options: ["Folding", "Non-Folding"] },
      { id: "weights", label: "Forend weights", options: ["None", "Interior forend weights"] },
      { id: "bridge", label: "Bridge", options: ["None", "Control Bridge", "NV Bridge"] },
    ],
  },
  {
    id: "hnt26",
    name: "HNT26",
    tileNo: "MD-03",
    image: "",
    video: "https://youtu.be/S0AP9UAnvJI",
    colours: [
      { id: "black-carbon", name: "Black Carbon Fiber" },
      { id: "cobalt-green", name: "Cobalt Green" },
      { id: "fde", name: "FDE" },
    ],
    actions: [
      "Remington 700 SA",
      "Remington 700 LA CIP 3.850\"",
      "Remington 700 Based Medium Action",
      "Savage SA",
      "Savage LA CIP 3.850\"",
      "Tikka T3/T3x SA",
      "Tikka T3/T3x LA",
      "Howa 1500 SA / Weatherby Vanguard SA",
    ],
    addons: [
      {
        id: "forend-buttstock",
        label: "Forend — buttstock",
        options: [
          "ARCA Forend - Folding Buttstock",
          "ARCA Forend - Non-Folding Buttstock",
          "Standard Forend - Folding Buttstock",
          "Standard Forend - Non-Folding Buttstock",
        ],
      },
    ],
  },
  {
    id: "jae-g5",
    name: "JAE-G5",
    tileNo: "MD-04",
    image: "",
    video: "https://youtu.be/PWqgSzxkRzE",
    colours: [
      { id: "black", name: "Black" },
      { id: "fde", name: "FDE" },
      { id: "od-green", name: "OD Green" },
    ],
    actions: ["Remington 700 SA"],
    addons: [
      { id: "grip", label: "Grip", options: ["Vertical grip", "Angled grip"] },
    ],
  },
];
