import data from "./catalogue-data.json";
import { money } from "./money";
import { applySalesToBrand } from "./brand-sales";

export type BrandPhoto = { src: string; caption: string };
export type BrandFilm = { title: string; url: string; description: string };

export type Brand = {
  slug: string;
  name: string;
  shortName: string;
  origin: string;
  categories: string[];
  description: string;
  headline: string;
  story: string[];
  logo: string;
  logoDark: boolean;
  logoWidth: number;
  logoHeight: number;
  sources: string[];
  relationship: "exclusive" | "associated";
  sortOrder: number;
  heroImage?: string;
  heroAlt?: string;
  heroFit?: "cover" | "contain";
  gallery?: BrandPhoto[];
  films?: BrandFilm[];
};

export type CollectionItem = {
  slug: string;
  name: string;
  brand: string;
  brandSlug: string;
  category: string;
  image: string;
  width: number;
  height: number;
  description: string;
  editorial?: string;
  imageAlt?: string;
  imageKind?: string;
  imageDark?: boolean;
  sku?: string;
  source?: string;
  photos?: string[];
  colours?: string[];
  calibres?: string[];
  inlets?: string[];
  priceCents?: number;
  currency?: string;
};

export type SpecialPublic = {
  slug: string;
  name: string;
  summary?: string;
  description?: string;
  image?: string;
  priceCents?: number;
  currency?: string;
  active?: boolean;
  sku?: string;
  highlights?: string[];
  terms?: string;
  sortOrder?: number;
};

export const brands = (data.brands as Brand[]).map(applySalesToBrand);
export const collection = (data as { collection?: CollectionItem[] }).collection ?? [];
export const exclusiveBrands = brands
  .filter((brand) => brand.relationship === "exclusive")
  .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
export const associatedBrands = brands
  .filter((brand) => brand.relationship === "associated")
  .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
export const allBrands = [...exclusiveBrands, ...associatedBrands];
export function brandPath(slug: string) {
  if (slug === "associated") return "/brands";
  return `/brands/${slug}`;
}
export const specials = ((data as { specials?: SpecialPublic[] }).specials ?? []).filter((s) => s.active !== false);
export function specialPriceLabel(priceCents?: number) {
  const cents = priceCents ?? 0;
  return cents > 0 ? money(cents) : "Quoted later";
}
export const normalizeSearch = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
