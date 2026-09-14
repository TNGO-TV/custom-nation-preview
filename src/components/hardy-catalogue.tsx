import { Link } from "@/components/site-chrome";
import {
  hardyBarrels,
  hardyBarrelsIntro,
  hardyCovers,
  hardyFittings,
  hardyPaint,
  hardyStocks,
  hardyStocksIntro,
  hardySuppressors,
  hardySuppressorsIntro,
  hardyVector,
  type HardyProduct,
} from "@/lib/hardy-catalogue";

function ProductBlock({ item, tall = false }: { item: HardyProduct; tall?: boolean }) {
  return (
    <article className={`catalogue-card${item.dark ? " catalogue-card-dark" : ""}${tall ? " catalogue-card-tall" : ""}`}>
      <div className="catalogue-card-media">
        <img src={item.image} alt={item.imageAlt} width={item.width} height={item.height} loading="lazy" />
      </div>
      <div className="catalogue-card-copy">
        <h3>{item.name}</h3>
        <p>{item.summary}</p>
        {item.specs.length ? (
          <ul>
            {item.specs.map((spec) => (
              <li key={spec}>{spec}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}

export function HardyCatalogue() {
  const centrefire = hardySuppressors.filter((item) =>
    ["stealth", "covert", "compact", "magnum"].includes(item.id),
  );
  const extra = hardySuppressors.filter((item) => !["stealth", "covert", "compact", "magnum"].includes(item.id));

  return (
    <div className="hardy-catalogue">
      <section id="hardy-barrels" className="brand-range-section">
        <div className="directory-heading">
          <div>
            <div className="eyebrow">HARDY RIFLE 2026 CATALOGUE</div>
            <h2>MATCH GRADE BARRELS.</h2>
          </div>
        </div>
        <p className="catalogue-intro">{hardyBarrelsIntro}</p>
        <p className="catalogue-intro">You make the shot. It is Hardy’s job to make it count.</p>
        <div className="catalogue-grid catalogue-grid-barrels">
          {hardyBarrels.map((item) => (
            <ProductBlock item={item} key={item.id} />
          ))}
        </div>
      </section>

      <section id="hardy-suppressors" className="brand-range-section">
        <div className="directory-heading">
          <div>
            <div className="eyebrow">HARDY RIFLE SUPPRESSORS</div>
            <h2>THE SUPPRESSOR RANGE.</h2>
          </div>
        </div>
        <p className="catalogue-intro">{hardySuppressorsIntro}</p>
        <figure className="catalogue-feature">
          <img
            src="/images/hardy-catalogue/suppressors-lineup.jpg"
            alt="Hardy suppressor family: Rimfire over barrel, Compact, Stealth, Ultra Mag, Magnum, Covert, Rimfire muzzle forward"
            width={1800}
            height={1033}
          />
          <figcaption>Significant testing. Superior results.</figcaption>
        </figure>
        <div className="catalogue-grid">
          {centrefire.map((item) => (
            <article className="catalogue-spec" key={item.id}>
              <h3>{item.name}</h3>
              <p>{item.summary}</p>
              <ul>
                {item.specs.map((spec) => (
                  <li key={spec}>{spec}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
        <figure className="catalogue-feature catalogue-feature-cluster">
          <img
            src="/images/hardy-catalogue/suppressors-cluster.jpg"
            alt="Hardy Magnum, Stealth, Covert and Compact suppressors"
            width={660}
            height={1300}
          />
        </figure>
        <div className="catalogue-grid">
          {extra.map((item) => (
            <ProductBlock item={item} key={item.id} tall />
          ))}
          <ProductBlock item={hardyVector} />
          <ProductBlock item={hardyCovers} />
        </div>
        <div className="catalogue-field-photos">
          <img src="/images/hardy-catalogue/suppressor-field-1.jpg" alt="Hardy suppressor on a hunting rifle in the field" width={740} height={340} loading="lazy" />
          <img src="/images/hardy-catalogue/suppressor-field-2.jpg" alt="Hardy suppressor on a precision rifle" width={740} height={340} loading="lazy" />
          <img src="/images/hardy-catalogue/suppressor-field-3.jpg" alt="Hardy suppressor with cover fitted" width={760} height={340} loading="lazy" />
        </div>
      </section>

      <section id="hardy-stocks" className="brand-range-section">
        <div className="directory-heading">
          <div>
            <div className="eyebrow">KROSEG PRECISION</div>
            <h2>CARBON STOCKS.</h2>
          </div>
        </div>
        <p className="catalogue-intro">{hardyStocksIntro}</p>
        <div className="catalogue-grid catalogue-grid-stocks">
          {hardyStocks.map((item) => (
            <ProductBlock item={item} key={item.id} />
          ))}
        </div>
        <div className="catalogue-paint">
          <div>
            <div className="eyebrow">PAINT PACKAGES</div>
            <h3>Carbon, Hybrid, Forest, Tundra, Dusky, Desert.</h3>
            <p>Five classic Kroseg colours plus custom. All stocks include sling studs or flush cups.</p>
            <ul className="catalogue-fittings">
              {hardyFittings.map((fit) => (
                <li key={fit}>{fit}</li>
              ))}
            </ul>
          </div>
          <img src={hardyPaint.image} alt="Kroseg paint packages on carbon stocks" width={1800} height={535} loading="lazy" />
        </div>
      </section>

      <p className="catalogue-desk">
        Calibre, twist, contour and inlet are confirmed with the desk.{" "}
        <Link className="text-link" href="/contact">
          Speak to Custom Nation
        </Link>
      </p>
    </div>
  );
}
