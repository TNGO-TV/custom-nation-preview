/**
 * Private Product Matrix bridge on customnation.co.za path directory.
 * Paths: /api/matrix/health | /api/matrix/brands | /api/matrix/quote
 * Never named /api/odoo-*. Never returns *.odoo.com or *.workers.dev links.
 */
import {
  CN_COMPANY_ID,
  CnOdooError,
  assertCustomNationCompany,
  createCnSalesQuotation,
  listCnMatrixTemplates,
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

export async function handleMatrixApi(
  path: string,
  request: Request,
  staff: { email: string } | null,
): Promise<Response | null> {
  if (path === "/api/matrix/health") {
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
      service: "matrix",
      companyId: CN_COMPANY_ID,
      comingSoon: true,
      odooConfigured: configured,
      companyOk,
      companyName,
      publicOrigin: "https://customnation.co.za",
      routes: {
        health: "/api/matrix/health",
        brands: "/api/matrix/brands",
        quote: "/api/matrix/quote",
        brandPages: "/brands/$slug",
      },
    });
  }

  if (path === "/api/matrix/brands") {
    if (request.method !== "GET") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    try {
      const brands = await listCnMatrixTemplates();
      return json(200, {
        ok: true,
        companyId: CN_COMPANY_ID,
        count: brands.length,
        brands,
        drives: "/brands/$slug",
      });
    } catch (error) {
      if (error instanceof CnOdooError) {
        return json(error.status, { error: error.message, code: error.code });
      }
      console.error("[matrix] brands unavailable");
      return json(503, { error: "Matrix catalogue is temporarily unavailable." });
    }
  }

  if (path === "/api/matrix/quote") {
    if (request.method !== "POST") return json(405, { error: "Method not allowed." });
    if (!staff) return json(401, { error: "Staff sign-in required." });
    try {
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const lines = Array.isArray(body.lines)
        ? (body.lines as Array<{ name?: string; code?: string; qty?: number }>)
        : [];
      if (body.markSent === true) {
        return json(400, {
          error: "Quotes stay on-site until the client is registered and signed in.",
          code: "MARK_SENT_LOCKED",
        });
      }
      const result = await createCnSalesQuotation({
        name: String(body.fullName || body.name || "").trim() || "Build request",
        email: String(body.email || "").trim(),
        phone: String(body.phone || "").trim(),
        lines,
        message: String(body.message || ""),
        clientOrderRef: String(body.clientOrderRef || body.quoteId || "").trim() || undefined,
        markSent: false,
      });
      return json(200, {
        ok: true,
        ...result,
        // Public staff follow-up stays on own domain Ops — never an Odoo URL.
        opsPath: "/operations",
      });
    } catch (error) {
      if (error instanceof CnOdooError) {
        return json(error.status, { error: error.message, code: error.code });
      }
      console.error("[matrix] quote create failed");
      return json(503, { error: "Could not create the Sales quotation. Please try again." });
    }
  }

  if (path.startsWith("/api/matrix")) {
    return json(404, { error: "Unknown matrix route." });
  }
  return null;
}
