import { clientJourneyStep, type JourneyOrigin } from "./order-journey.ts";
import { ACCOUNT_URL, firstName, renderLayout, SALES_EMAIL, SALES_PHONE, SALES_WHATSAPP } from "./quote-mail.ts";
import { formatZaDate } from "./za-time.ts";

export type JourneyMailInput = {
  clientName: string;
  /** The journey title or order the client knows it by. */
  title: string;
  reference?: string;
  step: string;
  origin: JourneyOrigin;
  dealerName?: string;
  serials?: string;
  travelDate?: string;
  note?: string;
};

/** To the client: their order reached a new stage. */
export function clientJourneyEmail(input: JourneyMailInput): { subject: string; text: string; html: string } {
  const step = clientJourneyStep(input.step, input.origin);
  const title = input.title.trim() || "Your order";
  const facts: Array<[string, string]> = [
    ["Order", title],
    ...(input.reference && input.reference !== title ? [["Reference", input.reference] as [string, string]] : []),
    ["Stage", step.label],
    ...(input.travelDate && input.step !== "collected" ? [["Estimated date", formatZaDate(input.travelDate)] as [string, string]] : []),
    ...(input.dealerName ? [["Dealer", input.dealerName] as [string, string]] : []),
    ...(input.serials ? [["Serial number", input.serials] as [string, string]] : []),
  ];
  const { html, text } = renderLayout({
    eyebrow: "YOUR ORDER UPDATE",
    heading: step.label,
    intro: [`Hi ${firstName(input.clientName)},`, step.detail],
    facts,
    factsTitle: "Your order",
    buttons: [{ href: ACCOUNT_URL, label: "Track my order", primary: true }, { href: SALES_WHATSAPP, label: "WhatsApp us" }],
    note: { title: "FROM THE TEAM", body: (input.note || "").trim() },
    footer: `Questions? Reply to this email, write to ${SALES_EMAIL} or WhatsApp ${SALES_PHONE}. Custom Nation (Pty) Ltd, South Africa.`,
  });
  return { subject: `Order update: ${step.label} (${title})`.replace(/[\r\n]+/g, " ").slice(0, 200), text, html };
}
