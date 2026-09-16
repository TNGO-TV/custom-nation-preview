/** Associated makers. Written from each maker, not as a leftover list. */

export const associatedSales: Record<
  string,
  { line: string; models: string; image?: string }
> = {
  "lone-peak-arms": {
    line: "Fuzion and Razor. 416R stainless, Remington 700 footprint, EDM raceways, integral lug. Fuzion carries the 20 MOA rail in the receiver. Razor is the lighter-priced action with a pinned rail.",
    models: "Fuzion / Razor",
    image: "/images/brand-photography/associated/lone-peak-fuzion-custom-nation.jpg",
  },
  terminus: {
    line: "Zeus is the 3-lug, 60° DLC action with an integral lug and 20 MOA rail. Apollo Lite is the same family cut light for a hunting rifle — 27 oz short action.",
    models: "Zeus / Apollo Lite",
    image: "/images/brand-photography/associated/terminus-zeus-custom-nation.jpg",
  },
  faxon: {
    line: "The FX7. Faxon’s bolt action on a Remington 700 footprint, from the same Ohio shop that cuts their barrels.",
    models: "FX7",
  },
  warrior: {
    line: "G7 Comp. A South African competition chassis. Built here for a rifle that has to run a match.",
    models: "G7 Comp",
  },
  triggertech: {
    line: "Diamond. Zero Creep. Pull from under 4 oz to 32 oz. 440C internals. The trigger you set once and stop thinking about.",
    models: "Diamond",
    image: "/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg",
  },
  borden: {
    line: "Borden Accuracy actions. Cut in Pennsylvania for people who already know the action they want on the rifle.",
    models: "Actions",
  },
  "proof-research": {
    line: "Proof Research carbon barrels. Carbon-fiber wrapped stainless so the rifle stays light and still groups.",
    models: "Barrels",
  },
  "custom-rifle-barrels": {
    line: "Custom Rifle Barrels. Contour, twist and chamber cut for the build — not a bin of leftover tubes.",
    models: "Barrels",
  },
  "lothar-walther": {
    line: "Lothar Walther. German match barrels from Königsbronn. The tube a rifle is built around when the group has to hold.",
    models: "Barrels",
  },
};

export function associatedLine(slug: string, fallback: string) {
  return associatedSales[slug]?.line || fallback;
}

export function associatedImage(slug: string) {
  return associatedSales[slug]?.image;
}
