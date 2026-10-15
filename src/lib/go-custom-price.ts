/**
 * Server-only "From" price for a Go Custom card.
 * Lowest company-2 list price whose name contains every term and none of the exclusions.
 * A combination card adds its parts. Any unmatched part is "Price on request".
 * Do not import this module from a client component.
 */
import { GO_CUSTOM_CARDS } from "./go-custom-cards.ts";

export type PriceRule = { terms: string[]; exclude?: string[] };
export type PricedProduct = { name: string; list_price: number };

const RULE = {
  cdg: { terms: ["Coup De Gr", "Bolt Action"], exclude: ["Lightweight"] },
  hmbTactical: { terms: ["Ultimatum HMB", "Tactical"] },
  deuce: { terms: ["Deuce 2.0"] },
  hstA30: { terms: ["HST Short Action A30 "] },
  hstA30s: { terms: ["HST Short Action A30s"] },
  zeus: { terms: ["Terminus", "Zeus"] },
  apollo: { terms: ["Terminus", "Apollo"] },
  fuzion: { terms: ["Lone Peak Fuzion - "] },
  razor: { terms: ["Lone Peak Razor - "] },
  ibiSteel: { terms: ["Steel Centrefire Prefits"] },
  ibiCarbon: { terms: ["Carbon Centrefire Prefits"] },
  ibiRimfire: { terms: ["22LR Rimfire"] },
  lothar: { terms: ["Lothar Walther"] },
  proof: { terms: ["Proof Research"], exclude: ["Grayboe"] },
  proofSteel: { terms: ["Proof Research", "Stainless"], exclude: ["Grayboe", "Carbon"] },
  proofPxt: { terms: ["Proof Research", "PXT"], exclude: ["Grayboe"] },
  timney: { terms: ["Timney"] },
  bix: { terms: ["Bix"] },
  diamond: { terms: ["Triggertech Diamond"], exclude: ["Rough"] },
  timneyHit: { terms: ["Timney", "HIT"] },
  xylo: { terms: ["ARC Xylo Chassis"] },
  arcBrake: { terms: ["ARC", "Muzzle Brake"] },
  ibiBrake: { terms: ["IBI", "Muzzle Brake"] },
  grayboe: { terms: ["Grayboe"], exclude: ["Proof Research", "Bag"] },
  mftBag: { terms: ["MFT", "Bag"] },
  mdtElite: { terms: ["MDT Chassis - ACC Elite"], exclude: ["System"] },
  mdtPremier: { terms: ["MDT Chassis - ACC Premier Gen2"], exclude: ["System"] },
  mdtHnt26: { terms: ["MDT Chassis - HNT-26"], exclude: ["System"] },
} satisfies Record<string, PriceRule>;

/** Part rules in the same order as each card's `parts`. */
const PRICE_RULES: Record<string, PriceRule[]> = {
  "cdg-ibi-timney": [RULE.cdg, RULE.ibiSteel, RULE.timney],
  "hmb-ibi-diamond": [RULE.hmbTactical, RULE.ibiSteel, RULE.diamond],
  "a30-lothar-bix": [RULE.hstA30, RULE.lothar, RULE.bix],
  "zeus-ibi-diamond": [RULE.zeus, RULE.ibiSteel, RULE.diamond],
  "ibi-hmb-tactical": [RULE.hmbTactical],
  "ibi-deuce": [RULE.deuce],
  "arc-cdg": [RULE.cdg],
  "hst-a30": [RULE.hstA30],
  "hst-a30s": [RULE.hstA30s],
  "terminus-zeus": [RULE.zeus],
  "terminus-apollo": [RULE.apollo],
  "lone-peak-fuzion": [RULE.fuzion],
  "lone-peak-razor": [RULE.razor],
  "ibi-centrefire-steel": [RULE.ibiSteel],
  "ibi-centrefire-carbon": [RULE.ibiCarbon],
  "ibi-rimfire": [RULE.ibiRimfire],
  "lothar-walther": [RULE.lothar],
  "proof-research": [RULE.proof],
  "special-cdg-lothar": [RULE.cdg, RULE.lothar],
  "special-hmb-ibi": [RULE.hmbTactical, RULE.ibiSteel],
  "special-hst-lothar": [RULE.hstA30, RULE.lothar],
  "special-zeus-proof-ss": [RULE.zeus, RULE.proofSteel],
  "special-zeus-proof-pxt": [RULE.zeus, RULE.proofPxt],
  "build-arc": [RULE.xylo, RULE.cdg, RULE.lothar, RULE.arcBrake, RULE.timneyHit],
  "build-grayboe": [RULE.grayboe, RULE.hmbTactical, RULE.ibiSteel, RULE.timney, RULE.mftBag],
  "build-mdt-hnt26": [RULE.mdtHnt26, RULE.fuzion, RULE.ibiSteel, RULE.ibiBrake, RULE.diamond],
  "build-mdt-acc-elite": [RULE.mdtElite, RULE.fuzion, RULE.ibiSteel, RULE.ibiBrake, RULE.diamond],
  "build-mdt-acc-premier": [RULE.mdtPremier, RULE.fuzion, RULE.ibiSteel, RULE.ibiBrake, RULE.diamond],
};

export function priceRulesFor(cardId: string): PriceRule[] | null {
  return PRICE_RULES[cardId] ?? null;
}

/** First term of every rule, used to query company-2 products. */
export function priceSearchTerms(): string[] {
  return [...new Set(Object.values(PRICE_RULES).flat().map((rule) => rule.terms[0]))];
}

const has = (name: string, term: string) => name.toLowerCase().includes(term.toLowerCase());

/** Lowest price among products matching a rule; null when none. */
export function lowestPrice(rule: PriceRule, products: readonly PricedProduct[]): number | null {
  const prices = products
    .filter((p) => p.list_price > 0 && rule.terms.every((t) => has(p.name, t)) && !(rule.exclude || []).some((t) => has(p.name, t)))
    .map((p) => p.list_price);
  return prices.length ? Math.min(...prices) : null;
}

/** "From" price for a card in whole rand, or null for "Price on request". */
export function cardFromPrice(cardId: string, productsFor: (rule: PriceRule) => readonly PricedProduct[]): number | null {
  const card = GO_CUSTOM_CARDS.find((item) => item.id === cardId);
  const rules = priceRulesFor(cardId);
  if (!card || !rules || rules.length !== card.parts.length) return null;
  let total = 0;
  for (const rule of rules) {
    const price = lowestPrice(rule, productsFor(rule));
    if (price === null) return null;
    total += price;
  }
  return Math.round(total);
}
