import rates from "./landed-cost-rates.json";

export type LandedCostRates = {
  usdZar: number;
  freightPercent: number;
  dutyPercent: number;
  vatPercent: number;
  note?: string;
};

export type LandedCostInput = {
  usd: number;
  rates?: LandedCostRates;
};

export type LandedCostResult =
  | { ready: false; reason: string }
  | { ready: true; usd: number; freightUsd: number; dutyUsd: number; subtotalUsd: number; zar: number };

export const landedCostRates = rates as LandedCostRates;

export function landedCost({ usd, rates = landedCostRates }: LandedCostInput): LandedCostResult {
  if (!(usd > 0)) return { ready: false, reason: "Enter the US invoice amount." };
  if (!(rates.usdZar > 0)) return { ready: false, reason: "Quoted later. Operations has not set the rand rate." };
  const freightUsd = usd * Math.max(0, rates.freightPercent) / 100;
  const dutyUsd = (usd + freightUsd) * Math.max(0, rates.dutyPercent) / 100;
  const subtotalUsd = usd + freightUsd + dutyUsd;
  const withVat = subtotalUsd * (1 + Math.max(0, rates.vatPercent) / 100);
  return {
    ready: true,
    usd,
    freightUsd,
    dutyUsd,
    subtotalUsd,
    zar: withVat * rates.usdZar,
  };
}
