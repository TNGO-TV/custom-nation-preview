import { useEffect, useRef, useState } from "react";
import { Link } from "@/components/site-chrome";

/** Homepage path. Labels stay in this order; the strip shows one at a time. */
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

const LAST = HOME_JOURNEY_STEPS.length - 1;

function pad(index: number) {
  return String(index + 1).padStart(2, "0");
}

/** Homepage path after the age gate. One step in view; all fifteen stay on the path. */
export function JourneyStrip() {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const stepLock = useRef(0);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      const dir = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(dir) < 8) return;
      const width = el.clientWidth || 1;
      const current = Math.round(el.scrollLeft / width);
      const next = current + (dir > 0 ? 1 : -1);
      if (next < 0 || next > LAST) return;
      event.preventDefault();
      if (Date.now() < stepLock.current) return;
      stepLock.current = Date.now() + 380;
      el.scrollTo({ left: next * width, behavior: "smooth" });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function go(next: number) {
    const el = scrollerRef.current;
    const clamped = Math.max(0, Math.min(LAST, next));
    setIndex(clamped);
    if (!el) return;
    el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
  }

  function onScroll() {
    const el = scrollerRef.current;
    if (!el || !el.clientWidth) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    if (next !== index && next >= 0 && next <= LAST) setIndex(next);
  }

  const atEnd = index === LAST;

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
            Fifteen steps. That is what it takes, from a confirmed build to the rifle. Move through them — do not
            try to read the whole path at once.
          </p>
          <aside className="journey-informed">
            <span className="journey-informed-mark" aria-hidden="true" />
            <p>
              <strong>You stay informed.</strong> The house writes in plain language, so you can see the quote, the
              rifle, and where things stand, without chasing.
            </p>
          </aside>
          <div className="journey-actions">
            <Link className="button red" href="/customise">
              Build a rifle
            </Link>
            <Link className="button dark" href="/contact">
              Contact us
            </Link>
          </div>
        </div>

        <div className="journey-player">
          <div
            className="journey-scroller"
            ref={scrollerRef}
            onScroll={onScroll}
            tabIndex={0}
            role="group"
            aria-roledescription="carousel"
            aria-label={`Rifle path, step ${index + 1} of ${HOME_JOURNEY_STEPS.length}`}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "ArrowDown") {
                event.preventDefault();
                go(index + 1);
              }
              if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
                event.preventDefault();
                go(index - 1);
              }
            }}
          >
            {HOME_JOURNEY_STEPS.map((title, i) => {
              const end = i === LAST;
              return (
                <article
                  key={title}
                  className={end ? "journey-slide journey-slide-end" : "journey-slide"}
                  aria-hidden={i === index ? undefined : true}
                >
                  <p className="journey-kicker">{end ? "The last step" : `Step ${pad(i)}`}</p>
                  <h3>{title}</h3>
                </article>
              );
            })}
          </div>

          <div className="journey-progress" aria-hidden="true">
            <span style={{ width: `${((index + 1) / HOME_JOURNEY_STEPS.length) * 100}%` }} />
          </div>

          <div className="journey-controls">
            <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>
              Previous
            </button>
            <p>
              {pad(index)} <span>of 15</span>
            </p>
            <button type="button" onClick={() => go(index + 1)} disabled={atEnd}>
              Next
            </button>
          </div>

          <ol className="journey-rail" aria-label="All fifteen steps, in order">
            {HOME_JOURNEY_STEPS.map((title, i) => (
              <li key={title}>
                <button
                  type="button"
                  className={i === index ? "is-current" : i < index ? "is-done" : undefined}
                  aria-current={i === index ? "step" : undefined}
                  aria-label={`${pad(i)} ${title}`}
                  onClick={() => go(i)}
                >
                  <span aria-hidden="true">{i + 1}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
