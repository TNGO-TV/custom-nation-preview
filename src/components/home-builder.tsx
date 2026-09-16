import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";

export function HomeBuilder() {
  return (
    <section className="home-builder home-builder-spaced" aria-label="Rifle builder">
      <div className="wrap home-builder-explainer">
        <p className="home-builder-kicker">BUILD YOUR RIFLE</p>
        <h2>
          BUILD YOUR RIFLE.
          <br />
          PRETORIA QUOTES.
        </h2>
        <p className="home-builder-lead">
          Pick the action, the barrel, the stock and the glass. Pretoria quotes the build.
        </p>
        <Link className="button red" href="/customise">
          Open the builder <ArrowUpRight size={19} />
        </Link>
      </div>
    </section>
  );
}
