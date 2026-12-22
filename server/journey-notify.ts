/** Emails a client about an order-journey stage and reports what really happened, so staff are never told it went when it didn't. */
import { clientJourneyEmail, type JourneyMailInput } from "../src/lib/journey-mail.ts";
import type { JourneyEmailStatus } from "../src/lib/order-journey.ts";
import { mailConfigured, sendMail } from "./mailer.ts";

export async function sendJourneyEmail(to: string, input: JourneyMailInput): Promise<JourneyEmailStatus> {
  if (!to) return "no-address";
  if (!mailConfigured()) return "not-configured";
  try {
    const result = await sendMail({ to, ...clientJourneyEmail(input) });
    return result.ok ? "sent" : "failed";
  } catch {
    return "failed";
  }
}
