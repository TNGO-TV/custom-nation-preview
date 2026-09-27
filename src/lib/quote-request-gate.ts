/**
 * Shopper quote button for /sale, /customise, and the Ops configurator.
 * A staff session is not client sign-in. Pass `signedIn` only from
 * `signedInConfiguratorClient` (verified client cookie).
 * Enough selection is a finished stock. Action, barrel, trigger, and glass
 * may stay open. Contact fields are not a gate: the signed-in client record
 * is the quote identity.
 */

export type QuoteRequestInput = {
  signedIn: boolean;
  termsAccepted: boolean;
  stockReady: boolean;
};

/** Empty when the button may enable. Otherwise the shopper-facing reason. */
export function quoteRequestReason(input: QuoteRequestInput) {
  if (!input.signedIn) return "Register and sign in to submit a quote.";
  if (!input.stockReady && !input.termsAccepted) {
    return "Choose a stock and accept the terms to request a quote.";
  }
  if (!input.stockReady) return "Choose a stock to request a quote.";
  if (!input.termsAccepted) return "Accept the terms to request a quote.";
  return "";
}

export function quoteRequestEnabled(input: QuoteRequestInput) {
  return quoteRequestReason(input) === "";
}
