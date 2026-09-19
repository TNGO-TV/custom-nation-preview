import { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { BrandHouseClose } from "@/components/brand-editorial";
import { Link } from "@/components/site-chrome";
import {
  ibiCentrefire,
  ibiClose,
  ibiContours,
  ibiDeuce,
  ibiDifference,
  ibiFounded,
  ibiHmb,
  ibiMindset,
  ibiRimfire,
  ibiTabs,
  type HousePartner,
} from "@/lib/ibi-house";
import type { Brand } from "@/lib/catalogue";

function PartnerMarks({ partners }: { partners: HousePartner[] }) {
  return (
    <ul className="house-partners">
      {partners.map((partner) => (
        <li key={partner.name}>
          {partner.logo ? (
            <img src={partner.logo} alt={partner.name} />
          ) : (
            <span>{partner.name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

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
          src="/images/ibi/deuce-hero.jpg"
          alt="IBI Rimfire Deuce 2.0 in an MDT chassis"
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
              At IBI Precision Systems
            </p>
            <h2>Precision is a mindset.</h2>
            {ibiFounded.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <figure className="house-open-photo">
            <img src="/images/ibi/workshop-actions.jpg" alt="IBI Deuce and HMB actions on the bench" />
          </figure>
        </div>
      </section>

      <div className="wrap brand-house-body">
        <section className="house-difference">
          <p className="eyebrow">
            <span className="red-line" />
            The IBI difference
          </p>
          <div className="house-split-cards">
            {([ibiDifference.stainless, ibiDifference.carbon] as const).map((block) => (
              <article key={block.title}>
                <div className="house-still">
                  <img src={block.image} alt={block.title} />
                </div>
                <h3>{block.title}</h3>
                <p>{block.copy}</p>
              </article>
            ))}
          </div>
          <p className="house-punch">{ibiClose}</p>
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
              <div className="house-split">
                <div>
                  <h2>{ibiRimfire.title}</h2>
                  {ibiRimfire.copy.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                  <p className="house-punch">{ibiRimfire.close}</p>
                </div>
                <div>
                  <div className="house-still-grid">
                    {ibiRimfire.stills.map((photo) => (
                      <figure key={photo.src}>
                        <img src={photo.src} alt={photo.caption} />
                      </figure>
                    ))}
                  </div>
                  <PartnerMarks partners={ibiRimfire.logos} />
                </div>
              </div>
              <div className="house-fitment">
                <article>
                  <h3>Pre-fit barrels</h3>
                  <p>IBI Precision Barrels are the preferred choice for the following bolt actions:</p>
                  <PartnerMarks partners={ibiRimfire.prefit} />
                </article>
                <article>
                  <h3>Drop-in barrels</h3>
                  <p>IBI Precision Barrels manufactures drop-in barrels for the following brands:</p>
                  <PartnerMarks partners={ibiRimfire.dropIn} />
                </article>
              </div>
            </div>
          ) : null}

          {tab === "centrefire" ? (
            <div className="house-tab-panel" role="tabpanel" id="centrefire" aria-labelledby="tab-centrefire">
              <h2>{ibiCentrefire.title}</h2>
              {ibiCentrefire.copy.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              <p className="house-punch">{ibiCentrefire.close}</p>
              <h3>Pre-fit stainless steel and carbon fibre barrels</h3>
              <PartnerMarks partners={ibiCentrefire.logos} />
              <div className="house-contours">
                <h3>Contours</h3>
                <p>Muzzle diameter and the length IBI quotes for that contour.</p>
                <div className="house-contour-groups">
                  {[
                    { title: "Stainless", rows: stainless },
                    { title: "Carbon", rows: carbon },
                  ].map((group) => (
                    <article key={group.title}>
                      <h4>{group.title}</h4>
                      <ul>
                        {group.rows.map((row) => {
                          const width = row.muzzle ? Math.max(18, (Number.parseFloat(row.muzzle) / 1.25) * 100) : 40;
                          return (
                            <li key={row.name}>
                              <div>
                                <strong>{row.name}</strong>
                                <span>
                                  {row.muzzle} muzzle · {row.length}
                                </span>
                              </div>
                              <span className="house-contour-bar" style={{ width: `${width}%` }} aria-hidden="true" />
                            </li>
                          );
                        })}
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
                <div>
                  <h2>{ibiDeuce.title}</h2>
                  {ibiDeuce.copy.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                <div className="house-still-grid">
                  {ibiDeuce.photos.map((photo) => (
                    <figure key={photo.src}>
                      <img src={photo.src} alt={photo.caption} />
                      <figcaption>{photo.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
              <div className="house-action">
                <div>
                  <h2>{ibiHmb.title}</h2>
                  {ibiHmb.copy.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
                <div className="house-still-grid">
                  {ibiHmb.photos.map((photo) => (
                    <figure key={photo.src}>
                      <img src={photo.src} alt={photo.caption} />
                      <figcaption>{photo.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
              <div className="house-deals">
                <h2>Great deals available</h2>
                <p>
                  Barreled-action packages and house specials publish on Specials when the desk lists them. Build an
                  IBI rifle, or speak to the house for the packages on the floor.
                </p>
                <div className="house-deals-actions">
                  <Link className="button red" href="/specials">
                    See specials <ArrowUpRight size={18} />
                  </Link>
                  <Link className="button outline" href="/customise">
                    Build with IBI
                  </Link>
                </div>
              </div>
            </div>
          ) : null}
        </section>
      </div>
      <BrandHouseClose href="/customise" />
    </main>
  );
}
