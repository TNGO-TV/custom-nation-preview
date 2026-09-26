/** Staff-only CRM directory. Empty lists until CRM Automation merges company 2. */

export const CRM_LISTS = {
  "/api/crm/clients": "clients",
  "/api/crm/pipeline": "pipeline",
  "/api/crm/opportunities": "opportunities",
  "/api/crm/activities": "activities",
};

export function crmApiResult(pathname, method, staff) {
  const path = String(pathname || "").split("?")[0].replace(/\/+$/, "") || "/";
  if (path !== "/api/crm" && !path.startsWith("/api/crm/")) return null;
  if (!staff) return { status: 401, body: { error: "Staff sign-in required." } };
  if (method !== "GET" && method !== "HEAD") return { status: 405, body: { error: "Method not allowed." } };
  if (path === "/api/crm") {
    return {
      status: 200,
      body: { companyId: 2, paths: Object.keys(CRM_LISTS) },
    };
  }
  const key = CRM_LISTS[path];
  if (!key) return { status: 404, body: { error: "CRM path not found." } };
  return { status: 200, body: { companyId: 2, [key]: [] } };
}
