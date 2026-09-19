import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { Link } from "@/components/site-chrome";
import { mdtFounded, mdtGen3, mdtLines, mdtMindset } from "@/lib/mdt-house";
import type { Brand } from "@/lib/catalogue";

export function MdtHouse({ brand }: { brand: Brand }) {
  return (
    <main id="main" className="brand-house house-mdt fit-contain">
      <section className="house-open">
        <div className="wrap house-open-grid">
          <div>
            <p className="eyebrow">
              <span className="red-line" />
              {brand.origin}
            </p>
            <h1>{brand.name}</h1>
            <p>{mdtMindset}</p>
            <Link className="button red" href="/customise">
              Talk to us about MDT <ArrowUpRight size={18} />
            </Link>
          </div>
          <figure className="house-open-mark">
            <img src="/images/brands/mdt.svg" alt="MDT" />
          </figure>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="brand-story">
          <h2>Modular to the core.</h2>
          <div>
            {mdtFounded.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section id="lss-gen3" className="house-hybrid">
          <div className="house-hybrid-copy">
            <p className="eyebrow">
              <span className="red-line" />
              {mdtGen3.kicker}
            </p>
            <h2>{mdtGen3.title}</h2>
            {mdtGen3.copy.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <ol className="house-features house-mdt-steps">
            {mdtGen3.steps.map((step, index) => (
              <li key={step.name}>
                <p className="eyebrow">
                  <span className="red-line" />
                  Step {index + 1}
                </p>
                <h3>{step.name}</h3>
                <p>{step.copy}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="the-chassis" className="house-rifles">
          <h2>The chassis we hold.</h2>
          {mdtLines.map((item) => (
            <article key={item.id} className="house-mdt-line">
              <p className="eyebrow">
                <span className="red-line" />
                MDT
              </p>
              <h3>{item.name}</h3>
              <p>{item.line}</p>
            </article>
          ))}
        </section>

        <section className="house-action house-mdt-pair">
          <div>
            <p className="eyebrow">
              <span className="red-line" />
              With IBI
            </p>
            <h2>Deuce 2.0 in an MDT chassis.</h2>
            <p>
              The Rimfire Deuce 2.0 on the IBI house sits in an MDT chassis. That is how a lot of the competition rifles
              leave this shop — IBI action, MDT furniture, quoted as one rifle.
            </p>
            <div className="house-deals-actions">
              <Link className="button red" href="/brands/international-barrels">
                IBI Precision Systems <ArrowUpRight size={18} />
              </Link>
              <Link className="button outline" href="/customise">
                Build the rifle
              </Link>
            </div>
          </div>
          <figure className="house-open-photo">
            <img src="/images/ibi/deuce-hero.jpg" alt="IBI Rimfire Deuce 2.0 in an MDT chassis" />
          </figure>
        </section>
      </div>
      <BrandHouseClose href="/customise" />
    </main>
  );
}
