import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";

export function HomeBuilder() {
  return (
    <section className="home-builder" aria-label="Custom-build service availability">
      <div className="wrap home-builder-explainer">
        <div className="eyebrow">
          <span className="red-line" />
          03 / CUSTOM-BUILD SERVICE
        </div>
        <h2>COMING SOON.</h2>
        <p className="home-builder-lead">
          Online custom-build enquiries are not available yet.
        </p>
        <Link className="button red" href="/customise">
          Service availability <ArrowUpRight size={19} />
        </Link>
      </div>
    </section>
  );
}
