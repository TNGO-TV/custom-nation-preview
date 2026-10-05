import { Link } from "@/components/site-chrome";
import { HOME_JOURNEY, HOME_JOURNEY_STAGES } from "@/lib/home-brief";

/** Fifteen-step rifle path — kept for Ops/docs references; homepage uses stage graphic below. */
export const HOME_JOURNEY_STEPS = [
  "Build Confirmed",
  "US / EU Order",
  "Import Permit Done",
  "Export Permit Done",
  "Client ID & Competency Uploaded",
  "Delivery Scheduled",
  "Flight Confirmation",
  "Arrival at OR Tambo International",
  "Customs Cleared",
  "SAPS Inspection",
  "ZA Cleared on way to Dealership",
  "SAPS 271 and 350B Upload for Client",
  "Client Submitted at DFO",
  "Licence Approved",
  "GET YOUR DREAM RIFLE",
] as const;

/** Homepage Client Journey — portal copy left, stage graphic right with CN red flash at LAX. */
export function JourneyStrip() {
  return (
    <section className="journey-strip" aria-label="The Client Journey">
      <div className="wrap journey-strip-grid">
        <div className="journey-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {HOME_JOURNEY.eyebrow}
          </p>
          <h2>{HOME_JOURNEY.title}</h2>
          <p>{HOME_JOURNEY.body}</p>
          <div className="journey-actions">
            <Link className="button red" href="/account">
              Client portal
            </Link>
            <Link className="button dark" href="/customise">
              Build a rifle
            </Link>
          </div>
        </div>

        <div className="journey-stages" aria-label="Order tracking stages">
          <ol className="journey-stage-list">
            {HOME_JOURNEY_STAGES.map((stage, index) => (
              <li
                key={stage.id}
                className={stage.flash ? "journey-stage is-flash" : "journey-stage"}
              >
                <span className="journey-stage-rail" aria-hidden="true">
                  <span className={stage.flash ? "journey-stage-dot is-flash" : "journey-stage-dot"} />
                  {index < HOME_JOURNEY_STAGES.length - 1 ? (
                    <span className="journey-stage-line" />
                  ) : null}
                </span>
                <span className="journey-stage-copy">
                  <strong>{stage.label}</strong>
                  {stage.place ? <small>{stage.place}</small> : null}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
