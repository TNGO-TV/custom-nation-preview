/**
 * SA–USA product search. One public endpoint that asks two places at once:
 *  - RIG (Tervory AI) — the partner search engine; its public key is a shop key, not a secret.
 *  - Custom Nation's own sellable catalogue (the /api/usa/prices read: D1 prices in ZAR).
 * Results carry one rand figure at most and never a cost, a duty or a formula.
 */
import { handleUsaPricesApi } from "./usa-prices-api";
import { clientIp, hit, RateLimitError } from "./rate-limit";
import { applyLandedPricing, mergeUsaSearch, normaliseRigGraph, normaliseRigResults, rigDefaultPicks, searchCnCatalogue, text } from "../src/lib/usa-search.mjs";
import { liveCard } from "./landed-cost-api";
import { publicLandedZar } from "../src/lib/landed-cost";

const RIG_URL_DEFAULT = "https://rig.tervory.com";
const RIG_KEY_DEFAULT = "rk_pub_customnation";
const CATALOGUE_TTL_MS = 5 * 60 * 1000;

export type UsaSearchResult = {
  id: string;
  source: "rig" | "cn";
  name: string;
  brand: string;
  category: string;
  image: string | null;
  priceZar: number | null;
  indicative: boolean;
  code?: string;
  attributes?: Record<string, string>;
  stock?: { inStock: boolean | null; totalQuantity: number | null; distributors: number | null };
  fflRequired?: boolean;
  hazmat?: boolean;
  /** Import rules: never priced on the public site. */
  priceBlocked?: boolean;
};

/** USD → the one rounded public rand figure, with today's card. */
async function landedConverter(db: D1Database): Promise<(usd: number) => number | null> {
  const live = await liveCard(db);
  return (usd: number) => publicLandedZar(usd, "other", live.card);
}

type RigEnv = { RIG_URL?: string; RIG_PUBLIC_KEY?: string };

const json = (status: number, body: unknown) =>
  Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store", "x-content-type-options": "nosniff" },
  });

function rigBase(env: RigEnv) {
  return (text(env.RIG_URL) || RIG_URL_DEFAULT).replace(/\/+$/, "");
}

function rigHeaders(env: RigEnv, json = false): Record<string, string> {
  const headers: Record<string, string> = { accept: "application/json", "x-rig-key": text(env.RIG_PUBLIC_KEY) || RIG_KEY_DEFAULT };
  if (json) headers["content-type"] = "application/json";
  return headers;
}

async function rigFetch(url: string, env: RigEnv, init: RequestInit = {}, ms = 5000): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal, headers: { ...rigHeaders(env, Boolean(init.body)), ...(init.headers as Record<string, string> | undefined) } });
    if (!response.ok) return null;
    return await response.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Parts that fit one RIG product, with RIG's own default pick per role. */
async function rigSetup(id: string, env: RigEnv) {
  const base = rigBase(env);
  const [graph, setups] = await Promise.all([
    rigFetch(`${base}/v1/rig/graph/${encodeURIComponent(id)}`, env),
    rigFetch(`${base}/v1/rig/setups`, env, { method: "POST", body: JSON.stringify({ product_id: id }) }),
  ]);
  if (!graph) return null;
  const shaped = normaliseRigGraph(graph) as { centre: UsaSearchResult | null; groups: { role: string; products: UsaSearchResult[] }[] };
  return { ...shaped, picks: rigDefaultPicks(setups) as Record<string, string> };
}

async function searchRig(q: string, env: RigEnv): Promise<{ results: UsaSearchResult[]; exact: boolean | null; message: string }> {
  const base = (text(env.RIG_URL) || RIG_URL_DEFAULT).replace(/\/+$/, "");
  const key = text(env.RIG_PUBLIC_KEY) || RIG_KEY_DEFAULT;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${base}/v1/rig/search?${new URLSearchParams({ q, limit: "12" })}`, {
      signal: controller.signal,
      headers: { accept: "application/json", "x-rig-key": key },
    });
    if (!response.ok) return { results: [], exact: null, message: "" };
    return normaliseRigResults(await response.json()) as { results: UsaSearchResult[]; exact: boolean | null; message: string };
  } catch {
    return { results: [], exact: null, message: "" };
  } finally {
    clearTimeout(timer);
  }
}

let catalogueCache: { at: number; items: unknown[] } | null = null;

async function cnCatalogue(request: Request, db: D1Database): Promise<unknown[]> {
  if (catalogueCache && Date.now() - catalogueCache.at < CATALOGUE_TTL_MS) return catalogueCache.items;
  try {
    const response = await handleUsaPricesApi(new Request(new URL("/api/usa/prices", request.url), { method: "GET" }), db);
    const body = (await response.json()) as { ok?: boolean; items?: unknown[] };
    const items = body && body.ok && Array.isArray(body.items) ? body.items : [];
    catalogueCache = { at: Date.now(), items };
    return items;
  } catch {
    return catalogueCache?.items || [];
  }
}

export async function handleUsaSetupApi(request: Request, db: D1Database, env: RigEnv): Promise<Response> {
  if (request.method !== "GET") return json(405, { ok: false, error: "Method not allowed." });
  try {
    await hit(db, `usa-setup-ip:${clientIp(request)}`, 300, 3600);
  } catch (error) {
    if (error instanceof RateLimitError) return json(429, { ok: false, error: "Too many requests. Please try again shortly." });
    throw error;
  }
  const id = text(new URL(request.url).searchParams.get("id")).slice(0, 120);
  if (!id.startsWith("rig:")) return json(200, { ok: true, centre: null, groups: [], picks: {} });
  const [setup, toZar] = await Promise.all([rigSetup(id.slice(4), env), landedConverter(db)]);
  if (!setup || !setup.centre) return json(404, { ok: false, error: "No such product." });
  applyLandedPricing([setup.centre], toZar);
  for (const group of setup.groups) applyLandedPricing(group.products, toZar);
  return json(200, { ok: true, ...setup });
}

export async function handleUsaSearchApi(request: Request, db: D1Database, env: RigEnv): Promise<Response> {
  if (request.method !== "GET") return json(405, { ok: false, error: "Method not allowed." });
  try {
    await hit(db, `usa-search-ip:${clientIp(request)}`, 300, 3600);
  } catch (error) {
    if (error instanceof RateLimitError) return json(429, { ok: false, error: "Too many searches. Please try again shortly." });
    throw error;
  }
  const q = text(new URL(request.url).searchParams.get("q")).slice(0, 80);
  if (q.length < 2) return json(400, { ok: false, error: "Type at least two characters." });

  const [rig, catalogue, toZar] = await Promise.all([searchRig(q, env), cnCatalogue(request, db), landedConverter(db)]);
  applyLandedPricing(rig.results, toZar);
  const cn = searchCnCatalogue(q, catalogue) as UsaSearchResult[];
  const results = mergeUsaSearch(cn, rig.results) as UsaSearchResult[];

  return json(200, {
    ok: true,
    q,
    results,
    exactMatch: rig.exact,
    message: rig.message,
    sources: { rig: rig.results.length, customNation: cn.length },
  });
}
