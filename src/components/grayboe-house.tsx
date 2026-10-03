import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose, FilmPlayer } from "@/components/brand-editorial";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { salesFor } from "@/lib/brand-sales";
import { grayboeHero, grayboeIntro, grayboeModels } from "@/lib/grayboe-house";
import type { Brand } from "@/lib/catalogue";

function GrayboeModelBlock({ model }: { model: (typeof grayboeModels)[number] }) {
  return (
    <section className="grayboe-model" id={`grayboe-${model.id}`} aria-labelledby={`grayboe-${model.id}-title`}>
      <div className="grayboe-model-info">
        <div className="grayboe-model-intro">
          <p className="eyebrow">
            <span className="red-line" />
            Grayboe
          </p>
          <h2 id={`grayboe-${model.id}-title`}>{model.name}</h2>
          {model.kicker ? <h3>{model.kicker}</h3> : null}
          <p>{model.intro}</p>
        </div>
        <div className="grayboe-model-features">
          <p className="eyebrow">
            <span className="red-line" />
            Features
          </p>
          <ul>
            {model.features.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grayboe-model-media">
        <div className="grayboe-model-video">
          <FilmPlayer item={{ title: `${model.name} film`, url: model.video, description: `${model.name} film` }} />
        </div>
        <div className="grayboe-model-colours">
          <p className="eyebrow">
            <span className="red-line" />
            Colours
          </p>
          <HousePhotoScroller photos={model.colours} label={`${model.name} colours`} />
        </div>
      </div>
    </section>
  );
}

export function GrayboeHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brand.heroImage || grayboeHero;
  const cta = sales?.cta ?? { label: "Build on a Grayboe", href: "/customise?lock=grayboe" };

  return (
    <main id="main" className="brand-house house-grayboe fit-cover">
      <section className="brand-cinematic grayboe-hero">
        <img className="brand-cinematic-image" src={heroSrc} alt={brand.heroAlt || "Grayboe rifle stocks"} fetchPriority="high" />
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>GRAYBOE RIFLE STOCKS</h1>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="grayboe-brand-story" aria-label="About Grayboe">
          <img className="grayboe-story-logo" src={brand.logo} alt="Grayboe logo" />
          <div className="grayboe-story-copy">
            {grayboeIntro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className="grayboe-models" aria-label="Grayboe rifle stocks">
          {grayboeModels.map((model) => (
            <GrayboeModelBlock key={model.id} model={model} />
          ))}
        </section>
      </div>
      <BrandHouseClose href={cta.href} label={cta.label} />
    </main>
  );
}
