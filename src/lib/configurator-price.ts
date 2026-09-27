/**
 * Configurator customer price. Company 2 list_price only.
 * A line is priced only when its visible name is exactly a seeded Books
 * product name or label. Any unknown line holds the whole build.
 */
import { BRAND_TILE_SKUS } from "./brand-tile-skus.ts";
import { buildLines, type RifleBuild } from "./rifle-builder.ts";

export const CPQ_PRICE_HOLD = "Price when live";
export const CPQ_CURRENCY = "ZAR" as const;
export const CN_QUOTE_COMPANY_ID = 2;

const BLOCKED = /mission\s*first|missionfirst|\bmft\b/i;

export type ConfiguratorPrice =
  | { state: "hold"; currency: "ZAR"; totalZar: null }
  | { state: "live"; currency: "ZAR"; totalZar: number };

type SeedTile = { name: string; label: string; defaultCode: string };

const hold: ConfiguratorPrice = { state: "hold", currency: CPQ_CURRENCY, totalZar: null };

function textOf(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function norm(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function blocked(value: string) {
  return BLOCKED.test(value);
}

function sellableTiles(): SeedTile[] {
  const out: SeedTile[] = [];
  for (const tile of BRAND_TILE_SKUS) {
    const defaultCode = textOf(tile.defaultCode);
    const name = textOf(tile.name);
    const label = textOf(tile.label);
    if (!defaultCode || !name) continue;
    if (blocked(defaultCode) || blocked(name) || blocked(label) || blocked(textOf(tile.brandSlug))) continue;
    out.push({ name, label, defaultCode });
  }
  return out;
}

function companyIdOf(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (Array.isArray(value) && typeof value[0] === "number" && Number.isFinite(value[0])) return value[0];
  return null;
}

function centsOf(value: unknown) {
  const price = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(price) || price <= 0) return null;
  return Math.round(price * 100);
}

/** Exact product name or label only. A near match stays unpriced. */
export function codeForBuilderLineName(name: string) {
  const key = norm(name);
  if (!key || blocked(name)) return null;
  const hits = sellableTiles().filter((tile) => norm(tile.name) === key || norm(tile.label) === key);
  if (hits.length !== 1) return null;
  return hits[0].defaultCode;
}

function priceBook(rows: unknown) {
  const book = new Map<string, number>();
  if (!Array.isArray(rows)) return book;
  const allowed = new Set(sellableTiles().map((tile) => tile.defaultCode));
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const code = textOf(record.defaultCode ?? record.default_code);
    if (!code || !allowed.has(code) || book.has(code) || blocked(code)) continue;
    if (companyIdOf(record.companyId ?? record.company_id) !== CN_QUOTE_COMPANY_ID) continue;
    const name = textOf(record.name);
    if (name && blocked(name)) continue;
    const cents = centsOf(record.listPriceZar ?? record.list_price);
    if (cents == null) continue;
    book.set(code, cents);
  }
  return book;
}

/**
 * Sum company-2 list prices when every selected line is an exact seeded product.
 * An empty build, a missing price, another company, or any unknown line holds.
 */
export function priceConfiguratorLines(lines: { name: string }[], rows: unknown): ConfiguratorPrice {
  if (!lines.length) return hold;
  const book = priceBook(rows);
  const seen = new Set<string>();
  let cents = 0;
  for (const line of lines) {
    const code = codeForBuilderLineName(line.name);
    if (!code || seen.has(code)) return hold;
    const lineCents = book.get(code);
    if (lineCents == null) return hold;
    seen.add(code);
    cents += lineCents;
  }
  if (cents <= 0) return hold;
  return { state: "live", currency: CPQ_CURRENCY, totalZar: cents / 100 };
}

export function priceForBuild(build: RifleBuild, rows: unknown) {
  return priceConfiguratorLines(buildLines(build), rows);
}

export function formatZar(amount: number) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: CPQ_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
