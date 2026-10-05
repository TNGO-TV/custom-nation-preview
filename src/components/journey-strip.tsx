import { Link } from "@/components/site-chrome";
import { HOME_JOURNEY } from "@/lib/home-brief";

/** Fifteen-step rifle path — kept for Ops/docs references. */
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

/** Distinct HQ stage photos — Hardy CASO/fill pack; each src once only on homepage. */
const JOURNEY_STAGES = [
  {
    id: "phoenix-export",
    label: "Export Permit Approved",
    place: "Phoenix, Arizona",
    photo: "/images/home-journey/01-phoenix-export.jpg",
    alt: "Rifle in open country — export from the source",
  },
  {
    id: "lax-order",
    label: "Order at LAX",
    place: "Los Angeles",
    photo: "/images/home-journey/02-lax-order.jpg",
    alt: "Rifle in the field — order at LAX",
  },
  {
    id: "awaiting-flights",
    label: "Awaiting Flights",
    place: "",
    photo: "/images/home-journey/03-awaiting-flights.jpg",
    alt: "Hunter with rifle — awaiting flights",
  },
  {
    id: "or-tambo",
    label: "OR Tambo International",
    place: "Johannesburg",
    photo: "/images/home-journey/04-or-tambo.jpg",
    alt: "Marksman portrait — inbound via OR Tambo",
  },
  {
    id: "arrival",
    label: "Waiting for Order Arrival",
    place: "South Africa",
    photo: "/images/home-journey/05-arrival.webp",
    alt: "Project X in the field — arrival in South Africa",
  },
] as const;

/** Homepage Client Journey — portal copy left, premium photo stages right. */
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
            <Link className="button red" href="/customise">
              Build a rifle
            </Link>
            <Link className="button dark" href="/account">
              Client portal
            </Link>
            <Link className="button outline" href="/contact">
              Contact
            </Link>
          </div>
        </div>

        <div className="journey-photo-stages" aria-label="Order tracking stages">
          <ol className="journey-photo-list">
            {JOURNEY_STAGES.map((stage) => (
              <li key={stage.id} className="journey-photo-card">
                <div className="journey-photo-frame">
                  <img src={stage.photo} alt={stage.alt} loading="lazy" decoding="async" />
                </div>
                <div className="journey-photo-copy">
                  <strong>{stage.label}</strong>
                  {stage.place ? <small>{stage.place}</small> : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
