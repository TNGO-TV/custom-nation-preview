import { definePlugin } from "nitro";
import { runScheduledMaintenance } from "../scheduled-jobs.ts";

type ScheduledEvent = { controller?: { cron?: string }; env?: { DB?: D1Database; TRIGGER_STORE_KEY?: string } };

/** Wires the Worker's `scheduled` handler (Cron Trigger) to the maintenance job. */
export default definePlugin((nitroApp) => {
  // The Cloudflare preset calls this hook from the Worker's `scheduled()` export and waits for it.
  const hooks = nitroApp.hooks as unknown as { hook: (name: string, fn: (event: ScheduledEvent) => Promise<void>) => void };
  hooks.hook("cloudflare:scheduled", async (event) => {
    const db = event?.env?.DB;
    if (!db) return;
    try {
      const report = await runScheduledMaintenance(db, undefined, event.env?.TRIGGER_STORE_KEY);
      if (report.schemaUpgraded || report.promoted || report.clientsAdded || report.ordersSent || report.alertsResent) {
        console.log(JSON.stringify({ job: "scheduled-maintenance", cron: event.controller?.cron, ...report }));
      }
    } catch (error) {
      console.error(JSON.stringify({ job: "scheduled-maintenance", error: String((error as Error)?.message ?? error) }));
    }
  });
});
