/**
 * Landed-cost maths, shared by the Worker, the dev API plugin and the typed facade (landed-cost.ts).
 * The rate card itself lives on the server (server/landed-cost-rates.json) and never reaches browser code.
 */

/**
 * @param {number} usd
 * @param {"eu"|"other"} origin
 * @param {{ usdZar: number, freightUsd: number, clearanceZar: number, euCustomsPercent: number, otherCustomsPercent: number, adValoremPercent: number, vatPercent: number, marginPercent: number, vatRefundDays: number }} card
 */
export function landedCost(usd, origin, card) {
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

/**
 * The one public figure: the landed sell price in rand, rounded to R50 so the card cannot be worked back.
 * @param {number} usd
 * @param {"eu"|"other"} origin
 * @param {Parameters<typeof landedCost>[2]} card
 */
export function publicLandedZar(usd, origin, card) {
  if (!Number.isFinite(usd) || usd <= 0) return null;
  return Math.round(landedCost(usd, origin, card).sellZar / 50) * 50;
}
