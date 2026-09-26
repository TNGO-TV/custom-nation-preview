/** Custom Nation relationship desk. Place markers only — no live CRM feed. */
export function CrmShell() {
  return (
    <div className="crm-shell">
      <p className="crm-frame">
        Custom Nation only. This desk holds the relationship. Quote requests, books, and invoices stay on their own desks.
      </p>
      <div className="crm-grid">
        <section className="crm-panel" aria-label="Clients">
          <p className="eyebrow">
            <span className="red-line" />
            Clients
          </p>
          <h2>Partners</h2>
          <div className="crm-slot">[PLACEHOLDER: clients / partners]</div>
        </section>
        <section className="crm-panel" aria-label="Pipeline">
          <p className="eyebrow">
            <span className="red-line" />
            Pipeline
          </p>
          <h2>Opportunities</h2>
          <div className="crm-slot">[PLACEHOLDER: pipeline / opportunities]</div>
        </section>
        <section className="crm-panel crm-wide" aria-label="Activities">
          <p className="eyebrow">
            <span className="red-line" />
            Activities
          </p>
          <h2>Activities</h2>
          <div className="crm-slot">[PLACEHOLDER: activities]</div>
        </section>
      </div>
    </div>
  );
}
