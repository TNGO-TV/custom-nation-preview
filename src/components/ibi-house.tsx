import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { Link } from "@/components/site-chrome";
import { photoHouseFit } from "@/lib/brand-house";
import {
  ibiDeuce,
  ibiDifference,
  ibiHero,
  ibiHmb,
  ibiMindset,
  ibiRimfire,
} from "@/lib/ibi-house";
import type { Brand } from "@/lib/catalogue";

const lines = [
  {
    id: "stainless",
    name: ibiDifference.stainless.title,
    copy: "Prefit and custom stainless barrels.",
    image: ibiDifference.stainless.image,
  },
  {
    id: "carbon",
    name: ibiDifference.carbon.title,
    copy: "Carbon-fibre barrels. Light and stiff.",
    image: ibiDifference.carbon.image,
  },
  {
    id: "rimfire",
    name: ibiRimfire.title,
    copy: "Prefit and drop-in rimfire barrels.",
    image: ibiRimfire.stills[0]?.src ?? "",
  },
  {
    id: "deuce",
    name: ibiDeuce.title,
    copy: "IBI action.",
    image: ibiDeuce.photos[0]?.src ?? "",
  },
  {
    id: "hmb",
    name: ibiHmb.title,
    copy: "Tactical action.",
    image: ibiHmb.photos[0]?.src ?? "",
  },
];

export function IbiHouse({ brand }: { brand: Brand }) {
  const cta = { label: "Build with IBI", href: "/customise" };

  return (
    <main id="main" className="brand-house house-ibi fit-contain">
      <section className="brand-cinematic">
        <img className="brand-cinematic-image" src={ibiHero} alt={brand.heroAlt || brand.name} fetchPriority="high" />
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>{brand.name}</h1>
          <p>{ibiMindset}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="brand-story">
          <h2>Precision barrels.</h2>
          <div>
            <p>{ibiMindset}</p>
          </div>
        </section>

        <section id="the-rifles" className="house-rifles">
          <h2>The barrels and actions.</h2>
          {lines.map((model, index) => (
            <article
              key={model.id}
              id={model.id}
              className={`house-rifle-row${index % 2 ? " house-rifle-row-flip" : ""}`}
            >
              {model.image ? (
                <figure className={`house-still house-frame fit-${photoHouseFit(model.image)}`}>
                  <img src={model.image} alt={model.name} />
                </figure>
              ) : null}
              <div>
                <p className="eyebrow">
                  <span className="red-line" />
                  IBI
                </p>
                <h3>{model.name}</h3>
                <p>{model.copy}</p>
              </div>
            </article>
          ))}
        </section>

        <div className="house-deals-actions">
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
