import data from "./hotspot-banner-data.json";
import { safeMedia } from "./cms-media";

/** Standard hotspot banner. Not a preference — the only canvas. */
export const HOTSPOT_BANNER_WIDTH = 1600;
export const HOTSPOT_BANNER_HEIGHT = 500;
/** The sale page always reserves this many 1600×500 canvases. */
export const SALES_HOTSPOT_SLOTS = 5;

export type HotspotPin = {
  id: string;
  x: number;
  y: number;
  name: string;
  price: string;
  href: string;
  image: string;
};

export type HotspotBanner = {
  slug: string;
  name: string;
  artwork: string;
  width: typeof HOTSPOT_BANNER_WIDTH;
  height: typeof HOTSPOT_BANNER_HEIGHT;
  active: boolean;
  sortOrder: number;
  pins: HotspotPin[];
};

const pinId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function percent(value: unknown) {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.round(Math.min(100, Math.max(0, n)) * 100) / 100;
}

export function asHotspotPin(value: unknown): HotspotPin | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const id = text(row.id, 40);
  const name = text(row.name, 120);
  const x = percent(row.x);
  const y = percent(row.y);
  const href = text(row.href, 2048);
  const image = text(row.image, 2048);
  if (!pinId.test(id) || !name || x === null || y === null) return null;
  if (href && !safePinHref(href)) return null;
  if (image && !safeMedia(image)) return null;
  return { id, x, y, name, price: text(row.price, 40), href, image };
}

export function safePinHref(value: string) {
  if (!value) return true;
  // Site path, optionally with an in-page anchor (/brands/mdt#acc-elite). No query strings.
  if (value.startsWith("/")) {
    const [path, fragment, extra] = value.split("#");
    if (extra !== undefined || (fragment !== undefined && !/^[a-z0-9][a-z0-9-]{0,79}$/.test(fragment))) return false;
    return !path.startsWith("//") && !path.includes("..") && !path.includes("\\") && !path.includes("?");
  }
  return safeMedia(value) && value.startsWith("https://");
}

/** Reject anything that is not the 1600×500 standard. */
export function asHotspotBanner(value: unknown): HotspotBanner | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (row.width !== HOTSPOT_BANNER_WIDTH || row.height !== HOTSPOT_BANNER_HEIGHT) return null;
  const slug = text(row.slug, 100);
  const name = text(row.name, 120);
  if (!pinId.test(slug) || !name) return null;
  const artwork = text(row.artwork, 2048);
  if (artwork && !safeMedia(artwork)) return null;
  if (!Array.isArray(row.pins) || row.pins.length > 24) return null;
  const pins = row.pins.map(asHotspotPin);
  if (pins.some((pin) => !pin)) return null;
  const sortOrder = Number(row.sortOrder);
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100000) return null;
  return {
    slug,
    name,
    artwork,
    width: HOTSPOT_BANNER_WIDTH,
    height: HOTSPOT_BANNER_HEIGHT,
    active: row.active !== false,
    sortOrder,
    pins: pins as HotspotPin[],
  };
}

export function asPublishedHotspotBanners(values: unknown[]): HotspotBanner[] {
  const banners: HotspotBanner[] = [];
  for (const value of values) {
    const banner = asHotspotBanner(value);
    if (!banner?.active || !banner.artwork) continue;
    banners.push(banner);
  }
  return banners.sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export function staticHotspotBanners(): HotspotBanner[] {
  const rows = (data as { banners?: unknown[] }).banners ?? [];
  return asPublishedHotspotBanners(rows);
}

/**
 * A published banner saved without pins (artwork only) keeps the seed pins for the same slug,
 * so the dots never disappear because the CMS copy is bare. Published pins always win.
 */
export function withSeedPins(banners: HotspotBanner[], seeds: HotspotBanner[] = staticHotspotBanners()): HotspotBanner[] {
  return banners.map((banner) => {
    if (banner.pins.length) return banner;
    const seed = seeds.find((item) => item.slug === banner.slug);
    return seed?.pins.length ? { ...banner, pins: seed.pins } : banner;
  });
}

/** Published banners (with seed pins filled in) for the given slugs; seed banners fill any slug not yet published. */
export function hotspotBannersFor(slugs: readonly string[], published: HotspotBanner[], seeds: HotspotBanner[] = staticHotspotBanners()): HotspotBanner[] {
  const merged = withSeedPins(published, seeds);
  return slugs.flatMap((slug) => {
    const banner = merged.find((b) => b.slug === slug) ?? seeds.find((b) => b.slug === slug);
    return banner ? [banner] : [];
  });
}
