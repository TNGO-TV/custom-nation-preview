/**
 * Staff/preview SA → USA buy path. Honest placeholders only.
 * Do not invent shipping rates or a public price breakdown here.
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
  title: "Live prices. Import facilitated.",
  body: "Coming Soon stays on. This page shows live rand prices for a curated USA line. Custom Nation facilitates the import. Shipping, customs and payment stay confirmed on the quote.",
};

export const usaBuyFlowIntro = {
  eyebrow: "The path",
  title: "Request. We import.",
  subtitle: "Then the landing.",
  body: "South African buyers start from a live rand price. Custom Nation facilitates the import. Freight, customs and payment are confirmed on the quote.",
};

export const usaLivePriceCopy = {
  eyebrow: "The line",
  title: "USA products.",
  subtitle: "Live rand prices.",
  body: "Each card is a USA product on this line. The price slot shows the live sales price in rand when Books has it. Custom Nation facilitates the import — paperwork and landing — when you request an item.",
  priceLabel: "Sales price",
  currencyName: "ZAR",
  priceHold: "Live price unavailable.",
  request: "Request this item",
  signIn: "Sign in to request",
  unavailable: "Live prices are unavailable right now. Custom Nation is not showing stand-in figures.",
  empty: "No live prices are published for this line right now.",
  loading: "Checking the live price.",
  received: "Request received. Operations reviews it before the import quote.",
  aside: "The calculator further down is a sample estimate. It is not these product prices.",
  facilitates: "Custom Nation facilitates the import.",
};

export const usaBuyFlow: UsaBuyStage[] = [
  {
    id: "ask",
    title: "Request",
    hold: "South Africa",
    placeholder: false,
    body: "Request the item at the live rand price. Custom Nation takes the request. Payment follows an accepted quote.",
  },
  {
    id: "source",
    title: "Source",
    hold: "USA / EU",
    placeholder: false,
    body: "Custom Nation confirms the USA source and facilitates the import. If we cannot source it, we say so.",
  },
  {
    id: "quote",
    title: "Quote",
    hold: "One figure",
    placeholder: false,
    body: "One customer price in rand. Custom Nation confirms a quote. That number is the quote — not a walkthrough of how it was built.",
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
    body: "Payment follows an accepted quote.",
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
    usaLivePriceCopy.eyebrow,
    usaLivePriceCopy.title,
    usaLivePriceCopy.subtitle,
    usaLivePriceCopy.body,
    usaLivePriceCopy.priceLabel,
    usaLivePriceCopy.currencyName,
    usaLivePriceCopy.priceHold,
    usaLivePriceCopy.request,
    usaLivePriceCopy.signIn,
    usaLivePriceCopy.unavailable,
    usaLivePriceCopy.empty,
    usaLivePriceCopy.loading,
    usaLivePriceCopy.received,
    usaLivePriceCopy.aside,
    usaLivePriceCopy.facilitates,
    ...usaBuyFlow.flatMap((stage) => [stage.title, stage.body, stage.hold]),
  ].join("\n");
}
