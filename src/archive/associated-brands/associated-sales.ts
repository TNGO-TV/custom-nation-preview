/** Associated makers. Available on a Custom Nation build. Button goes to their site. */

export const associatedSales: Record<
  string,
  { line: string; url: string; image?: string }
> = {
  "lone-peak-arms": {
    line: "Utah actions. Built for a 700 footprint. We can get them.",
    url: "https://lonepeakarms.com/",
    image: "/images/brand-photography/associated/lone-peak-fuzion-custom-nation.jpg",
  },
  terminus: {
    line: "Veteran-owned 3-lug actions. Made in America. Available here.",
    url: "https://terminusactions.com/",
    image: "/images/brand-photography/associated/terminus-zeus-custom-nation.jpg",
  },
  faxon: {
    line: "Ohio machining. A bolt action from the same shop that cuts their barrels.",
    url: "https://faxonfirearms.com/",
    image: "/images/collection/faxon-fx7.jpg",
  },
  warrior: {
    line: "A South African competition chassis. Built here. Ready for a match.",
    url: "https://www.gunwarrior.co.za/",
    image: "/images/collection/warrior-g7-comp.png",
  },
  triggertech: {
    line: "Zero Creep, from Canada. The trigger you set once and stop thinking about.",
    url: "https://triggertech.com/",
    image: "/images/brand-photography/associated/triggertech-diamond-custom-nation.jpg",
  },
  borden: {
    line: "Pennsylvania actions for people who already know the rifle they want.",
    url: "https://bordenrifles.com/",
  },
  "proof-research": {
    line: "Carbon-wrapped barrels from Montana. Light on the shoulder, still groups.",
    url: "https://proofresearch.com/",
  },
  "custom-rifle-barrels": {
    line: "Cut barrels from Hammon, Oklahoma. Contour and twist for the build.",
    url: "https://customriflebarrels.com/",
  },
  "lothar-walther": {
    line: "German match barrels from Königsbronn. A family name since 1925.",
    url: "https://www.lothar-walther.com/",
  },
};

export function associatedLine(slug: string, fallback: string) {
  return associatedSales[slug]?.line || fallback;
}

export function associatedImage(slug: string) {
  return associatedSales[slug]?.image;
}

export function associatedSite(slug: string, sources: string[] = []) {
  return (
    associatedSales[slug]?.url ||
    sources.find((src) => !src.includes("customnation.co.za")) ||
    ""
  );
}
