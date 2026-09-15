import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";

export function HomeBuilder() {
  return (
    <section className="home-builder" aria-label="Rifle builder">
      <div className="wrap home-builder-explainer">
        <div className="eyebrow">
          <span className="red-line" />
          03 / BUILD YOUR RIFLE
        </div>
        <h2>
          ORDER YOUR DREAM RIFLE
          <br />
          IN 7 STEPS!
        </h2>
        <p className="home-builder-lead">
          The best in precision components <em>DELIVERED!</em>
        </p>
        <div className="home-builder-video">
          <video
            src="/videos/builder-explainer.mp4"
            autoPlay
            muted
            loop
            playsInline
            controls
            preload="metadata"
            aria-label="Seven-step dream rifle explainer"
          />
        </div>
        <Link className="button red" href="/customise">
          Open the builder <ArrowUpRight size={19} />
        </Link>
      </div>
    </section>
  );
}
