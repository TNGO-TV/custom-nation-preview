/**
 * Typed facade. The seed and canonical line rules live in brand-tile-skus.mjs
 * so the Vite dev quote handler and the Worker quote API share one list.
 */
import {
  BRAND_TILE_SKUS as TILES,
  brandSlugForTileCode as slugForCode,
  brandTileForSlug as tileForSlug,
  canonicalBrandTileLines as canonicalLines,
  quoteLineCode as lineCode,
} from "./brand-tile-skus.mjs";

export type BrandTileSku = {
  brandSlug: string;
  label: string;
  /** Odoo product.product name (company 2). Sent as the quote line name. */
  name: string;
  defaultCode: string | null;
  productId: number | null;
  image?: string;
  status?: "NO_ODOO_SKU";
};

export type CanonicalBrandTileLine = { name: string; code: string; qty: number };

export const BRAND_TILE_SKUS = TILES as readonly BrandTileSku[];

export function brandTileForSlug(slug: string): BrandTileSku | null {
  return tileForSlug(slug) as BrandTileSku | null;
}

export function quoteLineCode(row: object): string | undefined {
  return lineCode(row) as string | undefined;
}

export function canonicalBrandTileLines(raw: unknown): CanonicalBrandTileLine[] {
  return canonicalLines(raw) as CanonicalBrandTileLine[];
}

export function brandSlugForTileCode(code: string): string | null {
  return slugForCode(code) as string | null;
}
