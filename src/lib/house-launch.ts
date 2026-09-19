/** Launch-ready house copy and chrome. Coming Soon stays on until Jonathan says go. */

export const HOUSE_NAV = [
  { label: "Brands", href: "/brands" },
  { label: "Customise", href: "/customise" },
  { label: "SA-USA", href: "/usa" },
] as const;

export const HOUSE_LOGIN = { label: "Login", href: "/account" } as const;

export const comingSoonCopy = {
  eyebrow: "Exclusive in South Africa",
  kicker: "Coming Soon",
  titleLine1: "Custom Nation.",
  titleLine2: "Built on excellence.",
  lead: "A precision rifle house. Exclusive manufacturers for South Africa — actions, barrels, stocks, chassis and glass. Quoted from Custom Nation.",
  primaryCta: "Brands",
  secondaryCta: "Customise",
  bottomLeft: "Precision rifle works",
  bottomRight: "South Africa",
} as const;

/** Silly leftover offerings that must not return on the public house. */
export const FORBIDDEN_HOUSE_OFFERINGS =
  /paint matching studio|matching studio|the latest trends|why choose us|the new custom nation site|while the public pages finish/i;
