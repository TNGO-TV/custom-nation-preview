/**
 * Shared types and pure helpers for the Custom Nation CMS v2, Media Library, News Cadence, and TNGO Shoppable Videos.
 */

export const CMS_KINDS = [
  "homepage",
  "brand",
  "go-custom",
  "special",
  "hotspot-banner",
  "news",
  "usa",
  "page",
  "tngo-video",
] as const;

export type CmsDocumentKind = (typeof CMS_KINDS)[number];
export type CmsDocumentStatus = "draft" | "scheduled" | "published" | "archived";

export const SYNDICATION_PARTNERS = [
  { id: "tngo", label: "tngo.tv" },
  { id: "shotbonus", label: "shotbonus.com" },
  { id: "ammosync", label: "ammosync.com" },
] as const;

export type SyndicationPartner = (typeof SYNDICATION_PARTNERS)[number]["id"];

export type TngoVideoSourceType = "tngo" | "hls" | "mp4" | "stream" | "youtube";

export type TngoShoppableItem = {
  id: string;
  title: string;
  brand: string;
  image?: string;
  timecodeSeconds?: number | null;
  storeProductSlug?: string;
  storeShelf?: string;
  brandHref?: string;
  priceCents?: number | null;
  ctaMode?: "auto" | "quote";
};

export type TngoVideoDoc = {
  slug: string;
  title: string;
  subtitle?: string;
  sourceType: TngoVideoSourceType;
  sourceUrl: string;
  posterImage?: string;
  posterAlt?: string;
  placements: string[]; // e.g. "homepage", "brand:mdt", "news:my-article"
  items: TngoShoppableItem[];
};

export type CmsDocumentRecord = {
  id: string;
  kind: CmsDocumentKind;
  slug: string;
  title: string;
  status: CmsDocumentStatus;
  draft: Record<string, unknown>;
  published: Record<string, unknown> | null;
  scheduledAt: string | null;
  source: "cms" | "notion" | "seed";
  cmsEdited: boolean;
  revision: number;
  publishedRevision: number | null;
  updatedAt: string;
  updatedBy: string;
  publishedAt: string | null;
  archivedAt: string | null;
};

/** Extract a valid Google Drive file ID from a share URL or raw ID. Returns null if invalid. */
export function extractGoogleDriveFileId(input: string): string | null {
  const raw = String(input || "").trim();
  if (!raw) return null;
  if (/^[A-Za-z0-9_-]{20,80}$/.test(raw)) return raw;
  try {
    const url = new URL(raw);
    if (!/(^|\.)drive\.google\.com$/i.test(url.hostname) && !/(^|\.)docs\.google\.com$/i.test(url.hostname)) {
      return null;
    }
    const fileMatch = url.pathname.match(/\/file\/d\/([A-Za-z0-9_-]{20,80})/);
    if (fileMatch) return fileMatch[1];
    const idParam = url.searchParams.get("id");
    if (idParam && /^[A-Za-z0-9_-]{20,80}$/.test(idParam)) return idParam;
    return null;
  } catch {
    return null;
  }
}

export type NewsCadenceSlot = {
  id: string;
  label: string;
  scheduledAt: string; // ISO string in SAST (+02:00)
};

/**
 * Compute upcoming Mon–Fri publishing slots in South African Standard Time (Africa/Johannesburg, UTC+2):
 * Monday x2 (08:00, 14:00), Tuesday (09:00), Wednesday (09:00), Thursday (09:00), Friday Roundup (09:00).
 */
export function computeMonFriCadenceSlots(baseDate: Date = new Date()): NewsCadenceSlot[] {
  const pad = (n: number) => String(n).padStart(2, "0");
  // Move to next Monday if weekend, otherwise start from current week's Monday
  // Shift to SAST wall-clock (UTC+2, no DST) so the weekday/date are South African, not UTC.
  const d = new Date(baseDate.getTime() + 2 * 60 * 60 * 1000);
  const day = d.getUTCDay(); // 0=Sun,1=Mon...6=Sat
  const offsetToMon = day === 0 ? 1 : day === 6 ? 2 : 1 - day;
  d.setUTCDate(d.getUTCDate() + offsetToMon);

  const slot = (addDays: number, hour: number, id: string, label: string): NewsCadenceSlot => {
    const dt = new Date(d.getTime());
    dt.setUTCDate(dt.getUTCDate() + addDays);
    const y = dt.getUTCFullYear();
    const m = pad(dt.getUTCMonth() + 1);
    const dd = pad(dt.getUTCDate());
    return { id, label, scheduledAt: `${y}-${m}-${dd}T${pad(hour)}:00:00+02:00` };
  };

  return [
    slot(0, 8, "mon-1", "Monday — Story #1 (08:00 SAST)"),
    slot(0, 14, "mon-2", "Monday — Story #2 (14:00 SAST)"),
    slot(1, 9, "tue", "Tuesday Story (09:00 SAST)"),
    slot(2, 9, "wed", "Wednesday Story (09:00 SAST)"),
    slot(3, 9, "thu", "Thursday Story (09:00 SAST)"),
    slot(4, 9, "fri", "Friday Roundup & Weekend Competition Line-Up (09:00 SAST)"),
  ];
}

/** Heuristic: given sampled RGBA corner pixels [r,g,b,a][], return true if >= 75% are near-pure white (>= 245). */
export function isLikelyWhiteBackground(cornerRgba: ReadonlyArray<readonly [number, number, number, number]>): boolean {
  if (!cornerRgba.length) return false;
  let whiteCount = 0;
  for (const [r, g, b, a] of cornerRgba) {
    if (a > 200 && r >= 245 && g >= 245 && b >= 245) whiteCount += 1;
  }
  return whiteCount / cornerRgba.length >= 0.75;
}
