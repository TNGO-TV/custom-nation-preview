export const money = (cents: number) =>
  new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 2 }).format((cents || 0) / 100);

export const dateLabel = (value: string) =>
  value
    ? new Intl.DateTimeFormat("en-ZA", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Johannesburg" }).format(new Date(value))
    : "";

export const timeLabel = (value: string) =>
  new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Johannesburg",
  }).format(new Date(value));

export async function mutate(payload: Record<string, unknown>) {
  const response = await fetch("/api/workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Please try again.");
  return data;
}

export type JourneySub = { id: string; label: string; kind?: "download" | "upload" | "proof" | "check" };
export type JourneyStep = { status: string; summary: string; detail?: string; subs: JourneySub[] };

/** Client menu after payment. Next main step opens only when every sub-step is ticked. */
export const journeyGuide: JourneyStep[] = [
  {
    status: "Booking Confirmed",
    summary: "Booking Confirmed",
    subs: [
      { id: "quote-accepted", label: "Quote accepted" },
      { id: "invoice-sent", label: "Invoice sent" },
      { id: "payment-received", label: "Payment received" },
    ],
  },
  {
    status: "Journey begun",
    summary: "Journey to your dream rifle has begun",
    subs: [
      { id: "usa-order", label: "USA order completed" },
      { id: "export-permit-applied", label: "Export permit application submitted" },
    ],
  },
  {
    status: "SAPS Import Application Submitted",
    summary: "SAPS Import Application Submitted",
    subs: [
      { id: "saps-import-proof", label: "View SAPS submission", kind: "proof" },
      { id: "id-upload", label: "Copy of ID received", kind: "upload" },
      { id: "competency-upload", label: "Competency certificate received", kind: "upload" },
    ],
  },
  {
    status: "Export Permit Approved",
    summary: "Export Permit Approved",
    subs: [{ id: "export-permit-approved", label: "Export permit approved" }],
  },
  {
    status: "Import Permit Approved",
    summary: "Import Permit Approved",
    subs: [{ id: "import-permit-approved", label: "Import permit approved" }],
  },
  {
    status: "International Delivery Confirmed",
    summary: "International Delivery Confirmed",
    detail: "Your ETA appears here once the team confirms the date.",
    subs: [{ id: "air-freight-logged", label: "Order logged for air freight" }],
  },
  {
    status: "Order Arrived in South Africa",
    summary: "Order Arrived in South Africa",
    subs: [
      { id: "customs-cleared", label: "Customs cleared" },
      { id: "saps-cleared", label: "SAPS cleared" },
      { id: "secure-transport", label: "Secure transport to dealer booked" },
    ],
  },
  {
    status: "Arrived At Dealership",
    summary: "Arrived At Dealership",
    subs: [
      { id: "dl-saps-217", label: "Download SAPS 217", kind: "download" },
      { id: "dl-saps-350b", label: "Download SAPS 350B", kind: "download" },
      { id: "dl-motivation", label: "Download motivation letter", kind: "download" },
    ],
  },
  {
    status: "Submit at local DFO",
    summary: "Client to submit at local DFO",
    subs: [{ id: "dfo-proof", label: "Proof of DFO submission received", kind: "upload" }],
  },
  {
    status: "Collection",
    summary: "Collection",
    subs: [
      { id: "licence-approved", label: "Client licence was approved" },
      { id: "id-licence-register", label: "Client has provided ID, copy of licence and signed register" },
      { id: "taken-delivery", label: "Client has taken delivery" },
    ],
  },
];

export const journeyStages = journeyGuide.map((step) => step.status);

export function checksOf(journey: { checks?: string[] } | null | undefined) {
  return Array.isArray(journey?.checks) ? journey!.checks! : [];
}

export function stepIndexOf(status: string) {
  const i = journeyGuide.findIndex((s) => s.status === status);
  return i < 0 ? 0 : i;
}

export function stepComplete(step: JourneyStep, checks: string[]) {
  return step.subs.length > 0 && step.subs.every((s) => checks.includes(s.id));
}
