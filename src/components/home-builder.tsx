import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";
import { HOUSE_BUILDER } from "@/lib/brand-house";

export function HomeBuilder() {
  return (
    <section className="home-builder" aria-label="Rifle builder">
      <div className="home-builder-layout">
        <div className="home-builder-photo home-frame home-frame-cover">
          <img
            src={HOUSE_BUILDER}
            alt="Rifle in the field"
            width={1200}
            height={800}
            loading="lazy"
            decoding="async"
          />
        </div>
        <div className="home-builder-explainer">
          <p className="home-builder-kicker">Build your rifle</p>
          <h2>
            Action, barrel,
            <br />
            stock and glass.
          </h2>
          <p className="home-builder-lead">
            Pick the parts. We quote the build. A quote is not an order.
          </p>
          <Link className="button red" href="/customise">
            Open the builder <ArrowUpRight size={19} />
          </Link>
        </div>
      </div>
    </section>
  );
}
