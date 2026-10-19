/**
 * Configurator customer price. Company 2 list_price only.
 * A selected line is priced only from the builder-field matrix
 * (src/lib/builder-books-matrix.mjs). Stock uses the model map.
 * Glass uses the accessory id. Any selected line without a code,
 * or without a company-2 list price, holds the whole build.
 */
import {
  accessoryDefaultCode,
  coreDefaultCode,
  flagstaffDefaultCode,
  haloDefaultCode,
  matrixDefaultCodes,
  phoenixDefaultCode,
  xyloDefaultCode,
} from "./builder-books-matrix.ts";
import { buildLines, type RifleBuild } from "./rifle-builder.ts";

export const CPQ_PRICE_HOLD = "Price on request";
export const CPQ_CURRENCY = "ZAR" as const;
export const CN_QUOTE_COMPANY_ID = 2;

const BLOCKED = /mission\s*first|missionfirst|\bmft\b/i;
const MATRIX_CODES = new Set(matrixDefaultCodes());

export type ConfiguratorPrice =
  | { state: "hold"; currency: "ZAR"; totalZar: null }
  | { state: "live"; currency: "ZAR"; totalZar: number };

const hold: ConfiguratorPrice = {
  state: "hold",
  currency: CPQ_CURRENCY,
  totalZar: null,
};

function textOf(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function blocked(value: string) {
  return BLOCKED.test(value);
}

function companyIdOf(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (
    Array.isArray(value) &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0])
  )
    return value[0];
  return null;
}

function centsOf(value: unknown) {
  const price =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : NaN;
  if (!Number.isFinite(price) || price <= 0) return null;
  return Math.round(price * 100);
}

function stockCode(build: RifleBuild) {
  if (
    blocked(build.stockFamily) ||
    blocked(build.stockModel) ||
    blocked(build.stockColour)
  )
    return null;
  if (build.stockFamily === "grayboe" && build.stockModel === "flagstaff") {
    return flagstaffDefaultCode(build.stockColour);
  }
  if (build.stockFamily === "grayboe" && build.stockModel === "halo") {
    return haloDefaultCode(build.stockColour);
  }
  if (build.stockFamily === "grayboe" && build.stockModel === "core") {
    return coreDefaultCode(build.stockColour);
  }
  if (build.stockFamily === "grayboe" && build.stockModel === "phoenix-2") {
    if (blocked(build.actionLength)) return null;
    return phoenixDefaultCode(build.actionLength, build.stockColour);
  }
  if (build.stockFamily === "xylo") {
    if (blocked(build.actionLength) || blocked(build.actionHand)) return null;
    return xyloDefaultCode(build.actionLength, build.actionHand);
  }
  return null;
}

function codeForSelectedLine(
  build: RifleBuild,
  line: { stepKey: string; id?: string },
) {
  if (line.id && blocked(line.id)) return null;
  if (line.stepKey === "stock") return stockCode(build);
  if (line.stepKey === "accessories") return accessoryDefaultCode(line.id);
  return null;
}

/**
 * Books codes for every selected line, in line order.
 * Null when the build is empty or any selected line is outside the matrix.
 */
export function codesForBuild(build: RifleBuild) {
  const lines = buildLines(build);
  if (!lines.length) return null;
  const codes: string[] = [];
  for (const line of lines) {
    if (blocked(line.name) || (line.id && blocked(line.id))) return null;
    const code = codeForSelectedLine(build, line);
    if (!code || blocked(code) || !MATRIX_CODES.has(code)) return null;
    codes.push(code);
  }
  if (new Set(codes).size !== codes.length) return null;
  return codes;
}

function priceBook(rows: unknown) {
  const book = new Map<string, number>();
  if (!Array.isArray(rows)) return book;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const record = row as Record<string, unknown>;
    const code = textOf(record.defaultCode ?? record.default_code);
    if (!code || !MATRIX_CODES.has(code) || book.has(code) || blocked(code))
      continue;
    if (
      companyIdOf(record.companyId ?? record.company_id) !== CN_QUOTE_COMPANY_ID
    )
      continue;
    const name = textOf(record.name);
    if (name && blocked(name)) continue;
    const cents = centsOf(record.listPriceZar ?? record.list_price);
    if (cents == null) continue;
    book.set(code, cents);
  }
  return book;
}

/**
 * Sum company-2 list prices when every selected line has a matrix code and a price.
 * An empty build, a missing price, another company, or any unmapped line holds.
 */
export function priceForBuild(
  build: RifleBuild,
  rows: unknown,
): ConfiguratorPrice {
  const codes = codesForBuild(build);
  if (!codes) return hold;
  const book = priceBook(rows);
  let cents = 0;
  for (const code of codes) {
    const lineCents = book.get(code);
    if (lineCents == null) return hold;
    cents += lineCents;
  }
  if (cents <= 0) return hold;
  return { state: "live", currency: CPQ_CURRENCY, totalZar: cents / 100 };
}

export function formatZar(amount: number) {
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: CPQ_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
