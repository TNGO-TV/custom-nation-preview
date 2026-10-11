/**
 * Private CRM Ops bridge — Custom Nation company 2 only.
 * Paths: /api/crm/health | partners | opportunities | activities | invoice-after-accept
 * Staff-only (health included). Responses stay on customnation.co.za paths.
 * CRM is the Ops backend (Clients / Pipeline / Opportunities), not a side app.
 */
import {
  CN_COMPANY_ID,
  CnOdooError,
  assertCustomNationCompany,
  ensureCnInvoiceAfterAccept,
  listCnCrmActivities,
  listCnCrmOpportunities,
  listCnCrmPartners,
  listCnOdooApps,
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

function parseLimit(url: URL, fallback = 100): number {
  const raw = Number(url.searchParams.get("limit") || fallback);
  if (!Number.isFinite(raw) || raw < 1) return fallback;
  return Math.min(Math.floor(raw), 200);
}

/**
 * Mounted from custom-nation-access next to the quote handler.
 * Health is public smoke. Record routes stay staff-only.
 */
export async function handleCrmApi(
  path: string,
  request: Request,
  staff: { email: string } | null,
): Promise<Response | null> {
  if (path === "/api/crm/health") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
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
      comingSoon: true,
      odooConfigured: configured,
      companyOk,
      companyName,
      publicOrigin: "https://customnation.co.za",
      opsPath: "/operations",
      routes: {
        health: "/api/crm/health",
        partners: "/api/crm/partners",
        opportunities: "/api/crm/opportunities",
        activities: "/api/crm/activities",
        invoiceAfterAccept: "/api/crm/invoice-after-accept",
      },
    });
  }

  if (path === "/api/crm/apps") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    if (!odooConfigured()) return json(503, { error: "Odoo is not configured." });
    return json(200, { ok: true, apps: await listCnOdooApps() });
  }

  if (path === "/api/crm/partners") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    try {
      const url = new URL(request.url);
      const partners = await listCnCrmPartners(parseLimit(url), url.searchParams.get("q") || "");
      return json(200, {
        ok: true,
        companyId: CN_COMPANY_ID,
        count: partners.length,
        partners,
      });
    } catch (error) {
      if (error instanceof CnOdooError) {
        return json(error.status, { error: error.message, code: error.code });
      }
      console.error("[crm] partners unavailable");
      return json(503, { error: "CRM partners are temporarily unavailable." });
    }
  }

  if (path === "/api/crm/opportunities") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    try {
      const url = new URL(request.url);
      const partnerId = Number(url.searchParams.get("partnerId") || 0);
      const opportunities = await listCnCrmOpportunities(parseLimit(url), {
        stage: url.searchParams.get("stage") || "",
        partnerId: Number.isInteger(partnerId) && partnerId > 0 ? partnerId : null,
      });
      return json(200, {
        ok: true,
        companyId: CN_COMPANY_ID,
        count: opportunities.length,
        opportunities,
      });
    } catch (error) {
      if (error instanceof CnOdooError) {
        return json(error.status, { error: error.message, code: error.code });
      }
      console.error("[crm] opportunities unavailable");
      return json(503, { error: "CRM opportunities are temporarily unavailable." });
    }
  }

  if (path === "/api/crm/activities") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    try {
      const url = new URL(request.url);
      const activities = await listCnCrmActivities(parseLimit(url));
      return json(200, {
        ok: true,
        companyId: CN_COMPANY_ID,
        count: activities.length,
        activities,
      });
    } catch (error) {
      // Soft-degrade Odoo ACL denial so Ops tab stays up while rights catch up.
      if (
        error instanceof CnOdooError &&
        (error.code === "ODOO_HTTP_403" || /ACL|access.?denied|forbidden/i.test(error.message))
      ) {
        return json(200, {
          ok: true,
          companyId: CN_COMPANY_ID,
          count: 0,
          activities: [],
          degraded: true,
          code: "ACTIVITIES_ACL",
        });
      }
      if (error instanceof CnOdooError) {
        return json(error.status, { error: error.message, code: error.code });
      }
      console.error("[crm] activities unavailable");
      return json(503, { error: "CRM activities are temporarily unavailable." });
    }
  }

  if (path === "/api/crm/invoice-after-accept") {
    if (request.method !== "POST") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    try {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      if (body.accepted !== true) {
        return json(400, {
          error: "Explicit accepted:true required. Worker will not confirm or invoice without it.",
          code: "ACCEPT_SIGNAL_REQUIRED",
        });
      }
      if ("companyId" in body && Number(body.companyId) !== CN_COMPANY_ID) {
        return json(400, { error: "Custom Nation company only.", code: "COMPANY_REJECTED" });
      }
      const saleOrderId = Number(body.saleOrderId);
      const partnerId = Number(body.partnerId);
      if (!Number.isInteger(saleOrderId) || saleOrderId <= 0 || !Number.isInteger(partnerId) || partnerId <= 0) {
        return json(400, {
          error: "saleOrderId and partnerId are required.",
          code: "MISSING_IDS",
        });
      }
      const result = await ensureCnInvoiceAfterAccept({ saleOrderId, partnerId });
      return json(200, {
        ok: true,
        ...result,
        opsPath: "/operations",
      });
    } catch (error) {
      if (error instanceof CnOdooError) {
        return json(error.status, { error: error.message, code: error.code });
      }
      console.error("[crm] invoice-after-accept failed");
      return json(503, { error: "Could not create the invoice after accept." });
    }
  }

  if (path.startsWith("/api/crm")) {
    return json(404, { error: "Unknown CRM route." });
  }
  return null;
}
