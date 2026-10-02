import { ArrowUpRight } from "lucide-react";
import { BrandProductLine } from "@/components/brand-product-line";
import { GrayboeStockBlock } from "@/components/grayboe-stock-block";
import { BrandHouseClose, FilmPlayer } from "@/components/brand-editorial";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import {
  grayboeHero,
  grayboeModels,
  grayboeUmc,
  grayboeUmcFilms,
} from "@/lib/grayboe-house";
import type { Brand } from "@/lib/catalogue";

export function GrayboeHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, grayboeHero);
  const cta = sales?.cta ?? { label: "Build on a Grayboe", href: "/customise?lock=grayboe" };

  return (
    <main id="main" className={`brand-house house-grayboe fit-${brandHouseFit(brand.slug)}`}>
      <section className="brand-cinematic">
        {heroSrc ? (
          <img className="brand-cinematic-image" src={heroSrc} alt={brand.heroAlt || brand.name} fetchPriority="high" />
        ) : null}
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>{brand.name}</h1>
          <p>The people's riflestock.</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <GrayboeStockBlock />
        <section id="umc" className="house-umc">
          <div>
            <p className="eyebrow">
              <span className="red-line" />
              UMC
            </p>
            <h2>{grayboeUmc.title}</h2>
            <a className="text-link" href={grayboeUmc.moreHref}>
              Films <ArrowUpRight size={16} />
            </a>
          </div>
          <figure className="house-still house-frame">
            <img src={grayboeUmc.image} alt="Universal Mini Chassis" />
          </figure>
        </section>

        {grayboeModels.map((model) => (
          <section key={model.id} id={model.id} className="house-model">
            <div className="house-split">
              <div>
                <p className="eyebrow">
                  <span className="red-line" />
                  {model.name}
                </p>
                <h2>{model.name}</h2>
                <p className="house-label">{model.intro}</p>
              </div>
              <FilmPlayer item={{ ...model.film, description: model.film.description }} />
            </div>
            <HousePhotoScroller photos={model.stills} label={`${model.name} photos`} />
          </section>
        ))}

        <section id="umc-videos" className="house-films">
          <p className="eyebrow">
            <span className="red-line" />
            UMC
          </p>
          <h2>Films</h2>
          <div className="library-stage">
            {grayboeUmcFilms.map((film) => (
              <FilmPlayer item={film} key={film.url} />
            ))}
          </div>
        </section>

        <section className="house-prices">
          <h2>Build</h2>
          <div className="house-deals-actions">
            <Link className="button red" href="/specials">
              Specials <ArrowUpRight size={18} />
            </Link>
            <Link className="button outline" href={cta.href}>
              {cta.label}
            </Link>
          </div>
        </section>
        <BrandProductLine brandSlug={brand.slug} />
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
