import { Link } from "@/components/site-chrome";

/** Homepage Customer Journey — fifteen steps from confirmed build to the rifle. */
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

const JOURNEY_CHAPTERS = [
  {
    label: "Order & papers",
    blurb: "The build is locked. Permits and client documents move in the right order — no guessing.",
    from: 0,
    to: 5,
  },
  {
    label: "Transit & clearance",
    blurb: "Flight, OR Tambo, customs, and SAPS. You see each gate as it clears.",
    from: 5,
    to: 11,
  },
  {
    label: "Licence & hand-over",
    blurb: "DFO submission through licence approval — then the rifle is yours.",
    from: 11,
    to: 15,
  },
] as const;

function pad(index: number) {
  return String(index + 1).padStart(2, "0");
}

/** Premium Customer Journey — explains the path and invites the build. No junk carousel. */
export function JourneyStrip() {
  return (
    <section className="journey-strip" aria-label="Customer Journey — how a Custom Nation rifle is arranged">
      <div className="wrap journey-strip-grid">
        <div className="journey-copy">
          <p className="eyebrow">
            <span className="red-line" />
            Customer Journey
          </p>
          <h2>Fifteen steps. One rifle. No fog.</h2>
          <p>
            From a confirmed build to the rifle in your hands, Custom Nation runs a clear South African path —
            order, permits, transit, clearance, licence. Adult process. Plain language. You stay with the rifle
            the whole way.
          </p>
          <aside className="journey-informed">
            <span className="journey-informed-mark" aria-hidden="true" />
            <p>
              <strong>You stay informed.</strong> Quote, status, and next gate in writing — so you never chase the
              house for where things stand.
            </p>
          </aside>
          <div className="journey-actions">
            <Link className="button red" href="/customise">
              Build a rifle
            </Link>
            <Link className="button dark" href="/contact">
              Talk to the house
            </Link>
          </div>
        </div>

        <div className="journey-path" aria-label="The fifteen-step rifle path">
          <ol className="journey-chapters">
            {JOURNEY_CHAPTERS.map((chapter) => (
              <li key={chapter.label} className="journey-chapter">
                <div className="journey-chapter-head">
                  <p className="journey-kicker">{chapter.label}</p>
                  <p>{chapter.blurb}</p>
                </div>
                <ol className="journey-steps">
                  {HOME_JOURNEY_STEPS.slice(chapter.from, chapter.to).map((title, offset) => {
                    const i = chapter.from + offset;
                    const end = i === HOME_JOURNEY_STEPS.length - 1;
                    return (
                      <li key={title} className={end ? "journey-step is-finale" : "journey-step"}>
                        <span className="journey-step-num" aria-hidden="true">
                          {pad(i)}
                        </span>
                        <span className="journey-step-title">{title}</span>
                      </li>
                    );
                  })}
                </ol>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
