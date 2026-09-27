/**
 * Typed facade for the curated /usa price shaper.
 * The rules live in usa-live-prices.mjs so the Worker and the dev API share them.
 */
import {
  CN_PRICE_COMPANY_ID as COMPANY,
  publicUsaPriceBody as priceBody,
  publicUsaPriceFailure as priceFailure,
  booksPriceAllowlist as allowlist,
  sellableUsaTiles as tiles,
  shapePublicUsaPriceItems as shapePublic,
  shapeUsaLivePrices as shapeRows,
  usaProductShells as shells,
  USA_LIVE_CURRENCY as CURRENCY,
  USA_TILE_PRICE_FIELDS as FIELDS,
} from "./usa-live-prices.mjs";

export const USA_LIVE_CURRENCY = CURRENCY;
export const CN_PRICE_COMPANY_ID = COMPANY;
export const USA_TILE_PRICE_FIELDS = FIELDS as readonly string[];

export type UsaSellableTile = {
  brandSlug: string;
  label: string;
  name: string;
  defaultCode: string;
  image?: string;
};

export type UsaLivePriceItem = UsaSellableTile & {
  listPriceZar: number;
};

export type UsaProductShell = UsaSellableTile & {
  listPriceZar: number | null;
};

export function sellableUsaTiles(): UsaSellableTile[] {
  return tiles() as UsaSellableTile[];
}

/** Brand tiles plus builder-matrix codes. /usa shells stay on sellableUsaTiles(). */
export function booksPriceAllowlist(): UsaSellableTile[] {
  return allowlist() as UsaSellableTile[];
}

export function shapeUsaLivePrices(rows: unknown): UsaLivePriceItem[] {
  return shapeRows(rows) as UsaLivePriceItem[];
}

export function shapePublicUsaPriceItems(items: unknown): UsaLivePriceItem[] {
  return shapePublic(items) as UsaLivePriceItem[];
}

export function usaProductShells(liveItems: unknown): UsaProductShell[] {
  return shells(liveItems) as UsaProductShell[];
}

export function publicUsaPriceBody(items: unknown) {
  return priceBody(items) as {
    ok: true;
    currency: "ZAR";
    companyId: 2;
    items: UsaLivePriceItem[];
  };
}

export function publicUsaPriceFailure() {
  return priceFailure() as {
    ok: false;
    currency: "ZAR";
    items: [];
    error: string;
  };
}
