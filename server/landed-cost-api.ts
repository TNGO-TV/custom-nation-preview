/**
 * Landed-cost estimates. The rate card stays on the server (AGENTS.md rule 4):
 * the public calculator gets one indicative total; only staff can read the card.
 */
import rates from "./landed-cost-rates.json" with { type: "json" };
import { landedCost, type LandedCostRates, type Origin } from "../src/lib/landed-cost";
import { clientIp, hit, RateLimitError } from "./rate-limit";
import { usdZarRate } from "./fx-rate";

const card = rates as LandedCostRates;

/** The card with today's exchange rate in place of the static one. */
export async function liveCard(db: D1Database) {
  const fx = await usdZarRate(db, card.usdZar);
  return { card: { ...card, usdZar: fx.rate }, fx };
}

const json = (status: number, body: unknown, cache = "private, no-store") =>
  Response.json(body, { status, headers: { "cache-control": cache, "x-content-type-options": "nosniff" } });

export async function handleLandedCostApi(
  path: string,
  request: Request,
  staff: { email: string } | null,
  db: D1Database,
): Promise<Response | null> {
  if (path === "/api/usa/estimate") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    try {
      await hit(db, `estimate-ip:${clientIp(request)}`, 240, 3600);
    } catch (error) {
      if (error instanceof RateLimitError) return json(429, { error: "Too many estimates. Please try again shortly." });
      throw error;
    }
    const url = new URL(request.url);
    const usd = Number(url.searchParams.get("usd") || 0);
    const origin: Origin = url.searchParams.get("origin") === "eu" ? "eu" : "other";
    if (!Number.isFinite(usd) || usd < 0 || usd > 1_000_000) return json(400, { error: "Enter an amount in US dollars." });
    const live = await liveCard(db);
    const result = landedCost(usd, origin, live.card);
    // One indicative figure, rounded, and nothing that lets the rates be worked back exactly.
    return json(200, { totalZar: Math.round(result.sellZar / 50) * 50, currency: "ZAR" });
  }
  if (path === "/api/usa/rates") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    const live = await liveCard(db);
    return json(200, { rates: live.card, fx: { source: live.fx.source, asOf: live.fx.asOf, cardUsdZar: card.usdZar } });
  }
  return null;
}
