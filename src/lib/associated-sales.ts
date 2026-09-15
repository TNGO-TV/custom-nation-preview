/** Associated makers. Short, brand-first. Fit them in the build. */

export const associatedSales: Record<
  string,
  { line: string; models: string; image?: string }
> = {
  "lone-peak-arms": {
    line: "Fuzion and Razor. American actions built to run hard and stay simple.",
    models: "Fuzion / Razor",
    image: "/images/brand-photography/associated/lone-peak-fuzion.jpg",
  },
  terminus: {
    line: "Zeus and Apollo Lite. Actions for a rifle you intend to shoot a lot.",
    models: "Zeus / Apollo Lite",
    image: "/images/brand-photography/associated/terminus-zeus.jpg",
  },
  faxon: {
    line: "The FX7. Faxon’s bolt action on a Remington 700 footprint.",
    models: "FX7",
  },
  warrior: {
    line: "G7 Comp. A South African chassis for a competition rifle.",
    models: "G7 Comp",
  },
  triggertech: {
    line: "Diamond. A trigger you set once and stop thinking about.",
    models: "Diamond",
  },
  borden: {
    line: "Borden Accuracy actions. Cut for people who already know what they want.",
    models: "Actions",
  },
  "proof-research": {
    line: "Carbon barrels from Proof Research. When the rifle has to stay light and still shoot.",
    models: "Barrels",
  },
  "custom-rifle-barrels": {
    line: "CRB barrels. Cut for the build, not for a catalogue page.",
    models: "Barrels",
  },
  "lothar-walther": {
    line: "Lothar Walther barrels. German tubes for a rifle that has to group.",
    models: "Barrels",
  },
};

export function associatedLine(slug: string, fallback: string) {
  return associatedSales[slug]?.line || fallback;
}

export function associatedImage(slug: string) {
  return associatedSales[slug]?.image;
}
