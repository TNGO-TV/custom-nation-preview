export const krosegIntro = [
  "Founded by Dan Hardy and Kaytie Goode, Kroseg Precision is Hardy Rifle’s sister company in Palmerston North. They bought Hi-Tec Composites in 2022 and turned that shop into a carbon-fibre stock house.",
  "Each stock is hand laminated with prepreg carbon, including unidirectional layers that run the length of the stock. Laid up in CNC-cut aluminium moulds. Cured hot. Closed-cell fill in the forend and butt, structural fill under the action so oil and water stay out.",
  "Hunter, Competition and Tactical. Carbon Black, Hybrid, Tundra and Forest. Custom Nation quotes Kroseg in South Africa.",
];

const IMG = "/images/configurator";

export const krosegHero = "/images/brands/heroes/Kroseg Rifle Stocks.jpeg";

export const krosegColours = [
  { id: "carbon-black", name: "Carbon Black", image: `${IMG}/kroseg-carbon-black.png` },
  { id: "hybrid", name: "Hybrid", image: `${IMG}/kroseg-hybrid.png` },
  { id: "tundra", name: "Tundra", image: `${IMG}/kroseg-tundra.png` },
  { id: "forest", name: "Forest", image: `${IMG}/kroseg-forest.png` },
] as const;

export const krosegModels = [
  {
    id: "hunter",
    name: "Hunter",
    copy: "Light hunting stock. Rigid carbon. Built to walk.",
    image: `${IMG}/hy-01-kroseg-precision-hunter.png`,
  },
  {
    id: "competition",
    name: "Competition",
    copy: "Match geometry. Adjustable cheek. Made for the clock.",
    image: `${IMG}/hy-02-kroseg-precision-competition.png`,
  },
  {
    id: "tactical",
    name: "Tactical",
    copy: "Wide forend. Practical furniture. Same carbon layup.",
    image: `${IMG}/hy-03-kroseg-precision-tactical.png`,
  },
] as const;
