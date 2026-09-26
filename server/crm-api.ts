/**
 * Custom Nation CRM bridge. Company id 2 only.
 * Paths stay on customnation.co.za. Never named /api/odoo-* and never returns a back-office host.
 */
import { COMING_SOON_ONLY } from "../src/lib/coming-soon-gate";
import {
  CN_COMPANY_ID,
  CnOdooError,
  assertCustomNationCompany,
  ensureCnInvoiceAfterAccept,
  listCnCrmActivities,
  listCnCrmOpportunities,
  listCnCrmPartners,
  odooConfigured,
  scrubPublicPayload,
} from "./odoo-cn";

const json = (status: number, body: unknown) =>
  Response.json(scrubPublicPayload(body), {
    status,
    headers: {
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });

function positiveInt(value: unknown): number | null {
  const parsed =
    typeof value === "number" ? value : typeof value === "string" && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isInteger(parsed) || parsed <= 0) return null;
  return parsed;
}

function limitParam(url: URL): number | undefined {
  const raw = url.searchParams.get("limit");
  if (!raw) return undefined;
  return positiveInt(raw) ?? undefined;
}

export async function handleCrmApi(
  path: string,
  request: Request,
  staff: { email: string } | null,
): Promise<Response | null> {
  try {
    if (path === "/api/crm/health") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      const configured = odooConfigured();
      let companyOk: boolean | null = null;
      let companyName: string | null = null;
      if (configured) {
        try {
          const company = await assertCustomNationCompany();
          companyOk = true;
          companyName = company.name;
        } catch {
          companyOk = false;
        }
      }
      return json(200, {
        ok: true,
        service: "crm",
        companyId: CN_COMPANY_ID,
        comingSoon: COMING_SOON_ONLY,
        odooConfigured: configured,
        companyOk,
        companyName,
        publicOrigin: "https://customnation.co.za",
        routes: {
          health: "/api/crm/health",
          partners: "/api/crm/partners",
          opportunities: "/api/crm/opportunities",
          activities: "/api/crm/activities",
          invoiceAfterAccept: "/api/crm/invoice-after-accept",
        },
      });
    }

    if (path !== "/api/crm" && !path.startsWith("/api/crm/")) return null;

    if (path === "/api/crm/partners") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      if (!staff) return json(401, { error: "Staff sign-in required." });
      const url = new URL(request.url);
      const partners = await listCnCrmPartners({
        q: url.searchParams.get("q") || undefined,
        limit: limitParam(url),
      });
      return json(200, { ok: true, companyId: CN_COMPANY_ID, count: partners.length, partners });
    }

    if (path === "/api/crm/opportunities") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      if (!staff) return json(401, { error: "Staff sign-in required." });
      const url = new URL(request.url);
      const partnerRaw = url.searchParams.get("partnerId");
      if (partnerRaw && !positiveInt(partnerRaw)) return json(400, { error: "partnerId must be a positive integer." });
      const opportunities = await listCnCrmOpportunities({
        stage: url.searchParams.get("stage") || undefined,
        partnerId: partnerRaw ? positiveInt(partnerRaw) || undefined : undefined,
        limit: limitParam(url),
      });
      return json(200, { ok: true, companyId: CN_COMPANY_ID, count: opportunities.length, opportunities });
    }

    if (path === "/api/crm/activities") {
      if (request.method !== "GET") return json(405, { error: "Method not allowed." });
      if (!staff) return json(401, { error: "Staff sign-in required." });
      const url = new URL(request.url);
      const activities = await listCnCrmActivities({ limit: limitParam(url) });
      return json(200, { ok: true, companyId: CN_COMPANY_ID, count: activities.length, activities });
    }

    if (path === "/api/crm/invoice-after-accept") {
      if (request.method !== "POST") return json(405, { error: "Method not allowed." });
      if (!staff) return json(401, { error: "Staff sign-in required." });
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      if ("companyId" in body && Number(body.companyId) !== CN_COMPANY_ID) {
        return json(400, { error: "Custom Nation company only." });
      }
      const saleOrderId = positiveInt(body.saleOrderId);
      const partnerId = positiveInt(body.partnerId);
      if (!saleOrderId || !partnerId) {
        return json(400, { error: "saleOrderId and partnerId are required." });
      }
      const invoice = await ensureCnInvoiceAfterAccept({ saleOrderId, partnerId });
      return json(200, { ok: true, ...invoice });
    }

    return json(404, { error: "Unknown CRM route." });
  } catch (error) {
    if (error instanceof CnOdooError) {
      return json(error.status, { error: error.message, code: error.code });
    }
    console.error("[crm] request failed");
    return json(503, { error: "CRM is temporarily unavailable." });
  }
}
