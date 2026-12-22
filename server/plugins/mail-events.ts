import { definePlugin } from "nitro";
import { mailRoutes } from "../mailer.ts";
import { handleMailEvent, type MailEvent } from "../staff-alerts.ts";

type QueueEvent = { batch?: { queue?: string; messages?: { body: MailEvent }[] }; env?: { DB?: D1Database } };

/**
 * Wires the Worker's `queue` handler to staff alerts. Cloudflare Email Sending publishes refused mail for
 * customnation.co.za to the queue `custom-nation-mail-events`. The queue, its subscription and this Worker as
 * its consumer are set up in the Cloudflare account, not in wrangler.jsonc.
 */
export default definePlugin((nitroApp) => {
  const hooks = nitroApp.hooks as unknown as { hook: (name: string, fn: (event: QueueEvent) => Promise<void>) => void };
  hooks.hook("cloudflare:queue", async (event) => {
    const db = event?.env?.DB;
    if (!db) return;
    for (const message of event.batch?.messages ?? []) {
      try {
        const outcome = await handleMailEvent(db, mailRoutes(), message.body);
        if (outcome !== "ignored") console.log(JSON.stringify({ job: "mail-events", outcome }));
      } catch (error) {
        console.error(JSON.stringify({ job: "mail-events", error: String((error as Error)?.message ?? error) }));
      }
    }
  });
});
