/**
 * Shopper copy for /usa. One customer price only.
 * Do not publish a price breakdown here.
 */

export type UsaBuyStageId = "ask" | "source" | "quote";

export type UsaBuyStage = {
  id: UsaBuyStageId;
  title: string;
  body: string;
  hold: string;
  placeholder: boolean;
};

export const usaBuyFlowIntro = {
  eyebrow: "How it works",
  title: "You buy.",
  subtitle: "We import.",
  body: "Pick a product at the rand price. We bring it into South Africa. You pay when you accept the quote.",
};

export const usaLivePriceCopy = {
  eyebrow: "USA",
  title: "Live prices.",
  subtitle: "In rand.",
  body: "These are the USA prices you can buy. Custom Nation facilitates the import into South Africa.",
  priceLabel: "Price",
  currencyName: "ZAR",
  priceHold: "Price when live",
  request: "Request this",
  signIn: "Sign in to request",
  unavailable: "Price when live",
  empty: "Price when live",
  loading: "Price loading",
  received: "Request sent. We'll quote the import.",
  aside: "",
  facilitates: "Custom Nation facilitates the import.",
};

export const usaBuyFlow: UsaBuyStage[] = [
  {
    id: "ask",
    title: "Choose",
    hold: "Rand",
    placeholder: false,
    body: "The price on the card is in rand.",
  },
  {
    id: "source",
    title: "We import",
    hold: "South Africa",
    placeholder: false,
    body: "Custom Nation facilitates the import into South Africa.",
  },
  {
    id: "quote",
    title: "You pay",
    hold: "On the quote",
    placeholder: false,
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
