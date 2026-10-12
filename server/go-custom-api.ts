import { CN_COMPANY_ID, cnOdooCall, odooConfigured } from "./odoo-cn";
import { GO_CUSTOM_CARDS, cardFromPrice, type PricedProduct, type PriceRule } from "../src/lib/go-custom-cards";

/**
 * GET /api/go-custom/prices — "From" price per Go Custom card, in whole rand, from sellable
 * Custom Nation (company 2) products in Odoo. Null = "Price on request". One total per card only.
 */
const json = (status: number, body: unknown, maxAge = 0) =>
  Response.json(body, {
    status,
    headers: {
      "cache-control": maxAge ? `public, max-age=${maxAge}` : "no-store",
      "x-content-type-options": "nosniff",
    },
  });

export async function handleGoCustomPricesApi(request: Request): Promise<Response> {
  if (request.method !== "GET") return json(405, { error: "Method not allowed." });
  const ids = GO_CUSTOM_CARDS.map((card) => card.id);
  if (!odooConfigured()) return json(200, { prices: Object.fromEntries(ids.map((id) => [id, null])) });
  const byTerm = new Map<string, PricedProduct[]>();
  const terms = [...new Set(GO_CUSTOM_CARDS.flatMap((card) => card.parts.map((p) => p.rule.terms[0])))];
  try {
    await Promise.all(
      terms.map(async (term) => {
        const rows = await cnOdooCall<Array<{ name: string; list_price: number; company_id: [number, string] | number | false }>>(
          "product.product",
          "search_read",
          {
            domain: [
              ["company_id", "=", CN_COMPANY_ID],
              ["sale_ok", "=", true],
              ["name", "ilike", term],
            ],
            fields: ["name", "list_price", "company_id"],
            limit: 400,
          },
        );
        const company = (value: unknown) => (Array.isArray(value) ? value[0] : value);
        byTerm.set(term, (rows || []).filter((row) => company(row.company_id) === CN_COMPANY_ID).map((row) => ({ name: row.name, list_price: Number(row.list_price) || 0 })));
      }),
    );
  } catch {
    console.error("[go-custom] prices unavailable");
    return json(200, { prices: Object.fromEntries(ids.map((id) => [id, null])) });
  }
  const productsFor = (rule: PriceRule) => byTerm.get(rule.terms[0]) || [];
  const prices = Object.fromEntries(GO_CUSTOM_CARDS.map((card) => [card.id, cardFromPrice(card, productsFor)]));
  return json(200, { prices }, 600);
}
