import { HOTSPOT_BANNER_HEIGHT, HOTSPOT_BANNER_WIDTH } from "./hotspot-banner";
import { ORDER_TERMS_HEADING, ORDER_TERMS_ITEMS } from "./order-terms";
import type { SpecialPublic } from "./catalogue";

function slugifyPinId(raw: unknown, fallbackIndex: number): string {
  const cleaned = String(raw || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return cleaned || `pin-${fallbackIndex + 1}`;
}

/**
 * Normalizes a CMS Hotspot Editor document ({ image, pins: [{ id, label, x, y, href }] })
 * into the strict 1600x500 HotspotBanner schema expected by asPublishedHotspotBanners().
 */
export function normalizeCmsHotspotBanner(raw: unknown, index = 0): Record<string, unknown> | null {
  if (!raw || typeof raw !== "object") return null;
  const row = raw as Record<string, unknown>;
  const artwork = typeof row.artwork === "string" && row.artwork.trim()
    ? row.artwork.trim()
    : typeof row.image === "string" && row.image.trim()
      ? row.image.trim()
      : "";
  const rawPins = Array.isArray(row.pins) ? row.pins : [];
  const pins = rawPins.map((p, idx) => {
    const pin = p && typeof p === "object" ? (p as Record<string, unknown>) : {};
    const name = String(pin.name || pin.label || "").trim().slice(0, 120);
    return {
      id: slugifyPinId(pin.id, idx),
      name,
      x: Number(pin.x ?? 50),
      y: Number(pin.y ?? 50),
      href: typeof pin.href === "string" ? pin.href.trim() : "",
      price: typeof pin.price === "string" ? pin.price.trim() : "",
      image: typeof pin.image === "string" ? pin.image.trim() : "",
    };
  });
  const sortOrder = Number.isInteger(Number(row.sortOrder)) && Number(row.sortOrder) >= 0 ? Number(row.sortOrder) : index * 10;
  return {
    ...row,
    slug: String(row.slug || "").trim(),
    name: String(row.name || row.title || "").trim(),
    artwork,
    width: HOTSPOT_BANNER_WIDTH,
    height: HOTSPOT_BANNER_HEIGHT,
    active: row.active !== false,
    sortOrder,
    pins,
  };
}

/**
 * Normalizes a CMS Special document so priceZar (Rand) converts cleanly to priceCents (cents)
 * and active defaults to true.
 */
export function normalizeCmsSpecial(raw: Record<string, unknown>, existing?: SpecialPublic): SpecialPublic {
  const slug = String(raw.slug || existing?.slug || "").trim();
  const hasPriceCents = typeof raw.priceCents === "number" && Number.isFinite(raw.priceCents);
  const hasPriceZar = raw.priceZar !== null && raw.priceZar !== undefined && raw.priceZar !== "" && Number.isFinite(Number(raw.priceZar));
  const priceCents = hasPriceCents
    ? Math.round(Number(raw.priceCents))
    : hasPriceZar
      ? Math.round(Number(raw.priceZar) * 100)
      : existing?.priceCents;
  return {
    ...(existing || {}),
    ...(raw as unknown as SpecialPublic),
    slug,
    name: String(raw.name || raw.title || existing?.name || slug),
    active: raw.active !== false,
    ...(priceCents !== undefined ? { priceCents } : {}),
  };
}

/** Resolves homepage headline lines from either CMS `lines` array or `heroTitle` string. */
export function homepageLinesFromCms(cmsHomepage: Record<string, unknown> | null | undefined, fallback: readonly string[]): string[] {
  if (Array.isArray(cmsHomepage?.lines) && cmsHomepage.lines.length > 0) {
    return cmsHomepage.lines.map((line) => String(line));
  }
  if (typeof cmsHomepage?.heroTitle === "string" && cmsHomepage.heroTitle.trim()) {
    const raw = cmsHomepage.heroTitle.trim();
    const byLine = raw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    if (byLine.length > 1) return byLine;
    return [raw];
  }
  return [...fallback];
}

function buildOrderTermsMarkdown(): string {
  const lines: string[] = [`## ${ORDER_TERMS_HEADING}`, ""];
  for (const item of ORDER_TERMS_ITEMS) {
    lines.push(`${item.number}. ${item.text}`);
    if (item.subitems?.length) {
      for (const sub of item.subitems) {
        lines.push(`   - **${sub.label}.** ${sub.text}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n").trim();
}

/** Guarantees Jonathan's verbatim 5-point Order & Import Acknowledgment can never be omitted from /terms. */
export function ensureTermsHasOrderAcknowledgment(markdown: string): string {
  const clean = markdown.trim();
  if (clean.includes(ORDER_TERMS_HEADING)) return clean;
  return `${clean}\n\n---\n\n${buildOrderTermsMarkdown()}`;
}
