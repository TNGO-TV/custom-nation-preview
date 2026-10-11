import { useEffect, useRef, useState } from "react";
import {
  listCnCrmActivities,
  listCnCrmOpportunities,
  listCnCrmPartners,
  type CnCrmActivity,
  type CnCrmOpportunity,
  type CnCrmPartner,
} from "@/lib/crm-lists";

type Partner = CnCrmPartner;
type Opportunity = CnCrmOpportunity;
type Activity = CnCrmActivity;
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
  const [apps, setApps] = useState<Array<{ module: string; name: string; use: string; installed: boolean | null }> | null>(null);
  const [appsFailed, setAppsFailed] = useState(false);
  const searched = useRef(false);
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void readJson("/api/crm/apps", controller.signal)
      .then(({ response, body }) => {
        if (response.ok && Array.isArray(body.apps)) setApps(body.apps);
        else setAppsFailed(true);
      })
      .catch((error) => {
        if ((error as Error).name !== "AbortError") setAppsFailed(true);
      });
    return () => controller.abort();
  }, []);

  async function searchPartners(q: string) {
    searched.current = true;
    setSearching(true);
    try {
      setPartners(await listCnCrmPartners({ q }));
    } catch {
      /* Keep the last list. */
    } finally {
      setSearching(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const [healthResult, partnerRows, opportunityRows, activityRows] = await Promise.all([
          readJson("/api/crm/health", controller.signal),
          listCnCrmPartners({ signal: controller.signal }),
          listCnCrmOpportunities({ signal: controller.signal }),
          listCnCrmActivities({ signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;
        setHealth(healthResult.response.ok ? healthResult.body : null);
        if (!searched.current) setPartners(partnerRows);
        setOpportunities(opportunityRows);
        setActivities(activityRows);
        setFailed(false);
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
  const live = health?.ok === true && health.companyOk === true;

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
          <form
            className="crm-search"
            onSubmit={(event) => {
              event.preventDefault();
              void searchPartners(query);
            }}
            style={{ display: "flex", gap: 8, margin: "8px 0 12px" }}
          >
            <input
              aria-label="Search clients"
              placeholder="Search name, email or phone"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              style={{ flex: 1, padding: "8px 10px" }}
            />
            <button className="button small outline" disabled={searching}>
              {searching ? "…" : "Search"}
            </button>
          </form>
          {failed || partners == null || (partnerRows.length === 0 && !live) ? (
            <div className="crm-slot">Clients appear when the desk is connected.</div>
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
          {failed || opportunities == null || (opportunityRows.length === 0 && !live) ? (
            <div className="crm-slot">Opportunities appear when the desk is connected.</div>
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
          {failed || activities == null || (activityRows.length === 0 && !live) ? (
            <div className="crm-slot">Activities appear when the desk is connected.</div>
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
        <section className="crm-panel crm-wide" aria-label="Odoo apps">
          <p className="eyebrow">
            <span className="red-line" />
            Automation
          </p>
          <h2>Odoo apps for Custom Nation</h2>
          {apps == null ? (
            <div className="crm-slot">{appsFailed ? "Couldn’t read the Odoo app list right now." : "Checking which Odoo apps are installed…"}</div>
          ) : (
            <ul className="crm-list">
              {apps.map((app) => (
                <li key={app.module}>
                  <strong>
                    {app.name} · {app.installed === true ? "installed" : app.installed === false ? "not installed" : "unknown (API user can’t read the app list)"}
                  </strong>
                  <small>{app.use}</small>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
