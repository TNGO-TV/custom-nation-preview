import { Check } from "lucide-react";
import { checksOf, dateLabel, journeyGuide, stepComplete, stepIndexOf, timeLabel } from "@/lib/workspace";

type Journey = {
  id?: string;
  title?: string;
  status: string;
  travel_date?: string;
  checks?: string[];
};
type Update = { id: string; journey_id: string; status: string; note: string; author: string; created_at: string };
type Doc = { id: string; kind: string; number: string; status: string };

function downloadHref(kind: string, documents: Doc[]) {
  const match = documents.find((d) => d.kind === kind && d.status === "issued");
  return match ? `/account/documents/${match.id}` : "";
}

export function DeliveryCard({
  journey,
  updates = [],
  documents = [],
  onUpload,
}: {
  journey?: Journey | null;
  updates?: Update[];
  documents?: Doc[];
  onUpload?: (kind: "id" | "competency" | "dfo-proof", title: string, file: File) => void;
}) {
  const live = Boolean(journey?.id);
  const checks = checksOf(journey);
  const current = live ? stepIndexOf(journey!.status) : -1;
  const eta = dateLabel(journey?.travel_date || "");

  return (
    <article className="delivery-card">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">YOUR JOURNEY</span>
          <h3>{journey?.title || "Import path"}</h3>
        </div>
        <span className="badge">{live ? journeyGuide[current]?.summary || "In progress" : "Awaiting booking"}</span>
      </div>
      {!live ? (
        <p className="field-help" style={{ marginTop: 12 }}>
          Steps open after your quote is accepted, the invoice is sent, and payment is received.
        </p>
      ) : null}
      <ol className="journey-main">
        {journeyGuide.map((step, i) => {
          const open = !live ? false : i <= current;
          const done = live && (i < current || (i === current && stepComplete(step, checks)));
          const active = live && i === current && !done;
          const locked = !open;
          return (
            <li key={step.status} className={done ? "complete" : active ? "current" : locked ? "locked" : ""}>
              <span className="journey-num">{done ? <Check size={14} /> : String(i + 1).padStart(2, "0")}</span>
              <div>
                <strong>
                  {step.summary}
                  {step.status === "International Delivery Confirmed" && eta ? ` · ETA ${eta}` : ""}
                </strong>
                {step.detail ? <p className="journey-note">{step.detail}</p> : null}
                {open ? (
                  <ul className="journey-subs">
                    {step.subs.map((sub) => {
                      const ticked = checks.includes(sub.id);
                      const href =
                        sub.id === "dl-saps-217"
                          ? downloadHref("sap-217", documents) || downloadHref("sap-271", documents)
                          : sub.id === "dl-saps-350b"
                            ? downloadHref("sap-350b", documents)
                            : sub.id === "dl-motivation"
                              ? downloadHref("motivation", documents)
                              : sub.id === "saps-import-proof"
                                ? downloadHref("paperwork-proof", documents) || downloadHref("permit", documents)
                                : "";
                      return (
                        <li key={sub.id} className={ticked ? "ticked" : ""}>
                          <span className="sub-tick">{ticked ? <Check size={11} /> : ""}</span>
                          {href && (sub.kind === "download" || sub.kind === "proof") ? (
                            <a href={href}>{sub.label}</a>
                          ) : sub.kind === "upload" && onUpload && !ticked && open ? (
                            <label className="upload-link">
                              {sub.label}
                              <input
                                type="file"
                                accept="image/*,.pdf"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const kind = sub.id === "competency-upload" ? "competency" : sub.id === "dfo-proof" ? "dfo-proof" : "id";
                                  onUpload(kind, sub.label, file);
                                }}
                              />
                            </label>
                          ) : (
                            <span>{sub.label}</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="journey-wait">Opens when the step above is complete.</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {live && updates.length ? (
        <div className="delivery-history">
          <div className="eyebrow">THE LATEST FROM THE TEAM</div>
          {updates
            .filter((u) => u.journey_id === journey?.id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .map((u, i) => (
              <div className="history-event" key={u.id}>
                <span className={i === 0 ? "event-dot latest" : "event-dot"} />
                <div>
                  <strong>{u.status}</strong>
                  <p>{u.note}</p>
                  <small>
                    {timeLabel(u.created_at)} SAST · {u.author}
                  </small>
                </div>
              </div>
            ))}
        </div>
      ) : null}
    </article>
  );
}
