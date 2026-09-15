import rates from "./landed-cost-rates.json";

export type LandedCostRates = {
  usdZar: number;
  freightUsdPerUnit: number;
  clearanceZarPerUnit: number;
  customsPercent: number;
  adValoremPercent: number;
  upliftPercent: number;
  vatPercent: number;
  lotSize?: number;
  note?: string;
};

export type LandedCostBreakdown = {
  ready: true;
  usd: number;
  fx: number;
  fobZar: number;
  customsZar: number;
  adValoremZar: number;
  dutiesZar: number;
  upliftZar: number;
  atvZar: number;
  vatZar: number;
  freightZar: number;
  clearanceZar: number;
  landedZar: number;
};

export type LandedCostResult = { ready: false; reason: string } | LandedCostBreakdown;

export const landedCostRates = rates as LandedCostRates;

/** SARS import landed cost. Customs 15% and ad valorem 9% are two calculations on FOB, then added. VAT is 15% of ATV. */
export function landedCost(usd: number, rates: LandedCostRates = landedCostRates): LandedCostResult {
  if (!(usd > 0)) return { ready: false, reason: "Enter the US invoice amount." };
  if (!(rates.usdZar > 0)) return { ready: false, reason: "Quoted later. Set the Wise rand rate." };

  const fx = rates.usdZar;
  const fobZar = usd * fx;
  const customsZar = fobZar * rates.customsPercent / 100;
  const adValoremZar = fobZar * rates.adValoremPercent / 100;
  const dutiesZar = customsZar + adValoremZar;
  const upliftZar = fobZar * rates.upliftPercent / 100;
  const atvZar = fobZar + upliftZar + dutiesZar;
  const vatZar = atvZar * rates.vatPercent / 100;
  const freightZar = rates.freightUsdPerUnit * fx;
  const clearanceZar = rates.clearanceZarPerUnit;
  const landedZar = fobZar + dutiesZar + vatZar + freightZar + clearanceZar;

  return {
    ready: true,
    usd,
    fx,
    fobZar,
    customsZar,
    adValoremZar,
    dutiesZar,
    upliftZar,
    atvZar,
    vatZar,
    freightZar,
    clearanceZar,
    landedZar,
  };
}
