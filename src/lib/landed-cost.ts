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

export function landedCost(
  usd: number,
  origin: Origin,
  card: LandedCostRates,
): LandedCostResult {
  const goods = Math.max(0, usd);
  const fx = Math.max(0, card.usdZar);
  const fobZar = goods * fx;
  const customsPercent = origin === "eu" ? card.euCustomsPercent : card.otherCustomsPercent;
  const customsZar = fobZar * (customsPercent / 100);
  const adValoremZar = fobZar * (card.adValoremPercent / 100);
  const freightZar = Math.max(0, card.freightUsd) * fx;
  const clearanceZar = Math.max(0, card.clearanceZar);
  const totalBeforeVatZar = fobZar + customsZar + adValoremZar + freightZar + clearanceZar;
  const vatZar = totalBeforeVatZar * (card.vatPercent / 100);
  const netZar = totalBeforeVatZar;
  const sellZar = netZar * (1 + card.marginPercent / 100);
  return {
    origin,
    usd: goods,
    fobZar,
    customsPercent,
    customsZar,
    adValoremZar,
    freightZar,
    clearanceZar,
    totalBeforeVatZar,
    vatZar,
    cashZar: totalBeforeVatZar + vatZar,
    netZar,
    sellZar,
    vatRefundDays: card.vatRefundDays,
  };
}
