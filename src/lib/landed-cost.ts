/**
 * Landed-cost maths only. The rate card (duty, VAT, margin) lives on the server
 * (server/landed-cost-rates.json) and is never bundled into browser code (AGENTS.md rule 4).
 */

export type Origin = "eu" | "other";

export type LandedCostRates = {
  usdZar: number;
  freightUsd: number;
  clearanceZar: number;
  euCustomsPercent: number;
  otherCustomsPercent: number;
  adValoremPercent: number;
  vatPercent: number;
  marginPercent: number;
  vatRefundDays: number;
  note?: string;
};

export type LandedCostResult = {
  origin: Origin;
  usd: number;
  fobZar: number;
  customsPercent: number;
  customsZar: number;
  adValoremZar: number;
  freightZar: number;
  clearanceZar: number;
  totalBeforeVatZar: number;
  vatZar: number;
  cashZar: number;
  netZar: number;
  sellZar: number;
  vatRefundDays: number;
};

import { landedCost as landedCostJs, publicLandedZar as publicLandedZarJs } from "./landed-cost.mjs";

export function landedCost(usd: number, origin: Origin, card: LandedCostRates): LandedCostResult {
  return landedCostJs(usd, origin, card) as LandedCostResult;
}

/** One rounded public figure (R50 steps), or null when there is no USD price. */
export function publicLandedZar(usd: number, origin: Origin, card: LandedCostRates): number | null {
  return publicLandedZarJs(usd, origin, card) as number | null;
}
