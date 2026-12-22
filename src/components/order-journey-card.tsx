import { Check } from "lucide-react";
import {
  asJourneyOrigin,
  clientJourneyStep,
  clientJourneySteps,
  parseJourneyChecks,
  tickedMilestones,
  type JourneyUpdate,
} from "@/lib/order-journey";
import { formatZaDate, formatZaDateTime } from "@/lib/za-time";

export type OrderJourney = {
  id: string;
  title: string;
  origin_region: string;
  current_step: string;
  checks_json?: string;
  dealer_name?: string;
  serials?: string;
  travel_date?: string;
  note?: string;
  updates?: JourneyUpdate[];
};

/** The client's view of a journey staff keep in Operations: the same stages, in the client's words. */
export function OrderJourneyCard({ journey }: { journey: OrderJourney }) {
  const origin = asJourneyOrigin(journey.origin_region);
  const steps = clientJourneySteps(origin);
  const now = clientJourneyStep(journey.current_step, origin);
  const current = Math.max(0, steps.findIndex((s) => s.id === now.id));
  const finished = now.id === "collected";
  const checks = parseJourneyChecks(journey.checks_json);
  const updates = journey.updates || [];
  const facts = [
    journey.travel_date && !finished ? `Estimated date: ${formatZaDate(journey.travel_date)}` : "",
    journey.dealer_name ? `Dealer: ${journey.dealer_name}` : "",
    journey.serials ? `Serial number: ${journey.serials}` : "",
  ].filter(Boolean);

  return (
    <article className="delivery-card">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">YOUR JOURNEY</span>
          <h3>{journey.title}</h3>
        </div>
        <span className="badge">{now.label}</span>
      </div>
      <ol className="journey-main">
        {steps.map((step, i) => {
          const done = i < current || finished;
          const active = i === current && !finished;
          const ticks = tickedMilestones(step.id, checks);
          return (
            <li key={step.id} className={done ? "complete" : active ? "current" : "locked"} aria-current={active ? "step" : undefined}>
              <span className="journey-num">{done ? <Check size={14} /> : String(i + 1).padStart(2, "0")}</span>
              <div>
                <strong>{step.label}</strong>
                {i === current ? (
                  <>
                    <p className="journey-note">{step.detail}</p>
                    {facts.map((fact) => (
                      <p className="journey-note" key={fact}>{fact}</p>
                    ))}
                    {journey.note ? <p className="journey-note">From the team: {journey.note}</p> : null}
                  </>
                ) : null}
                {ticks.length ? (
                  <ul className="journey-subs">
                    {ticks.map((label) => (
                      <li key={label} className="ticked">
                        <span className="sub-tick"><Check size={11} /></span>
                        <span>{label}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
      {updates.length ? (
        <div className="delivery-history">
          <div className="eyebrow">THE LATEST FROM THE TEAM</div>
          {updates.map((u, i) => (
            <div className="history-event" key={u.id}>
              <span className={i === 0 ? "event-dot latest" : "event-dot"} />
              <div>
                <strong>{clientJourneyStep(u.step, origin).label}</strong>
                {u.note ? <p>{u.note}</p> : null}
                <small>{formatZaDateTime(u.created_at)} SAST</small>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </article>
  );
}
