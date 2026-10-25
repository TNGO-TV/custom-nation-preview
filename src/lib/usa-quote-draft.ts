/**
 * A product (or a complete setup) picked in the SA–USA search, handed to the quote form on the same page.
 * Tiny external store so the two components stay independent.
 */
import { useSyncExternalStore } from "react";

export type UsaQuotePart = {
  role: string;
  id: string;
  name: string;
  brand: string;
  priceZar: number | null;
};

export type UsaQuoteDraft = {
  id: string;
  source: "rig" | "cn";
  name: string;
  brand: string;
  category: string;
  priceZar: number | null;
  code?: string;
  /** Extra parts chosen in "complete your setup" (the centre product is not repeated here). */
  parts?: UsaQuotePart[];
};

let draft: UsaQuoteDraft | null = null;
const listeners = new Set<() => void>();

export function setUsaQuoteDraft(next: UsaQuoteDraft | null) {
  draft = next;
  for (const fn of listeners) fn();
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function useUsaQuoteDraft(): UsaQuoteDraft | null {
  return useSyncExternalStore(subscribe, () => draft, () => null);
}

/** "Staccato" + "Staccato P" → "Staccato P"; "MDT" + "ACC Elite" → "MDT ACC Elite". */
export function productLabel(brand: string, name: string): string {
  const b = (brand || "").trim();
  const n = (name || "").trim();
  if (!b) return n;
  if (!n) return b;
  return n.toLowerCase().startsWith(b.toLowerCase()) ? n : `${b} ${n}`;
}

export function formatRand(value: number): string {
  return `R ${Math.round(value).toLocaleString("en-ZA").replace(/,/g, " ")}`;
}

/** Centre + parts, when every line has a figure; null when any line is "priced in your quote". */
export function draftTotalZar(d: UsaQuoteDraft): number | null {
  const lines = [d.priceZar, ...(d.parts || []).map((p) => p.priceZar)];
  if (lines.some((v) => v == null)) return null;
  return lines.reduce<number>((sum, v) => sum + (v || 0), 0);
}

/** Plain-text lines for the enquiry message. */
export function draftLines(d: UsaQuoteDraft): string[] {
  const label = productLabel;
  const price = (v: number | null) => (v ? ` — ${formatRand(v)} indicative` : "");
  const ref = d.code ? ` (${d.source === "rig" ? "RIG" : "CN"} ${d.code})` : "";
  const out = [`Product: ${label(d.brand, d.name)}${ref}${price(d.priceZar)}`];
  for (const part of d.parts || []) out.push(`  + ${part.role}: ${label(part.brand, part.name)} (RIG ${part.id.replace(/^rig:/, "")})${price(part.priceZar)}`);
  const total = draftTotalZar(d);
  if (total && (d.parts || []).length > 0) out.push(`Setup total shown: ${formatRand(total)} indicative`);
  return out;
}
