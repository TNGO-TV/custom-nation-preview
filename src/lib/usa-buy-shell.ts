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
  title: "Booking confirmed.",
  subtitle: "Import arranged.",
  body: "Prices are shown in rand. When you accept a quote, your booking is confirmed and Custom Nation arranges the import into South Africa.",
};

export const usaLivePriceCopy = {
  eyebrow: "USA",
  title: "Live prices.",
  subtitle: "In rand.",
  body: "Prices appear on these cards when live. Custom Nation arranges the import into South Africa.",
  priceLabel: "Price",
  currencyName: "ZAR",
  priceHold: "Price when live",
  request: "Request a quote",
  signIn: "Sign in to request",
  unavailable: "Price when live",
  empty: "Price when live",
  loading: "Price loading",
  received: "Request received. We will send your quote.",
  aside: "",
  facilitates: "Custom Nation arranges the import.",
};

export const usaBuyFlow: UsaBuyStage[] = [
  {
    id: "ask",
    title: "Browse",
    hold: "Quoted",
    placeholder: false,
    body: "Live prices are shown in rand.",
  },
  {
    id: "source",
    title: "Import arranged",
    hold: "Imported",
    placeholder: false,
    body: "Custom Nation arranges the import into South Africa.",
  },
  {
    id: "quote",
    title: "Booking confirmed",
    hold: "Confirmed",
    placeholder: false,
    body: "Payment follows when you accept the quote.",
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
