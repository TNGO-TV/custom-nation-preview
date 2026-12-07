/**
 * South African time (Africa/Johannesburg, UTC+2, no daylight saving) is Custom Nation's main time zone.
 *
 * Every public date and time is formatted with this zone explicitly. The Worker renders in UTC and the
 * browser hydrates in the visitor's own zone; formatting without an explicit zone makes the two strings
 * differ near midnight and React throws hydration error #418.
 */
export const ZA_TIME_ZONE = "Africa/Johannesburg";

const ZA_OFFSET_MS = 2 * 60 * 60 * 1000;

/** Date-only values ("2026-12-06") are pinned to midday SAST so they never slip a day in any zone. */
export function parseZaDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const text = String(value).trim();
  const d = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T12:00:00+02:00`) : new Date(text);
  return Number.isNaN(d.getTime()) ? null : d;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(options: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify(options);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-ZA", { ...options, timeZone: ZA_TIME_ZONE });
    formatters.set(key, f);
  }
  return f;
}

/** "6 December 2026" in SAST. */
export function formatZaDate(
  value: string | number | Date | null | undefined,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
): string {
  const d = parseZaDate(value);
  if (!d) return typeof value === "string" ? value.slice(0, 10) : "";
  return formatter(options).format(d);
}

/** "6 Dec 2026" in SAST. */
export function formatZaShortDate(value: string | number | Date | null | undefined): string {
  return formatZaDate(value, { day: "numeric", month: "short", year: "numeric" });
}

/** "6 Dec, 14:05" in SAST. */
export function formatZaDateTime(value: string | number | Date | null | undefined): string {
  return formatZaDate(value, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

/** The calendar year in South Africa right now (footer copyright). */
export function zaYear(now: Date = new Date()): number {
  return new Date(now.getTime() + ZA_OFFSET_MS).getUTCFullYear();
}

/** "2026-12-06": the calendar date in South Africa. */
export function zaDateISO(now: Date = new Date()): string {
  return new Date(now.getTime() + ZA_OFFSET_MS).toISOString().slice(0, 10);
}
