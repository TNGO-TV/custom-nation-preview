/**
 * Staff/preview SA → USA buy path. Honest placeholders only.
 * Do not invent shipping rates, customs %, VAT %, or payment fees here.
 */

export type UsaBuyStageId = "ask" | "source" | "quote" | "ship" | "customs" | "pay";

export type UsaBuyStage = {
  id: UsaBuyStageId;
  title: string;
  body: string;
  hold: string;
  placeholder: boolean;
};

export const usaBuyPreviewNote = {
  kicker: "Preview · Coming Soon",
  title: "Staff path. Public house gated.",
  body: "Coming Soon stays on. This is the SA → USA path for the team to walk. Shipping, customs and payment stay placeholders until Custom Nation confirms a quote.",
};

export const usaBuyFlowIntro = {
  eyebrow: "The path",
  title: "Request. Source. Quote.",
  subtitle: "Then the landing.",
  body: "South Africa starts the request. Custom Nation sources in the USA or Europe when it can. One South African figure. Freight, customs and payment are confirmed on the quote.",
};

export const usaBuyFlow: UsaBuyStage[] = [
  {
    id: "ask",
    title: "Request",
    hold: "South Africa",
    placeholder: false,
    body: "Maker, model or category. Off-catalogue belongs here. Custom Nation takes the request. No public checkout.",
  },
  {
    id: "source",
    title: "Source",
    hold: "USA / EU",
    placeholder: false,
    body: "Custom Nation confirms the buy on this line. If we cannot source it, we say so. No invented stock.",
  },
  {
    id: "quote",
    title: "Quote",
    hold: "One figure",
    placeholder: false,
    body: "One landed figure in rand. Custom Nation confirms it. That number is the quote — not a walkthrough of how it was built.",
  },
  {
    id: "ship",
    title: "Shipping",
    hold: "Quoted per request",
    placeholder: true,
    body: "Freight is not a published rate. The quote says how the item moves.",
  },
  {
    id: "customs",
    title: "Customs",
    hold: "Confirmed on the quote",
    placeholder: true,
    body: "Paperwork and statutory charges are confirmed with the quote. This page does not list those figures.",
  },
  {
    id: "pay",
    title: "Payment",
    hold: "After the quote",
    placeholder: true,
    body: "Payment follows an accepted quote. There is no public checkout and no invented fee on this shell.",
  },
];

/** Public /usa copy must not walk shoppers through duty, VAT or margin math. */
export const PUBLIC_FORMULA_PATTERN =
  /\b(duty|ad\s*valorem|vat|margin)\s*(%|\d)|margin multiplier|how the price is built|\d+\s*[–-]\s*\d+\s*%|\d+\s*%/i;

export function publicUsaTextHasFormula(text: string) {
  return PUBLIC_FORMULA_PATTERN.test(text);
}

export function usaBuyShellPublicText() {
  return [
    usaBuyPreviewNote.kicker,
    usaBuyPreviewNote.title,
    usaBuyPreviewNote.body,
    usaBuyFlowIntro.eyebrow,
    usaBuyFlowIntro.title,
    usaBuyFlowIntro.subtitle,
    usaBuyFlowIntro.body,
    ...usaBuyFlow.flatMap((stage) => [stage.title, stage.body, stage.hold]),
  ].join("\n");
}
