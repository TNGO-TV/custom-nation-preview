import { useEffect, useState } from "react";

const ENDPOINTS = [
  { id: "clients", label: "Clients", heading: "Partners", path: "/api/crm/clients", key: "clients", placeholder: "[PLACEHOLDER: clients / partners]" },
  { id: "pipeline", label: "Pipeline", heading: "Pipeline", path: "/api/crm/pipeline", key: "pipeline", placeholder: "[PLACEHOLDER: pipeline]" },
  { id: "opportunities", label: "Opportunities", heading: "Opportunities", path: "/api/crm/opportunities", key: "opportunities", placeholder: "[PLACEHOLDER: opportunities]" },
  { id: "activities", label: "Activities", heading: "Activities", path: "/api/crm/activities", key: "activities", placeholder: "[PLACEHOLDER: activities]" },
] as const;

type CrmRow = { id?: string; name?: string; title?: string; summary?: string };
type DeskState = { rows: CrmRow[] | null; error: string };

/** Custom Nation staff desk. Reads /api/crm/* only. Empty until company 2 lists are merged. */
export function CrmShell() {
  const [desk, setDesk] = useState<Record<string, DeskState>>({});

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all(
      ENDPOINTS.map(async (endpoint) => {
        try {
          const response = await fetch(endpoint.path, { cache: "no-store", signal: controller.signal });
          const body = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(body.error || "CRM unavailable.");
          const rows = Array.isArray(body[endpoint.key]) ? (body[endpoint.key] as CrmRow[]) : [];
          return [endpoint.id, { rows, error: "" }] as const;
        } catch (error) {
          if (controller.signal.aborted) return [endpoint.id, { rows: null, error: "" }] as const;
          return [endpoint.id, { rows: null, error: (error as Error).message || "CRM unavailable." }] as const;
        }
      }),
    ).then((entries) => {
      if (!controller.signal.aborted) setDesk(Object.fromEntries(entries));
    });
    return () => controller.abort();
  }, []);

  return (
    <div className="crm-shell">
      <p className="crm-frame">
        Custom Nation only. This desk holds the relationship. Quote requests, books, and invoices stay on their own desks.
      </p>
      <div className="crm-grid">
        {ENDPOINTS.map((endpoint) => {
          const state = desk[endpoint.id];
          const rows = state?.rows;
          return (
            <section className="crm-panel" aria-label={endpoint.label} key={endpoint.id}>
              <p className="eyebrow">
                <span className="red-line" />
                {endpoint.label}
              </p>
              <h2>{endpoint.heading}</h2>
              {!state || state.error || rows == null ? (
                <div className="crm-slot">{endpoint.placeholder}</div>
              ) : rows.length === 0 ? (
                <div className="crm-slot">No records yet.</div>
              ) : (
                <ul className="crm-list">
                  {rows.map((row, index) => (
                    <li key={row.id || `${endpoint.id}-${index}`}>
                      <strong>{row.name || row.title || "Record"}</strong>
                      {row.summary ? <small>{row.summary}</small> : null}
                    </li>
                  ))}
                </ul>
              )}
              <p className="crm-path">{endpoint.path}</p>
            </section>
          );
        })}
      </div>
    </div>
  );
}
