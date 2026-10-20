/**
 * A product picked in the SA–USA search, handed to the "send a link" quote form on the same page.
 * Tiny external store so the two components stay independent.
 */
import { useSyncExternalStore } from "react";

export type UsaQuoteDraft = {
  id: string;
  source: "rig" | "cn";
  name: string;
  brand: string;
  category: string;
  priceZar: number | null;
  code?: string;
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

export function formatRand(value: number): string {
  return `R ${Math.round(value).toLocaleString("en-ZA").replace(/,/g, " ")}`;
}
