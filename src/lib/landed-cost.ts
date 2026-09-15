import rates from "./landed-cost-rates.json";

export type LandedCostRates = {
  usdZar: number;
  freightUsd: number;
  clearanceZar: number;
  customsPercent: number;
  adValoremPercent: number;
  vatPercent: number;
  note?: string;
};

export type LandedCostResult = {
  usd: number;
  fobZar: number;
  customsZar: number;
  adValoremZar: number;
  dutiesZar: number;
  freightZar: number;
  clearanceZar: number;
  totalBeforeVatZar: number;
  vatZar: number;
  cashZar: number;
  netAfterRefundZar: number;
};

export const landedCostRates = rates as LandedCostRates;

/** 15% and 9% are two FOB calculations, then added. VAT is 15% of the total and later refunded. */
export function landedCost(usd: number, rates: LandedCostRates = landedCostRates): LandedCostResult {
  const goods = Math.max(0, usd);
  const fx = Math.max(0, rates.usdZar);
  const fobZar = goods * fx;
  const customsZar = fobZar * (rates.customsPercent / 100);
  const adValoremZar = fobZar * (rates.adValoremPercent / 100);
  const dutiesZar = customsZar + adValoremZar;
  const freightZar = Math.max(0, rates.freightUsd) * fx;
  const clearanceZar = Math.max(0, rates.clearanceZar);
  const totalBeforeVatZar = fobZar + dutiesZar + freightZar + clearanceZar;
  const vatZar = totalBeforeVatZar * (rates.vatPercent / 100);
  return {
    usd: goods,
    fobZar,
    customsZar,
    adValoremZar,
    dutiesZar,
    freightZar,
    clearanceZar,
    totalBeforeVatZar,
    vatZar,
    cashZar: totalBeforeVatZar + vatZar,
    netAfterRefundZar: totalBeforeVatZar,
  };
}
