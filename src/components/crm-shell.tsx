import { useEffect, useState } from "react";

const PARTNERS = "/api/crm/partners?q=&limit=50";
const OPPORTUNITIES = "/api/crm/opportunities?stage=&partnerId=&limit=50";
const ACTIVITIES = "/api/crm/activities?limit=50";

type Partner = { id?: string | number; name?: string; email?: string; phone?: string };
type Opportunity = {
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
type Activity = {
  id?: string | number;
  summary?: string;
  dateDeadline?: string;
  opportunityId?: string | number;
  partnerId?: string | number;
  state?: string;
};
type Health = {
  ok?: boolean;
  odooConfigured?: boolean;
  companyId?: number;
  companyName?: string;
  companyOk?: boolean;
};

async function readJson(path: string, signal: AbortSignal) {
  const response = await fetch(path, { cache: "no-store", signal });
  const body = await response.json().catch(() => ({}));
  return { response, body };
}

function sameId(left: string | number | undefined, right: string | number | undefined) {
  return left != null && right != null && String(left) === String(right);
}

function openOpportunityCount(partner: Partner, opportunities: Opportunity[]) {
  return opportunities.filter((row) => sameId(row.partnerId, partner.id)).length;
}

function nextActivity(opportunity: Opportunity, activities: Activity[]) {
  const related = activities.filter((row) => sameId(row.opportunityId, opportunity.id));
  if (!related.length) return opportunity.activityCount ? `${opportunity.activityCount} on file` : "None";
  const next = [...related].sort((a, b) => String(a.dateDeadline || "").localeCompare(String(b.dateDeadline || "")))[0];
  return next.summary || next.dateDeadline || "None";
}

/** Custom Nation staff desk. Company 2 lists only — no external CRM host. */
export function CrmShell() {
  const [health, setHealth] = useState<Health | null>(null);
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[] | null>(null);
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const [healthResult, partnerResult, opportunityResult, activityResult] = await Promise.all([
          readJson("/api/crm/health", controller.signal),
          readJson(PARTNERS, controller.signal),
          readJson(OPPORTUNITIES, controller.signal),
          readJson(ACTIVITIES, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        setHealth(healthResult.response.ok || healthResult.response.status === 404 ? healthResult.body : null);
        setPartners(partnerResult.response.status === 404 ? [] : partnerResult.response.ok && Array.isArray(partnerResult.body.partners) ? partnerResult.body.partners : null);
        setOpportunities(opportunityResult.response.status === 404 ? [] : opportunityResult.response.ok && Array.isArray(opportunityResult.body.opportunities) ? opportunityResult.body.opportunities : null);
        setActivities(activityResult.response.status === 404 ? [] : activityResult.response.ok && Array.isArray(activityResult.body.activities) ? activityResult.body.activities : null);
        setFailed(!(
          (healthResult.response.ok || healthResult.response.status === 404) &&
          (partnerResult.response.ok || partnerResult.response.status === 404) &&
          (opportunityResult.response.ok || opportunityResult.response.status === 404) &&
          (activityResult.response.ok || activityResult.response.status === 404)
        ));
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    })();
    return () => controller.abort();
  }, []);

  const partnerRows = partners ?? [];
  const opportunityRows = opportunities ?? [];
  const activityRows = activities ?? [];
  const companyLine = health?.companyName
    ? `${health.companyName}${health.companyId === 2 ? " · company 2" : ""}`
    : "Custom Nation";

  return (
    <div className="crm-shell">
      <p className="crm-frame">
        {companyLine}. This desk holds the relationship. Quote requests, books, and invoices stay on their own desks.
      </p>
      <div className="crm-grid">
        <section className="crm-panel" aria-label="Clients">
          <p className="eyebrow">
            <span className="red-line" />
            Clients
          </p>
          <h2>Partners</h2>
          {failed || partners == null ? (
            <div className="crm-slot">[PLACEHOLDER: clients / partners]</div>
          ) : partnerRows.length === 0 ? (
            <div className="crm-slot">No records yet.</div>
          ) : (
            <ul className="crm-list">
              {partnerRows.map((partner, index) => (
                <li key={partner.id ?? index}>
                  <strong>{partner.name || "Client"}</strong>
                  <small>{partner.email || "No email"} · {partner.phone || "No phone"}</small>
                  <small>{openOpportunityCount(partner, opportunityRows)} open</small>
                </li>
              ))}
            </ul>
          )}
          <p className="crm-path">/api/crm/partners</p>
        </section>
        <section className="crm-panel" aria-label="Pipeline">
          <p className="eyebrow">
            <span className="red-line" />
            Pipeline
          </p>
          <h2>Opportunities</h2>
          {failed || opportunities == null ? (
            <div className="crm-slot">[PLACEHOLDER: pipeline]</div>
          ) : opportunityRows.length === 0 ? (
            <div className="crm-slot">No records yet.</div>
          ) : (
            <ul className="crm-list">
              {opportunityRows.map((opportunity, index) => (
                <li key={opportunity.id ?? index}>
                  <strong>{opportunity.name || "Opportunity"}</strong>
                  <small>{opportunity.stage || "No stage"} · {opportunity.partnerName || "No partner"}</small>
                  <small>Sale {opportunity.saleOrderId ?? "none"} · Next {nextActivity(opportunity, activityRows)}</small>
                </li>
              ))}
            </ul>
          )}
          <p className="crm-path">/api/crm/opportunities</p>
        </section>
        <section className="crm-panel crm-wide" aria-label="Activities">
          <p className="eyebrow">
            <span className="red-line" />
            Activities
          </p>
          <h2>Activities</h2>
          {failed || activities == null ? (
            <div className="crm-slot">[PLACEHOLDER: activities]</div>
          ) : activityRows.length === 0 ? (
            <div className="crm-slot">No records yet.</div>
          ) : (
            <ul className="crm-list">
              {activityRows.map((activity, index) => {
                const opportunity = opportunityRows.find((row) => sameId(row.id, activity.opportunityId));
                const partner = partnerRows.find((row) => sameId(row.id, activity.partnerId));
                return (
                  <li key={activity.id ?? index}>
                    <strong>{activity.summary || "Activity"}</strong>
                    <small>{activity.dateDeadline || "No deadline"}</small>
                    <small>{opportunity?.name || "Opportunity"} · {partner?.name || opportunity?.partnerName || "Partner"}</small>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="crm-path">/api/crm/activities</p>
        </section>
      </div>
    </div>
  );
}
