import { GO_CUSTOM_CARDS } from "../src/lib/go-custom-cards";
import { cardFromPrice, priceSearchTerms, type PricedProduct, type PriceRule } from "../src/lib/go-custom-price";
import { listPrices } from "./catalogue-prices";

/**
 * GET /api/go-custom/prices — "From" price per Go Custom card, in whole rand, from the active
 * D1 sales prices (Operations → Prices). Null = "Price on request". One total per card only.
 */
const json = (status: number, body: unknown, maxAge = 0) =>
  Response.json(body, {
    status,
    headers: {
      "cache-control": maxAge ? `public, max-age=${maxAge}` : "no-store",
      "x-content-type-options": "nosniff",
    },
  });

export async function handleGoCustomPricesApi(request: Request, db?: D1Database): Promise<Response> {
  if (request.method !== "GET") return json(405, { error: "Method not allowed." });
  const empty = () => json(200, { prices: Object.fromEntries(GO_CUSTOM_CARDS.map((card) => [card.id, null])) });
  if (!db) return empty();
  let products: PricedProduct[];
  try {
    products = (await listPrices(db))
      .filter((row) => row.amount_cents > 0)
      .map((row) => ({ name: row.title, list_price: row.amount_cents / 100 }));
  } catch {
    console.error("[go-custom] prices unavailable");
    return empty();
  }
  const byTerm = new Map<string, PricedProduct[]>();
  for (const term of priceSearchTerms()) {
    const needle = term.toLowerCase();
    byTerm.set(term, products.filter((product) => product.name.toLowerCase().includes(needle)));
  }
  const productsFor = (rule: PriceRule) => byTerm.get(rule.terms[0]) || [];
  const prices = Object.fromEntries(GO_CUSTOM_CARDS.map((card) => [card.id, cardFromPrice(card.id, productsFor)]));
  return json(200, { prices }, 600);
}
