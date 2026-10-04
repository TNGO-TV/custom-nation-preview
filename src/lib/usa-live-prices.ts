/**
 * Typed facade for the curated /usa price shaper.
 * The rules live in usa-live-prices.mjs so the Worker and the dev API share them.
 */
import {
  CN_PRICE_COMPANY_ID as COMPANY,
  publicUsaPriceBody as priceBody,
  publicUsaPriceFailure as priceFailure,
  booksPriceAllowlist as allowlist,
  canonicalShelfQuoteLine as shelfLine,
  extendBooksPriceAllowlist as extendAllowlist,
  sellableUsaTiles as tiles,
  shapePublicUsaPriceItems as shapePublic,
  shapeUsaLivePrices as shapeRows,
  shelfKindForCategory as shelfKind,
  shelfProductsFromOdoo as shelfProducts,
  shelfSpecFamily as shelfFamily,
  usaProductShells as shells,
  withShelfLabels as shelfLabels,
  SHELF_KINDS as KINDS,
  SHELF_PRODUCT_FIELDS as SHELF_FIELDS,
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

export function shapeUsaLivePrices(rows: unknown, tiles?: unknown): UsaLivePriceItem[] {
  return shapeRows(rows, tiles) as UsaLivePriceItem[];
}

export function shapePublicUsaPriceItems(items: unknown, tiles?: unknown): UsaLivePriceItem[] {
  return shapePublic(items, tiles) as UsaLivePriceItem[];
}

export function usaProductShells(liveItems: unknown): UsaProductShell[] {
  return shells(liveItems) as UsaProductShell[];
}

export function publicUsaPriceBody(items: unknown, tiles?: unknown) {
  return priceBody(items, tiles) as {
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

export const SHELF_KINDS = KINDS as readonly string[];
export const SHELF_PRODUCT_FIELDS = SHELF_FIELDS as readonly string[];

export type ShelfKind = "actions" | "barrels" | "barreled-actions" | "optics" | "suppressors" | "triggers";

export type ShelfProduct = UsaSellableTile & {
  listPriceZar: number;
  shelf: ShelfKind;
  category: string;
};

export function shelfKindForCategory(value: unknown): ShelfKind | null {
  return shelfKind(value) as ShelfKind | null;
}

export function shelfSpecFamily(value: unknown): string {
  return shelfFamily(value) as string;
}

export function shelfProductsFromOdoo(rows: unknown, categories?: unknown): ShelfProduct[] {
  return shelfProducts(rows, categories) as ShelfProduct[];
}

export function extendBooksPriceAllowlist(extra: unknown): UsaSellableTile[] {
  return extendAllowlist(extra) as UsaSellableTile[];
}

export function withShelfLabels<T extends object>(
  items: T[],
  shelfTiles: unknown,
): Array<T & { shelf?: string; category?: string }> {
  return shelfLabels(items, shelfTiles) as Array<T & { shelf?: string; category?: string }>;
}

export function canonicalShelfQuoteLine(raw: unknown): { name: string; code: string; qty: 1 } | null {
  return shelfLine(raw) as { name: string; code: string; qty: 1 } | null;
}
