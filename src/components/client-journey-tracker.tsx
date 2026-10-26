import { useEffect, useRef } from "react";

/**
 * Homepage client journey tracker (Jonathan's brief, 10 Oct 2026).
 * One example order: US supplier → Phoenix, AZ → (flight) OR Tambo → dealer → collect.
 * Europe and New Zealand flights take off with the US flight and land one after another.
 * Each sub-step flashes in and out in the live feed. Holds still for reduced motion.
 */

export const JOURNEY_MILESTONES = [
  { name: "Order placed", steps: ["Quote Accepted", "Invoice sent", "Payment Received", "PO sent to 4 Peaks", "Import Docs Submitted to SAPS", "Export Papers Concluded in USA, EU or NZ"] },
  { name: "Import permit received", steps: ["Flights Booked to OR Tambo", "Clients Upload ID + Competency Certificate", "Export Clearance Submitted", "Order Departs"] },
  { name: "Order arrived in South Africa", steps: ["Customs Clearance", "SAPS Inspection", "Order Cleared"] },
  { name: "Order on way to dealer", steps: [] },
  { name: "Arrived at dealership", steps: ["Client sent SAPS 271 + 350B + Motivation", "Client Submits Licence Application at local DFO", "Client Firearm Licence Approved"] },
  { name: "Collect your dream rifle", steps: [] },
] as const;

type JourneyEvent = {
  type: "step" | "move" | "hold";
  m: number;
  at?: number;
  leg?: number;
  text: string;
  dur: number;
  big?: boolean;
  start: number;
};

const STEP = 1100;
const RED = "#AD322C";
const DARK = "#242722";
const RING = "rgba(252,250,244,0.6)";

const STOPS = [
  /* x nudged in so middle-anchored labels stay inside viewBox (US SUPPLIER was clipping to "S SUPPLIER"). */
  { x: 78, y: 150, name: "US SUPPLIER", ly: 128 },
  { x: 130, y: 225, name: "PHOENIX, AZ", ly: 257 },
  { x: 620, y: 225, name: "OR TAMBO", ly: 248 },
  { x: 720, y: 275, name: "DEALER", ly: 300 },
  { x: 840, y: 300, name: "DREAM RIFLE", ly: 278 },
];
// leg i runs from stop i to stop i + 1
const LEGS = [
  "M78 150 Q100 205 130 225",
  "M130 225 Q380 10 620 225",
  "M620 225 Q670 285 720 275",
  "M720 275 Q780 248 840 300",
];
const ROUTE_EU = "M430 72 Q560 70 620 225";
const ROUTE_NZ = "M955 280 Q810 90 620 225";
const PLANE =
  "M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z";

