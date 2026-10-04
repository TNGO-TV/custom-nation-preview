import { Link } from "@/components/site-chrome";

const STEPS = [
  {
    n: "01",
    title: "Ask",
    body: "Say what you want to shoot, or start the rifle in Build Your Rifle.",
  },
  {
    n: "02",
    title: "Quote",
    body: "We send a written quote. A quote is not an order.",
  },
  {
    n: "03",
    title: "Build",
    body: "The parts and the paperwork stay with that rifle.",
  },
  {
    n: "04",
    title: "Hear back",
    body: "The house writes in plain language, so you know where things stand.",
  },
];

/** Homepage path after the age gate. Day can refine the voice. */
export function JourneyStrip() {
  return (
    <section className="journey-strip" aria-label="How a Custom Nation rifle is arranged">
      <div className="wrap journey-strip-grid">
        <div className="journey-copy">
          <p className="eyebrow">
            <span className="red-line" />
            The path
          </p>
          <h2>Stay with the rifle.</h2>
          <p>
            You ask. We quote. You follow the build. Messages come back from the house, so you are not left guessing.
          </p>
          <p>
            A clearer client path is planned: one place to see the quote, the rifle, and notes from us, without chasing.
          </p>
          <div className="journey-actions">
            <Link className="button red" href="/customise">
              Build a rifle
            </Link>
            <Link className="button dark" href="/contact">
              Contact us
            </Link>
          </div>
        </div>
        <ol className="journey-steps">
          {STEPS.map((step) => (
            <li key={step.n}>
              <span>{step.n}</span>
              <strong>{step.title}</strong>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
