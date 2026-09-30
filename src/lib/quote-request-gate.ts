/**
 * Shopper quote button for /customise.
 * Submit stays hidden until a verified client is signed in
 * and steps 1-4 are complete.
 */

export type QuoteRequestInput = {
  signedIn: boolean;
  termsAccepted: boolean;
  stockReady: boolean;
  actionReady?: boolean;
  barrelReady?: boolean;
  triggerReady?: boolean;
};

/** Empty when the button may enable. Otherwise the shopper-facing reason. */
export function quoteRequestReason(input: QuoteRequestInput) {
  if (!input.signedIn) return "Register and sign in to submit a quote.";
  if (!input.stockReady) return "Complete the stock step to request a quote.";
  if (input.actionReady === false) return "Complete the action step to request a quote.";
  if (input.barrelReady === false) return "Complete the barrel step to request a quote.";
  if (input.triggerReady === false) return "Complete the trigger step to request a quote.";
  if (!input.termsAccepted) return "Accept the terms to request a quote.";
  return "";
}

export function quoteRequestEnabled(input: QuoteRequestInput) {
  return quoteRequestReason(input) === "";
}
