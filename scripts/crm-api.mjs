/** Staff-only company 2 CRM stubs. Empty until the live routes are merged. */

const CRM_LISTS = {
  "/api/crm/partners": "partners",
  "/api/crm/opportunities": "opportunities",
  "/api/crm/activities": "activities",
};

export function crmApiResult(pathname, method, staff) {
  const path = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/";
  if (path !== "/api/crm" && !path.startsWith("/api/crm/")) return null;
  if (!staff) return { status: 401, body: { error: "Staff sign-in required." } };
  if (path === "/api/crm/invoice-after-accept") {
    if (method !== "POST") return { status: 405, body: { error: "Method not allowed." } };
    return { status: 200, body: { ok: false, companyId: 2, invoice: null } };
  }
  if (method !== "GET" && method !== "HEAD") return { status: 405, body: { error: "Method not allowed." } };
  if (path === "/api/crm/health") {
    return {
      status: 200,
      body: {
        ok: true,
        odooConfigured: false,
        companyId: 2,
        companyName: "Custom Nation",
        companyOk: false,
      },
    };
  }
  const key = CRM_LISTS[path];
  if (!key) return { status: 404, body: { error: "CRM path not found." } };
  return { status: 200, body: { [key]: [] } };
}
