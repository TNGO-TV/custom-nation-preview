/**
 * Pure helpers for the TNGO TV Shoppable Video Player.
 * Never imports any store module so it stays completely safe inside the public bundle.
 */
import type { TngoShoppableItem, TngoVideoSourceType } from "./cms-v2-types.ts";

export type ResolvedEmbed = {
  mode: "video" | "iframe";
  src: string;
};

function isSafeHttpsOrSiteMedia(raw: string): boolean {
  const s = String(raw || "").trim();
  if (!s) return false;
  if (s.startsWith("/videos/") || s.startsWith("/images/")) return true;
  try {
    const url = new URL(s);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function resolveVideoEmbed(sourceType: TngoVideoSourceType, sourceUrl: string): ResolvedEmbed | null {
  const raw = String(sourceUrl || "").trim();
  if (!isSafeHttpsOrSiteMedia(raw)) return null;

  if (sourceType === "mp4" || sourceType === "hls") {
    return { mode: "video", src: raw };
  }

  if (sourceType === "youtube") {
    try {
      const url = new URL(raw);
      let id = "";
      if (url.hostname.includes("youtu.be")) {
        id = url.pathname.replace(/^\/+/, "").split("/")[0] || "";
      } else if (url.pathname.startsWith("/embed/")) {
        id = url.pathname.slice("/embed/".length).split("/")[0] || "";
      } else if (url.pathname.startsWith("/shorts/")) {
        id = url.pathname.slice("/shorts/".length).split("/")[0] || "";
      } else {
        id = url.searchParams.get("v") || "";
      }
      if (!/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
      return { mode: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}?rel=0` };
    } catch {
      return null;
    }
  }

  // TNGO TV or Cloudflare Stream HTTPS embed
  return { mode: "iframe", src: raw };
}

export type ShoppableAction = {
  kind: "store" | "quote";
  label: string;
  href: string;
  brandHref: string;
};

/**
 * Resolve what clicking a shoppable item does.
 * Critical invariant: NEVER emit any `/store` URL when `storeVisible` is false!
 */
export function resolveShoppableAction(
  item: TngoShoppableItem,
  options: { storeVisible: boolean },
): ShoppableAction {
  const safeBrandHref = item.brandHref && /^\/[A-Za-z0-9/_-]+$/.test(item.brandHref) ? item.brandHref : "/brands";
  const hasPrice = typeof item.priceCents === "number" && Number.isFinite(item.priceCents) && item.priceCents > 0;
  const shelf = item.storeShelf && /^[a-z0-9-]+$/.test(item.storeShelf) ? item.storeShelf : "accessories";
  const slug = item.storeProductSlug && /^[a-z0-9-]+$/.test(item.storeProductSlug) ? item.storeProductSlug : "";

  if (options.storeVisible && item.ctaMode !== "quote" && slug && hasPrice) {
    return {
      kind: "store",
      label: "View component",
      href: `/store/${shelf}/${slug}`,
      brandHref: safeBrandHref,
    };
  }
  return {
    kind: "quote",
    label: "Get Quote",
    href: safeBrandHref,
    brandHref: safeBrandHref,
  };
}

export function activeItemAtTime(
  items: readonly TngoShoppableItem[],
  currentTimeSeconds: number,
): TngoShoppableItem | null {
  let active: TngoShoppableItem | null = null;
  for (const item of items) {
    if (typeof item.timecodeSeconds !== "number" || !Number.isFinite(item.timecodeSeconds)) continue;
    if (item.timecodeSeconds <= currentTimeSeconds) {
      if (!active || (active.timecodeSeconds ?? -1) <= item.timecodeSeconds) {
        active = item;
      }
    }
  }
  return active;
}

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, "0")}`;
}

export function formatSingleZar(priceCents: number | null | undefined): string {
  if (typeof priceCents !== "number" || !Number.isFinite(priceCents) || priceCents <= 0) return "Get Quote";
  return `R ${(priceCents / 100).toLocaleString("en-ZA", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}
