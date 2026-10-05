import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { HOME_SA_USA, HOME_VISION, HOME_WHY_US } from "@/lib/home-brief";

export function HomeVisionBand() {
  return (
    <section className="home-vision-band" aria-label="Our vision">
      <div className="wrap home-vision-inner">
        <div className="eyebrow">
          <span className="red-line" />
          {HOME_VISION.eyebrow}
        </div>
        <p className="home-vision-mantra">{HOME_VISION.mantra}</p>
        <p className="home-vision-body">{HOME_VISION.body}</p>
      </div>
    </section>
  );
}

export function HomeWhyUsBand() {
  return (
    <section className="home-why-band" aria-label="Why us">
      <div className="wrap">
        <div className="eyebrow">
          <span className="red-line" />
          {HOME_WHY_US.eyebrow}
        </div>
        <ul className="home-why-list">
          {HOME_WHY_US.bullets.map((item) => (
            <li key={item}>
              <span className="home-why-mark" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function HomeSaUsaBand() {
  return (
    <section className="home-sa-usa-band" aria-label="SA to USA">
      <div className="wrap home-sa-usa-inner">
        <div className="eyebrow">
          <span className="red-line" />
          {HOME_SA_USA.eyebrow}
        </div>
        <h2>{HOME_SA_USA.title}</h2>
        {HOME_SA_USA.body.map((paragraph) => (
          <p key={paragraph.slice(0, 24)}>{paragraph}</p>
        ))}
        <div className="actions">
          <Link className="button red" href={HOME_SA_USA.cta.href}>
            {HOME_SA_USA.cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
    </section>
  );
}
