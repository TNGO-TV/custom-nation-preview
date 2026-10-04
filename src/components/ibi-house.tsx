import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { HouseQuote } from "@/components/house-quote";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { Link } from "@/components/site-chrome";
import { salesFor } from "@/lib/brand-sales";
import {
  ibiCentrefire,
  ibiContours,
  ibiDeuce,
  ibiDifference,
  ibiHero,
  ibiHmb,
  ibiMindset,
  ibiOpenPhoto,
  ibiRimfire,
  ibiTabs,
} from "@/lib/ibi-house";
import type { Brand } from "@/lib/catalogue";

export function IbiHouse({ brand }: { brand: Brand }) {
  const contours = ibiContours();
  const stainless = contours.filter((row) => row.family === "stainless");
  const carbon = contours.filter((row) => row.family === "carbon");
  const [tab, setTab] = useState<(typeof ibiTabs)[number]["id"]>("rimfire");

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash === "rimfire" || hash === "centrefire" || hash === "actions") setTab(hash);
  }, []);

  function selectTab(id: (typeof ibiTabs)[number]["id"]) {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
  }

  return (
    <main id="main" className="brand-house house-ibi fit-cover">
      <section className="brand-cinematic">
        <img
          className="brand-cinematic-image"
          src={ibiHero}
          alt={brand.heroAlt || brand.name}
          fetchPriority="high"
        />
        <div className="brand-cinematic-shade" />
        <div className="wrap brand-cinematic-copy">
          <p className="eyebrow">
            <span className="red-line" />
            {brand.origin}
          </p>
          <h1>{brand.name}</h1>
          <p>{ibiMindset}</p>
          <Link className="button red" href="/customise">
            Build with IBI <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>

      <section className="house-open">
        <div className="wrap house-open-grid">
          <div>
            <p className="eyebrow">
              <span className="red-line" />
              IBI
            </p>
            <h2>Precision barrels.</h2>
          </div>
          <figure className="house-open-photo house-frame">
            <img src={ibiOpenPhoto} alt="IBI Deuce 2.0" />
          </figure>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="house-difference">
          <p className="eyebrow">
            <span className="red-line" />
            Materials
          </p>
          <div className="house-split-cards">
            {([ibiDifference.stainless, ibiDifference.carbon] as const).map((block) => (
              <article key={block.title}>
                <div className="house-still house-frame">
                  <img src={block.image} alt={block.title} />
                </div>
                <h3>{block.title}</h3>
              </article>
            ))}
          </div>
        </section>

        <section className="house-tabs" aria-label="IBI range">
          <div className="house-tablist" role="tablist">
            {ibiTabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-controls={item.id}
                className={tab === item.id ? "selected" : undefined}
                onClick={() => selectTab(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {tab === "rimfire" ? (
            <div className="house-tab-panel" role="tabpanel" id="rimfire" aria-labelledby="tab-rimfire">
              <h2>{ibiRimfire.title}</h2>
              <HousePhotoScroller photos={ibiRimfire.stills} label="Rimfire photos" />
              <div className="house-fitment">
                <article>
                  <h3>Pre-fit</h3>
                  <ul className="house-label-list">
                    {ibiRimfire.prefit.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                </article>
                <article>
                  <h3>Drop-in</h3>
                  <ul className="house-label-list">
                    {ibiRimfire.dropIn.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                </article>
              </div>
            </div>
          ) : null}

          {tab === "centrefire" ? (
            <div className="house-tab-panel" role="tabpanel" id="centrefire" aria-labelledby="tab-centrefire">
              <h2>{ibiCentrefire.title}</h2>
              <p className="house-label">Pre-fit Stainless Steel and Carbon Fiber</p>
              <ul className="house-label-list">
                {ibiCentrefire.partners.map((name) => (
                  <li key={name}>{name}</li>
                ))}
              </ul>
              <div className="house-contours">
                <h3>Contours</h3>
                <div className="house-contour-groups">
                  {[
                    { title: "Stainless Steel", rows: stainless },
                    { title: "Carbon Fiber", rows: carbon },
                  ].map((group) => (
                    <article key={group.title}>
                      <h4>{group.title}</h4>
                      <ul>
                        {group.rows.map((row) => (
                          <li key={row.name}>
                            <div>
                              <strong>{row.name}</strong>
                              <span>
                                {row.muzzle} muzzle · {row.length}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {tab === "actions" ? (
            <div className="house-tab-panel" role="tabpanel" id="actions" aria-labelledby="tab-actions">
              <div className="house-action">
                <h2>{ibiDeuce.title}</h2>
                <HousePhotoScroller photos={ibiDeuce.photos} label="Deuce 2.0 photos" />
              </div>
              <div className="house-action">
                <h2>{ibiHmb.title}</h2>
                <HousePhotoScroller photos={ibiHmb.photos} label="HMB Tactical photos" />
              </div>
              <div className="house-deals-actions">
                <Link className="button red" href="/specials">
                  Specials <ArrowUpRight size={18} />
                </Link>
                <Link className="button outline" href="/customise">
                  Build with IBI
                </Link>
              </div>
            </div>
          ) : null}
        </section>
        <HouseQuote
          brandSlug={brand.slug}
          source="ibi-house"
          specFamily="international-barrels"
          models={(salesFor(brand.slug)?.models ?? []).map((model) => model.name)}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
      </div>
      <BrandHouseClose href="/customise" />
    </main>
  );
}
