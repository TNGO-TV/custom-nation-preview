/**
 * Shared navigation constants, plain-English error formatter, and fetch helper for the 6-screen Operations back office.
 */

export type OperationsTabId = "inbox" | "orders" | "clients" | "website" | "store" | "settings";

export const OPERATIONS_NAV: readonly { id: OperationsTabId; label: string; description: string }[] = [
  { id: "inbox", label: "Inbox", description: "New enquiries, quotes, store orders, and client messages" },
  { id: "orders", label: "Orders", description: "Quotes, EFT invoices, payments, delivery journeys, and documents" },
  { id: "clients", label: "Clients", description: "Client profiles, order history, and licensing paperwork status" },
  { id: "website", label: "Website", description: "Edit and publish every page, brand, special, hotspot, news, media, and TNGO videos" },
  { id: "store", label: "Store & Prices", description: "Store components, shelves, Featured, catalogue prices, configurator, and SA–USA rates" },
  { id: "settings", label: "Settings", description: "Connections health, staff roles, EFT banking details, automation, and audit log" },
] as const;

export const JOURNEY_STEP_OPTIONS = [
  { id: "ordered", label: "Ordered", importOnly: false },
  { id: "shipped", label: "Shipped from USA / Europe / NZ", importOnly: true },
  { id: "landed_ortambo", label: "Landed at OR Tambo", importOnly: true },
  { id: "dealer_saps_registry", label: "Loaded on SAPS Registry (Partner Dealer)", importOnly: false },
  { id: "saps_271_issued", label: "SAPS 271 Issued", importOnly: false },
  { id: "licensing", label: "Licensing in Progress", importOnly: false },
  { id: "ready_for_collection", label: "Ready for Collection", importOnly: false },
  { id: "collected", label: "Collected", importOnly: false },
] as const;

/**
 * Turn any thrown error or API failure into calm, plain-English staff copy.
 * Never leaks SQL errors, stack traces, or filesystem paths into the UI.
 */
export function formatStaffError(err: unknown): string {
  const raw = err instanceof Error ? err.message : typeof err === "string" ? err : "";
  const text = raw.trim();
  if (!text) return "We could not complete that request right now. Please try again.";
  if (/UNIQUE constraint|CONFLICT|409/i.test(text)) {
    return "That record already exists or was updated by someone else. Please refresh and try again.";
  }
  if (/SQLITE_|D1_ERROR|syntax error|at\s+\S+:\d+|\/home\/|\/var\/|\/src\/|\/server\/|ECONN|TypeError|ReferenceError|RangeError|JSON\.parse/i.test(text)) {
    return "We could not complete that request right now. Please try again.";
  }
  return text.length > 220 ? `${text.slice(0, 217)}…` : text;
}

export async function opsFetch<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    headers: {
      accept: "application/json",
      ...(init?.body && !(init.body instanceof FormData) ? { "content-type": "application/json" } : {}),
      ...(init?.headers || {}),
    },
    ...init,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(formatStaffError((data as { error?: string }).error || `Request failed (${res.status}).`));
  }
  return data as T;
}

export function formatZar(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || !Number.isFinite(Number(cents))) return "Get Quote";
  const rands = Number(cents) / 100;
  return `R ${rands.toLocaleString("en-ZA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toLocaleDateString("en-ZA", { day: "numeric", month: "short", year: "numeric" });
}
