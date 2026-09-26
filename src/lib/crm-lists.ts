export type CnCrmPartner = { id?: string | number; name?: string; email?: string; phone?: string };
export type CnCrmOpportunity = {
  id?: string | number;
  name?: string;
  stage?: string;
  partnerId?: string | number;
  partnerName?: string;
  email?: string;
  phone?: string;
  expectedRevenue?: number;
  saleOrderId?: string | number | null;
  activityCount?: number;
};
export type CnCrmActivity = {
  id?: string | number;
  summary?: string;
  dateDeadline?: string;
  opportunityId?: string | number;
  partnerId?: string | number;
  state?: string;
};

type ListOptions = { signal?: AbortSignal };

async function readCrmList<T>(path: string, key: string, signal?: AbortSignal): Promise<T[]> {
  const response = await fetch(path, { cache: "no-store", signal });
  if (response.status === 404) return [];
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "CRM unavailable.");
  return Array.isArray(body[key]) ? (body[key] as T[]) : [];
}

export function listCnCrmPartners(options: ListOptions & { q?: string; limit?: number } = {}) {
  const params = new URLSearchParams({ q: options.q ?? "", limit: String(options.limit ?? 50) });
  return readCrmList<CnCrmPartner>(`/api/crm/partners?${params}`, "partners", options.signal);
}

export function listCnCrmOpportunities(options: ListOptions & { stage?: string; partnerId?: string; limit?: number } = {}) {
  const params = new URLSearchParams({
    stage: options.stage ?? "",
    partnerId: options.partnerId ?? "",
    limit: String(options.limit ?? 50),
  });
  return readCrmList<CnCrmOpportunity>(`/api/crm/opportunities?${params}`, "opportunities", options.signal);
}

export function listCnCrmActivities(options: ListOptions & { limit?: number } = {}) {
  const params = new URLSearchParams({ limit: String(options.limit ?? 50) });
  return readCrmList<CnCrmActivity>(`/api/crm/activities?${params}`, "activities", options.signal);
}
