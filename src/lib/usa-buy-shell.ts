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
  title: "Staff and preview path.",
  body: "Coming Soon stays on for the public house. This page maps the SA → USA request path so the team can walk it. It is not a live checkout. Shipping, customs and payment stay placeholders until Custom Nation confirms a quote.",
};

export const usaBuyFlowIntro = {
  eyebrow: "The path",
  title: "South Africa to the United States.",
  subtitle: "Then Custom Nation quotes.",
  body: "A request starts in South Africa. Custom Nation sources on the USA or Europe line when it can. You get one South African figure. Freight, customs and payment are confirmed on that quote — not published as a rate card here.",
};

export const usaBuyFlow: UsaBuyStage[] = [
  {
    id: "ask",
    title: "Ask from South Africa",
    hold: "Request",
    placeholder: false,
    body: "Name the maker, model or category. Off-catalogue items belong here. This is a conversation with Custom Nation, not a cart.",
  },
  {
    id: "source",
    title: "Source in the USA or Europe",
    hold: "If we can",
    placeholder: false,
    body: "Custom Nation confirms whether it can buy it on this line. If we cannot source it, we say so. No invented stock or lead times.",
  },
  {
    id: "quote",
    title: "One South African figure",
    hold: "We confirm",
    placeholder: false,
    body: "When we can help, you get one landed figure in rand. Custom Nation confirms it. That number is the quote — not a walkthrough of how it was built.",
  },
  {
    id: "ship",
    title: "Shipping",
    hold: "Quoted per request",
    placeholder: true,
    body: "Freight is not a published rate on this page. The quote says how the item moves. Until then this step stays a placeholder.",
  },
  {
    id: "customs",
    title: "Customs",
    hold: "Confirmed on the quote",
    placeholder: true,
    body: "Paperwork and statutory charges are confirmed with the quote. This page does not list duty, tax or clearance figures.",
  },
  {
    id: "pay",
    title: "Payment",
    hold: "After the quote",
    placeholder: true,
    body: "Payment is arranged once the quote is accepted. There is no public checkout and no invented fee or method on this shell.",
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
