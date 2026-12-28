/**
 * Background maintenance run by the Cloudflare Cron Trigger (`triggers.crons` in wrangler.jsonc, every 5 minutes).
 *
 * Nothing here runs on a visitor's request:
 *   1. Schema backstop: one SELECT on `cn_schema_version`; the full schema only runs if the deploy step
 *      (`scripts/apply-d1-schema.mjs`) did not already record the current version.
 *   2. Promote scheduled CMS documents whose time has come.
 *   3. Send store orders that are new or changed to Trigger (off without its key).
 *   4. Send staff alerts again that a mail host refused and that did not get through on the second try.
 */
import { ensureSchemaCurrent } from "./db-bootstrap.ts";
import { carryOverLegacyEditorial, promoteDueScheduledDocuments } from "./cms-v2.ts";
import { mailRoutes } from "./mailer.ts";
import { retryStaffAlerts } from "./staff-alerts.ts";
import { syncLegacyClients } from "./operations-store.ts";
import { sendOrdersToTrigger } from "./trigger-store.ts";

export type ScheduledReport = { schemaUpgraded: boolean; promoted: number; clientsAdded: number; ordersSent: number; alertsResent: number };

export async function expireAbandonedChallenges(db: D1Database, nowIso: string) {
  return db.prepare("DELETE FROM cn_client_codes WHERE expires_at <= ?").bind(nowIso).run();
}

export async function runScheduledMaintenance(db: D1Database, nowIso = new Date().toISOString(), triggerKey?: string): Promise<ScheduledReport> {
  const schemaUpgraded = await ensureSchemaCurrent(db);
  if (schemaUpgraded) await carryOverLegacyEditorial(db);
  await expireAbandonedChallenges(db, nowIso);
  const promoted = await promoteDueScheduledDocuments(db, nowIso);
  const clientsAdded = await syncLegacyClients(db);
  const ordersSent = await sendOrdersToTrigger(db, triggerKey, nowIso);
  const alertsResent = await retryStaffAlerts(db, mailRoutes(), nowIso);
  return { schemaUpgraded, promoted, clientsAdded, ordersSent, alertsResent };
}