function buildScript(): { events: JourneyEvent[]; total: number } {
  const S = (m: number, at: number, text: string, big = false) => ({ type: "step" as const, m, at, text, dur: STEP, big });
  const raw = [
    S(0, 0, "Quote Accepted"), S(0, 0, "Invoice sent"), S(0, 0, "Payment Received"), S(0, 0, "PO sent to 4 Peaks"),
    { type: "move" as const, m: 0, leg: 0, dur: 1500, text: "Delivered to Phoenix, Arizona" },
    S(0, 1, "Import Docs Submitted to SAPS"), S(0, 1, "Export Papers Concluded in USA, EU or NZ"),
    S(1, 1, "Flights Booked to OR Tambo"), S(1, 1, "Clients Upload ID + Competency Certificate"), S(1, 1, "Export Clearance Submitted"), S(1, 1, "Order Departs", true),
    { type: "move" as const, m: 1, leg: 1, dur: 3800, text: "In the air · USA, Europe and New Zealand to OR Tambo" },
    S(2, 2, "Customs Clearance"), S(2, 2, "SAPS Inspection"), S(2, 2, "Order Cleared"),
    { type: "move" as const, m: 3, leg: 2, dur: 1800, text: "On the road to your dealer" },
    S(4, 3, "Client sent SAPS 271 + 350B + Motivation"), S(4, 3, "Client Submits Licence Application at local DFO"), S(4, 3, "Client Firearm Licence Approved"),
    { type: "move" as const, m: 5, leg: 3, dur: 1300, text: "Ready for collection" },
    { type: "hold" as const, m: 5, at: 4, dur: 3200, text: "Collect your dream rifle", big: true },
  ];
  let acc = 0;
  const events = raw.map((e) => {
    const out = { ...e, start: acc } as JourneyEvent;
    acc += e.dur;
    return out;
  });
  return { events, total: acc };
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export function ClientJourneyTracker() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const q = <T extends Element>(sel: string) => el.querySelector(sel) as T;
    const qa = <T extends Element>(sel: string) => [...el.querySelectorAll(sel)] as T[];
    const legs = qa<SVGPathElement>("[data-leg]");
    const trails = qa<SVGPathElement>("[data-trail]");
    const dots = qa<SVGCircleElement>("[data-stop]");
    const miles = qa<HTMLLIElement>("[data-mile]");
    const plane = q<SVGGElement>("[data-plane]");
    const mover = q<SVGCircleElement>("[data-mover]");
    const pulse = q<SVGCircleElement>("[data-pulse]");
    const landing = q<SVGCircleElement>("[data-landing]");
    const stepEl = q<HTMLDivElement>("[data-step]");
    const stepText = q<HTMLSpanElement>("[data-step-text]");
    const mileName = q<HTMLElement>("[data-mile-name]");
    const mileK = q<HTMLElement>("[data-mile-k]");
    const liveText = q<HTMLElement>("[data-live]");
    const ambient = qa<SVGGElement>("[data-ambient]").map((g, i) => {
      const path = q<SVGPathElement>(i === 0 ? "[data-route-eu]" : "[data-route-nz]");
      return { g, path, len: path.getTotalLength(), dur: i === 0 ? 2400 : 3100, from: 0 };
    });
    const lens = legs.map((p) => p.getTotalLength());
    trails.forEach((t, i) => {
      t.style.strokeDasharray = String(lens[i]);
      t.style.strokeDashoffset = String(lens[i]);
    });

    const { events, total } = buildScript();
    const usFlight = events.find((e) => e.type === "move" && e.leg === 1)!;
    ambient.forEach((a) => (a.from = usFlight.start));

    const at = (path: SVGPathElement, len: number, k: number) => {
      const p = path.getPointAtLength(len * k);
      const n = path.getPointAtLength(Math.min(len, len * k + 1));
      return { x: p.x, y: p.y, a: (Math.atan2(n.y - p.y, n.x - p.x) * 180) / Math.PI + 45 };
    };

    function showStep(e: JourneyEvent, animate = true) {
      stepEl.classList.remove("is-flash", "is-big", "is-move");
      void stepEl.offsetWidth;
      stepText.textContent = e.text;
      if (e.big) stepEl.classList.add("is-big");
      if (e.type === "move") stepEl.classList.add("is-move");
      if (animate) {
        stepEl.style.animationDuration = `${e.type === "step" ? e.dur : Math.min(e.dur, 2600)}ms`;
        stepEl.classList.add("is-flash");
      }
      mileName.textContent = JOURNEY_MILESTONES[e.m].name;
      mileK.textContent = `Stage ${e.m + 1} of 6`;
      liveText.textContent = e.type === "hold" ? "Delivered" : "Live tracking";
      miles.forEach((li, k) => {
        li.classList.toggle("is-done", k < e.m || (e.type === "hold" && k === 5));
        li.classList.toggle("is-now", k === e.m && e.type !== "hold");
      });
    }

    function setTravel(e: JourneyEvent, k: number) {
      const done = events.filter((x) => x.type === "move" && x.start + x.dur <= e.start).map((x) => x.leg);
      trails.forEach((t, i) => {
        const full = done.includes(i);
        const active = e.type === "move" && e.leg === i;
        t.style.strokeDashoffset = String(full ? 0 : active ? lens[i] * (1 - k) : lens[i]);
      });
      const reached = e.type === "move" ? e.leg! : e.at!;
      dots.forEach((d, i) => {
        d.setAttribute("fill", i <= reached ? RED : DARK);
        d.setAttribute("stroke", i <= reached ? RED : RING);
      });
      if (e.type === "move") {
        const p = at(legs[e.leg!], lens[e.leg!], k);
        if (e.leg === 1) {
          plane.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${p.a})`);
          plane.setAttribute("opacity", "1");
          mover.setAttribute("opacity", "0");
        } else {
          mover.setAttribute("cx", String(p.x));
          mover.setAttribute("cy", String(p.y));
          mover.setAttribute("opacity", "1");
          plane.setAttribute("opacity", "0");
        }
        pulse.setAttribute("opacity", "0");
      } else {
        plane.setAttribute("opacity", "0");
        mover.setAttribute("opacity", "0");
        const s = STOPS[e.at!];
        pulse.setAttribute("cx", String(s.x));
        pulse.setAttribute("cy", String(s.y));
      }
    }

    function moveAmbient(t: number) {
      let ring: number | null = null;
      for (const a of ambient) {
        const raw = (t - a.from) / a.dur;
        if (raw < 0 || raw > 1) {
          a.g.setAttribute("opacity", "0");
          if (raw > 1 && raw < 1 + 800 / a.dur) ring = ((raw - 1) * a.dur) / 800;
          continue;
        }
        const p = at(a.path, a.len, ease(raw));
        a.g.setAttribute("transform", `translate(${p.x} ${p.y}) rotate(${p.a}) scale(0.8)`);
        a.g.setAttribute("opacity", "0.85");
      }
      const usEnd = usFlight.start + usFlight.dur;
      if (ring === null && t > usEnd && t < usEnd + 800) ring = (t - usEnd) / 800;
      if (ring !== null) {
        landing.setAttribute("r", String(10 + ring * 30));
        landing.setAttribute("opacity", (1 - ring).toFixed(2));
      } else landing.setAttribute("opacity", "0");
    }

    // Resting frame: order at OR Tambo, SAPS Inspection.
    const rest = events.find((e) => e.text === "SAPS Inspection")!;
    showStep(rest, false);
    setTravel(rest, 1);
    pulse.setAttribute("r", "20");
    pulse.setAttribute("opacity", "0.6");
    moveAmbient(-1);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let start: number | null = null;
    let current = -1;
    const frame = (now: number) => {
      if (start === null) start = now;
      const t = (now - start) % total;
      const i = events.findIndex((e) => t >= e.start && t < e.start + e.dur);
      const e = events[i];
      if (i !== current) {
        current = i;
        showStep(e);
      }
      setTravel(e, ease((t - e.start) / e.dur));
      if (e.type !== "move") {
        const p = (now % 1500) / 1500;
        pulse.setAttribute("r", String(12 + p * 26));
        pulse.setAttribute("opacity", String(1 - p));
      }
      moveAmbient(t);
      raf = requestAnimationFrame(frame);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting && !raf) {
            start = null;
            current = -1;
            raf = requestAnimationFrame(frame);
          } else if (!en.isIntersecting && raf) {
            cancelAnimationFrame(raf);
            raf = 0;
          }
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="journey-tracker" ref={root} aria-label="Example order tracker">
      <div className="journey-tracker-head">
        <div className="journey-tracker-order">
          Order CN-2026-0147 <small>Example order</small>
        </div>
        <div className="journey-tracker-live">
          <i aria-hidden="true" />
          <span data-live>Live tracking</span>
        </div>
      </div>

      <svg className="journey-tracker-map" viewBox="0 0 1040 340" role="img" aria-label="Orders fly from the USA (via Phoenix, Arizona), Europe and New Zealand into OR Tambo International, then go by road to the dealer for collection">
        <defs>
          <radialGradient id="journey-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor={RED} stopOpacity="0.6" />
            <stop offset="1" stopColor={RED} stopOpacity="0" />
          </radialGradient>
        </defs>
        <g stroke="rgba(252,250,244,0.06)" strokeWidth="1">
          {[85, 170, 255].map((y) => (
            <line key={`h${y}`} x1="0" y1={y} x2="1040" y2={y} />
          ))}
          {[200, 400, 600, 800].map((x) => (
            <line key={`v${x}`} x1={x} y1="0" x2={x} y2="340" />
          ))}
        </g>
        <text x="30" y="325" className="journey-sub">USA · ALL ORDERS VIA PHOENIX</text>
        <text x="400" y="325" className="journey-sub">EUROPE</text>
        <text x="590" y="325" className="journey-sub">SOUTH AFRICA</text>
        <text x="900" y="325" className="journey-sub">NEW ZEALAND</text>

        <g fill="none" strokeLinecap="round">
          <path data-route-eu d={ROUTE_EU} stroke="rgba(173,50,44,0.45)" strokeWidth="2" strokeDasharray="4 8" />
          <path data-route-nz d={ROUTE_NZ} stroke="rgba(173,50,44,0.45)" strokeWidth="2" strokeDasharray="4 8" />
          {LEGS.map((d) => (
            <path key={`leg-${d}`} data-leg d={d} stroke="rgba(252,250,244,0.22)" strokeWidth="2" strokeDasharray="4 8" />
          ))}
          {LEGS.map((d) => (
            <path key={`trail-${d}`} data-trail d={d} stroke={RED} strokeWidth="3" />
          ))}
        </g>
        <g>
          <circle cx="430" cy="72" r="7" fill={DARK} stroke={RING} strokeWidth="2" />
          <text x="430" y="50" textAnchor="middle" className="journey-place">EUROPE</text>
          <circle cx="955" cy="280" r="7" fill={DARK} stroke={RING} strokeWidth="2" />
          <text x="960" y="306" textAnchor="middle" className="journey-place">NEW ZEALAND</text>
        </g>
        {STOPS.map((s, i) => (
          <g key={s.name}>
            <circle data-stop cx={s.x} cy={s.y} r={i === 4 ? 10 : 8} fill={DARK} stroke={RING} strokeWidth="2" />
            <text x={s.x} y={s.ly} textAnchor="middle" className="journey-place">{s.name}</text>
          </g>
        ))}
        <circle data-landing cx="620" cy="225" r="10" fill="none" stroke="#E07B74" strokeWidth="2" opacity="0" />
        <circle data-pulse r="12" fill="url(#journey-glow)" />
        <circle data-mover r="7" fill="#FCFAF4" opacity="0" />
        {[0, 1].map((i) => (
          <g key={`ambient-${i}`} data-ambient opacity="0">
            <path d={PLANE} fill="#FCFAF4" transform="translate(-12 -12)" />
          </g>
        ))}
        <g data-plane opacity="0">
          <path d={PLANE} fill="#FCFAF4" transform="translate(-12 -12)" />
        </g>
      </svg>

      <div className="journey-tracker-feed" aria-live="polite">
        <div className="journey-tracker-milestone">
          <span data-mile-k>Stage 3 of 6</span>
          <b data-mile-name>Order arrived in South Africa</b>
        </div>
        <div className="journey-tracker-step" data-step>
          <span className="journey-tracker-tick" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="#FCFAF4" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d="m5 12 5 5 9-10" />
            </svg>
          </span>
          <span data-step-text>SAPS Inspection</span>
        </div>
      </div>

      <ol className="journey-tracker-miles">
        {JOURNEY_MILESTONES.map((m) => (
          <li key={m.name} data-mile>
            {m.name}
          </li>
        ))}
      </ol>
    </div>
  );
}
