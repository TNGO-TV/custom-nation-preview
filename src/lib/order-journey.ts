/**
 * The 8 order-journey stages in the client's words. Shared by the client portal, the stage emails and
 * Operations, so what staff save is exactly what the client reads. Stage ids match JOURNEY_STEPS in
 * server/workspace-migration.ts.
 */
export type JourneyOrigin = "usa" | "europe" | "nz" | "local";

export type ClientJourneyStep = { id: string; label: string; detail: string };

const ORIGIN_PLACE: Record<Exclude<JourneyOrigin, "local">, string> = {
  usa: "the USA",
  europe: "Europe",
  nz: "New Zealand",
};

/** Staff milestone ticks, shown to the client under the stage they belong to (ticked ones only). */
const CHECK_LABELS: ReadonlyArray<{ id: string; step: string; label: string }> = [
  { id: "usa-order", step: "ordered", label: "Order placed with the supplier" },
  { id: "export-permit", step: "ordered", label: "Export permit and airfreight booked" },
  { id: "customs-cleared", step: "landed_ortambo", label: "Cleared customs" },
  { id: "dealer-registry", step: "dealer_saps_registry", label: "Loaded on the dealer’s SAPS registry" },
  { id: "dl-saps-217", step: "saps_271_issued", label: "SAPS 271 issued to you" },
  { id: "dfo-submitted", step: "licensing", label: "Application handed in at your DFO" },
  { id: "licence-approved", step: "licensing", label: "Licence approved" },
  { id: "collection-booked", step: "ready_for_collection", label: "Collection booked" },
];

export function asJourneyOrigin(value: unknown): JourneyOrigin {
  return value === "europe" || value === "nz" || value === "local" ? value : "usa";
}

/** Every stage for this origin, in order. Local orders skip the two import stages. */
export function clientJourneySteps(origin: JourneyOrigin): ClientJourneyStep[] {
  const imported: ClientJourneyStep[] = [];
  if (origin !== "local") {
    const place = ORIGIN_PLACE[origin];
    imported.push(
      { id: "shipped", label: `Left ${place}`, detail: `Your order has left ${place} and is on its way to South Africa.` },
      { id: "landed_ortambo", label: "Landed at OR Tambo", detail: "Your order is in South Africa. Customs clearance and the SAPS inspection come next." },
    );
  }
  return [
    { id: "ordered", label: "Order placed", detail: "Your order is confirmed and we are getting it ready." },
    ...imported,
    { id: "dealer_saps_registry", label: "At your dealer", detail: "Your order is with the partner dealer and loaded on their SAPS registry." },
    { id: "saps_271_issued", label: "SAPS 271 issued", detail: "Your SAPS 271 has been issued. You need it for your licence application." },
    { id: "licensing", label: "Licence in progress", detail: "Your firearm licence application is in progress." },
    { id: "ready_for_collection", label: "Ready for collection", detail: "Your order is ready for you to collect." },
    { id: "collected", label: "Collected", detail: "You have collected your order. Enjoy it." },
  ];
}

export function clientJourneyStep(stepId: string, origin: JourneyOrigin): ClientJourneyStep {
  const steps = clientJourneySteps(origin);
  return steps.find((s) => s.id === stepId) ?? clientJourneySteps("usa").find((s) => s.id === stepId) ?? steps[0];
}

export function parseJourneyChecks(raw: unknown): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  try {
    const parsed = JSON.parse(String(raw || "[]")) as unknown;
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function tickedMilestones(stepId: string, checks: string[]): string[] {
  return CHECK_LABELS.filter((c) => c.step === stepId && checks.includes(c.id)).map((c) => c.label);
}

/** One saved stage change, from the Operations audit log. */
export type JourneyUpdate = {
  id: string;
  step: string;
  note: string;
  created_at: string;
  /** Staff only: what happened to the client email for this save. */
  email?: JourneyEmailStatus | "";
  emailTo?: string;
};

export type JourneyEmailStatus = "sent" | "failed" | "no-address" | "not-configured" | "skipped";

/** What staff read after saving a stage. `ok` is false when an email was wanted but did not go out. */
export function journeyEmailNotice(status: JourneyEmailStatus, to: string): { ok: boolean; text: string } {
  if (status === "sent") return { ok: true, text: `Saved. Email sent to ${to}.` };
  if (status === "skipped") return { ok: true, text: "Saved. No email was sent." };
  if (status === "no-address") return { ok: false, text: "Saved, but this client has no email address, so nothing was sent." };
  return { ok: false, text: `Saved, but the email to ${to || "the client"} did not go out. Try again, or use WhatsApp.` };
}
