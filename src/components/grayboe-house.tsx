import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose, FilmPlayer } from "@/components/brand-editorial";
import { Link } from "@/components/site-chrome";
import { brandHouseFit, brandHousePhoto } from "@/lib/brand-house";
import { salesFor } from "@/lib/brand-sales";
import {
  grayboeColours,
  grayboeIntro,
  grayboeModels,
  grayboePrices,
  grayboeUmc,
  grayboeUmcFilms,
} from "@/lib/grayboe-house";
import type { Brand } from "@/lib/catalogue";

export function GrayboeHouse({ brand }: { brand: Brand }) {
  const sales = salesFor(brand.slug);
  const heroSrc = sales?.heroImage || brandHousePhoto(brand.slug, brand.heroImage);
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
          <p>{sales?.description ?? "It's more than a rifle stock."}</p>
          <Link className="button red" href={cta.href}>
            {cta.label} <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="brand-story">
          <h2>The people's riflestock.</h2>
          <div>
            {grayboeIntro.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section id="umc" className="house-umc">
          <div>
            <p className="eyebrow">
              <span className="red-line" />
              Universal Mini Chassis
            </p>
            <h2>{grayboeUmc.title}</h2>
            {grayboeUmc.copy.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <a className="text-link" href={grayboeUmc.moreHref}>
              Explore the UMC films <ArrowUpRight size={16} />
            </a>
          </div>
          <figure className="house-still">
            <img src={grayboeUmc.image} alt="Grayboe Universal Mini Chassis" />
          </figure>
        </section>

        {grayboeModels.map((model) => {
          const colours = grayboeColours(model.id);
          return (
            <section key={model.id} id={model.id} className="house-model">
              <div className="house-split">
                <div>
                  <p className="eyebrow">
                    <span className="red-line" />
                    {model.name}
                  </p>
                  <h2>{model.name}</h2>
                  <p>{model.intro}</p>
                </div>
                <FilmPlayer item={{ ...model.film, description: model.film.description }} />
              </div>
              {colours.length ? (
                <div className="house-colours">
                  <h3>Colours</h3>
                  <ul>
                    {colours.map((colour) => (
                      <li key={colour.id}>
                        <img src={colour.image} alt={`${model.name} ${colour.name}`} />
                        <span>{colour.name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <div className="house-life">
                {model.stills.map((photo) => (
                  <figure key={photo.src}>
                    <img src={photo.src} alt={photo.caption} />
                    <figcaption>{photo.caption}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          );
        })}

        <section id="umc-videos" className="house-films">
          <p className="eyebrow">
            <span className="red-line" />
            Universal Mini Chassis
          </p>
          <h2>UMC instructional films</h2>
          <div className="library-stage">
            {grayboeUmcFilms.map((film) => (
              <FilmPlayer item={film} key={film.url} />
            ))}
          </div>
        </section>

        <section className="house-prices">
          <h2>Stock prices</h2>
          <p>
            South African selling prices are quoted on the build. Full rifle packages we have developed on Grayboe
            stocks live on Specials.
          </p>
          <ul className="house-price-list">
            {grayboePrices.map((row) => (
              <li key={row.name}>
                <strong>{row.name}</strong>
                <span>{row.price}</span>
              </li>
            ))}
          </ul>
          <div className="house-deals-actions">
            <Link className="button red" href="/specials">
              See full rifle builds <ArrowUpRight size={18} />
            </Link>
            <Link className="button outline" href={cta.href}>
              {cta.label}
            </Link>
          </div>
        </section>
      </div>
      <BrandHouseClose href={cta.href} />
    </main>
  );
}
