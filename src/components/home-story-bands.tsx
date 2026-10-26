import { useEffect, useRef, useState } from "react";
import { ArrowRight, BadgeCheck, FileCheck2, Plane, ShieldCheck } from "lucide-react";
import { ClientJourneyTracker } from "@/components/client-journey-tracker";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { Link } from "@/components/site-chrome";
import {
  HOME_FEATURE_HOTSPOTS,
  HOME_GO_CUSTOM,
  HOME_JOURNEY,
  HOME_SA_USA,
  HOME_VISION,
  HOME_WHY_US,
  HOME_WHY_US_FIGURES,
} from "@/lib/home-brief";
import { asPublishedHotspotBanners, staticHotspotBanners, withSeedPins } from "@/lib/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

const WHY_ICONS = { shield: ShieldCheck, flag: BadgeCheck, file: FileCheck2, plane: Plane } as const;

/** True once the element has scrolled into view (always true without IntersectionObserver). */
function useInView<T extends Element>() {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

/** Counts up to `to` once visible; shows the final number straight away for reduced motion. */
function CountUp({ to, run, suffix = "" }: { to: number; run: boolean; suffix?: string }) {
  const [n, setN] = useState(to);
  useEffect(() => {
    if (!run) return;
    if (typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setN(to);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      setN(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    setN(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [run, to]);
  return (
    <>
      {n}
      {suffix}
    </>
  );
}

export function HomeVisionBand() {
  return (
    <section className="home-vision-band" aria-label="Our vision">
      <div className="wrap home-vision-inner">
        <div className="eyebrow">
          <EyebrowPipe />
          {HOME_VISION.eyebrow}
        </div>
        <p className="home-vision-mantra">{HOME_VISION.mantra}</p>
        <p className="home-vision-body">{HOME_VISION.body}</p>
      </div>
    </section>
  );
}

/** Kept for other surfaces; homepage v2 uses the merged SA–USA band instead. */
export function HomeWhyUsBand() {
  const [ref, seen] = useInView<HTMLElement>();
  const lead = HOME_WHY_US.lead.split(" ");
  return (
    <section ref={ref} className={`home-why-band home-why-v2${seen ? " is-in" : ""}`} aria-labelledby="home-why-heading">
      <div className="wrap home-why-v2-inner">
        <div className="home-why-v2-head">
          <p className="home-why-v2-eyebrow">
            <EyebrowPipe />
            {HOME_WHY_US.eyebrow}
          </p>
          <h2 id="home-why-heading" className="home-why-v2-lead">
            <span className="is-red">{lead[0]}</span> {lead.slice(1).join(" ")}
          </h2>
        </div>
        <ul className="home-why-v2-cards">
          {HOME_WHY_US.facts.map((fact, index) => {
            const meta = HOME_WHY_US_FIGURES[index];
            const Icon = WHY_ICONS[meta?.icon ?? "shield"];
            const suffix = meta?.figure.replace(/^\d+/, "") ?? "";
            return (
              <li key={fact} style={{ ["--i" as string]: index }}>
                <Icon className="home-why-v2-icon" size={26} strokeWidth={1.6} aria-hidden="true" />
                <span className="home-why-v2-figure" aria-hidden="true">
                  {meta?.count ? <CountUp to={meta.count} run={seen} suffix={suffix} /> : meta?.figure}
                </span>
                <span className="home-why-v2-fact">{fact}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** MDT and Grayboe hotspot banners before the news. Published CMS banners win; seed artwork is the fallback. */
export function HomeFeatureHotspots() {
  const { hotspotBanners } = usePublishedContent();
  const published = withSeedPins(asPublishedHotspotBanners(hotspotBanners ?? []));
  const seeds = staticHotspotBanners();
  const items = HOME_FEATURE_HOTSPOTS.flatMap((feature) => {
    const banner = published.find((b) => b.slug === feature.slug) ?? seeds.find((b) => b.slug === feature.slug);
    return banner ? [{ ...feature, banner }] : [];
  });
  if (!items.length) return null;
  return (
    <section className="home-feature-hotspots" aria-label="Featured">
      {items.map((item) => (
        <div key={item.slug} className="home-feature-hotspot">
          <HotspotBannerView banner={item.banner} />
          <div className="wrap home-feature-hotspot-foot">
            <span>Featured · {item.brand}</span>
            <Link href={item.href}>
              Explore {item.brand} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      ))}
    </section>
  );
}

/** Three Go Custom tiles. */
export function HomeGoCustomBand() {
  const [ref, seen] = useInView<HTMLElement>();
  return (
    <section ref={ref} className={`home-go-custom${seen ? " is-in" : ""}`} aria-labelledby="home-go-custom-heading">
      <div className="wrap">
        <div className="home-go-custom-head">
          <p className="home-why-v2-eyebrow is-dark">
            <EyebrowPipe />
            GO CUSTOM
          </p>
          <h2 id="home-go-custom-heading">Build it from the parts up.</h2>
        </div>
        <div className="home-go-custom-grid">
          {HOME_GO_CUSTOM.map((tile, index) => (
            <Link key={tile.href} className="home-go-custom-tile" href={tile.href} style={{ ["--i" as string]: index }}>
              <img src={encodeURI(tile.photo)} alt="" loading="lazy" decoding="async" width={960} height={1200} />
              <span className="home-go-custom-shade" aria-hidden="true" />
              <span className="home-go-custom-num" aria-hidden="true">
                0{index + 1}
              </span>
              <span className="home-go-custom-copy">
                <span className="home-go-custom-title">{tile.title}</span>
                <span className="home-go-custom-line">{tile.line}</span>
                <span className="home-go-custom-cta">
                  See options <ArrowRight size={16} aria-hidden="true" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Merged SA–USA band (Figma 614:625, 22 Oct 2026):
 * copy + why-us tiles, then client journey tracker full width.
 */
export function HomeSaUsaBand() {
  const [ref, seen] = useInView<HTMLElement>();
  return (
    <section
      ref={ref}
      className={`home-sa-usa-merged${seen ? " is-in" : ""}`}
      aria-labelledby="home-sa-usa-merged-heading"
    >
      <div className="home-sa-usa-merged-inner">
        <div className="home-sa-usa-merged-head">
          <div className="home-sa-usa-merged-copy">
            <p className="home-why-v2-eyebrow">
              <EyebrowPipe />
              {HOME_SA_USA.eyebrow}
            </p>
            <h2 id="home-sa-usa-merged-heading">{HOME_SA_USA.title}</h2>
            <p>{HOME_SA_USA.body[0]}</p>
            <p>{HOME_SA_USA.body[1]}</p>
            <div className="home-sa-usa-merged-ctas">
              <Link className="hb-button is-red" href={HOME_SA_USA.cta.href}>
                {HOME_SA_USA.cta.label} <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link className="hb-button is-outline" href={HOME_SA_USA.searchCta.href}>
                {HOME_SA_USA.searchCta.label} <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <ul className="home-sa-usa-merged-tiles" aria-label="Why Custom Nation">
            {HOME_WHY_US.facts.map((fact, index) => {
              const meta = HOME_WHY_US_FIGURES[index];
              const Icon = WHY_ICONS[meta?.icon ?? "shield"];
              const suffix = meta?.figure.replace(/^\d+/, "") ?? "";
              return (
                <li key={fact} style={{ ["--i" as string]: index }}>
                  <Icon className="home-why-v2-icon" size={26} strokeWidth={1.6} aria-hidden="true" />
                  <span className="home-why-v2-figure" aria-hidden="true">
                    {meta?.count ? <CountUp to={meta.count} run={seen} suffix={suffix} /> : meta?.figure}
                  </span>
                  <span className="home-why-v2-fact">{fact}</span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="home-sa-usa-merged-journey">
          <p className="home-sa-usa-merged-journey-eyebrow">{HOME_JOURNEY.eyebrow}</p>
          <p className="home-sa-usa-merged-journey-body">{HOME_JOURNEY.body}</p>
          {/* ClientJourneyTracker starts its stage loop via its own IntersectionObserver when scrolled into view. */}
          <ClientJourneyTracker />
        </div>
      </div>
    </section>
  );
}

/** Rifle configurator — one real product per step, each a part the configurator sells (Jonathan, 19 Oct 2026). */
const CONFIGURATOR_STEPS = [
  { label: "Stock", line: "Chassis or stock", src: "/images/configurator/md-01-co3-elite-chassis-black.png", alt: "MDT ACC Elite chassis, black" },
  { label: "Action", line: "The heart of the rifle", src: "/images/configurator/am-01-american-rifle-company-coup-de-grace.png", alt: "American Rifle Company Coup de Grâce action" },
  { label: "Barrel", line: "Calibre, contour, length", src: "/images/brand-photography/international-barrels/rimfire-prefit.jpg", alt: "IBI rimfire prefit barrel" },
  { label: "Trigger", line: "Single or two stage", src: "/images/configurator/tm-03-triggertech-diamond.png", alt: "TriggerTech Diamond trigger" },
  { label: "Glass", line: "Optics and accessories", src: "/images/configurator/falcon-s40i.png", alt: "Falcon S40i riflescope" },
] as const;

export function HomeConfiguratorBand() {
  const [ref, seen] = useInView<HTMLElement>();
  return (
    <section ref={ref} id="rifle-configurator" className={`home-config${seen ? " is-in" : ""}`} aria-labelledby="home-config-heading">
      <div className="wrap home-config-inner">
        <div className="home-config-head">
          <p className="home-why-v2-eyebrow">
            <EyebrowPipe />
            RIFLE CONFIGURATOR
          </p>
          <h2 id="home-config-heading">
            Build your rifle. <span className="is-red">Part by part.</span>
          </h2>
          <p className="home-config-copy">
            Choose your stock or chassis, then the action, barrel, trigger and glass. Watch the build come together, then send it to us and get your
            quote in your client space.
          </p>
          <Link className="hb-button is-red home-config-cta" href="/customise">
            Start your build <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <ol className="home-config-steps">
          {CONFIGURATOR_STEPS.map((step, index) => (
            <li key={step.label} style={{ ["--i" as string]: index }}>
              <span className="home-config-photo">
                <img src={step.src} alt={step.alt} loading="lazy" decoding="async" />
              </span>
              <span className="home-config-num" aria-hidden="true">
                0{index + 1}
              </span>
              <strong>{step.label}</strong>
              <span>{step.line}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
