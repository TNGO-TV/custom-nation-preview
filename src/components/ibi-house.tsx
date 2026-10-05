import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { HouseQuote } from "@/components/house-quote";
import { HousePhotoScroller } from "@/components/house-photo-scroller";
import { ProductCard } from "@/components/product-card";
import { Link } from "@/components/site-chrome";
import {
  ibiActionCards,
  ibiBarrelCards,
  ibiBarrelsCopy,
  ibiBarrelsHeading,
  ibiCentrefireContours,
  ibiCentrefireDropIn,
  ibiCentrefirePrefitPlaceholder,
  ibiTechnicalSpecsHeading,
  ibiCtaButtons,
  ibiDeuce,
  ibiDeuceBanner,
  ibiHeadline,
  ibiHero,
  ibiHmbHunter,
  ibiHmbTactical,
  ibiIntro,
  ibiLogo,
  ibiMindset,
  ibiQuoteModels,
  ibiRimfireDropInCopy,
  ibiRimfireDropInLogos,
  ibiRimfirePrefit,
  ibiSpecTabs,
  ibiStory,
  type HousePartner,
  type IbiProductCard,
} from "@/lib/ibi-house";
import type { Brand, CollectionItem } from "@/lib/catalogue";

type SpecTab = (typeof ibiSpecTabs)[number]["id"];

function PartnerLogos({ partners, label }: { partners: readonly HousePartner[]; label: string }) {
  return (
    <ul className="house-partners" aria-label={label}>
      {partners.map((partner) => (
        <li key={partner.name}>
          {partner.logo ? (
            <img src={partner.logo} alt={partner.name} loading="lazy" decoding="async" />
          ) : (
            <span>{partner.name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

function toCardItem(card: IbiProductCard): CollectionItem {
  return {
    slug: `ibi-${card.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    name: card.name,
    brand: "IBI",
    brandSlug: "international-barrels",
    category: card.category,
    image: card.image,
    width: 800,
    height: 500,
    description: card.name,
    imageAlt: card.imageAlt,
    imageKind: "editorial",
  };
}

function ActionRow({
  title,
  paragraphs,
  photos,
  sliderLabel,
}: {
  title: string;
  paragraphs: readonly string[];
  photos: readonly { src: string; caption: string }[];
  sliderLabel: string;
}) {
  return (
    <article className="ibi-action-row">
      <div className="ibi-action-copy">
        <h3>{title}</h3>
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <div className="ibi-action-media">
        {photos.length ? (
          <HousePhotoScroller photos={photos} label={sliderLabel} />
        ) : (
          <div className="ibi-placeholder-frame" role="img" aria-label={`${title} photos pending`}>
            Photo slider placeholder — {title}
          </div>
        )}
      </div>
    </article>
  );
}

export function IbiHouse({ brand }: { brand: Brand }) {
  const [specTab, setSpecTab] = useState<SpecTab>("core-specs");
  const activeTab = ibiSpecTabs.find((tab) => tab.id === specTab) ?? ibiSpecTabs[0];
  const actionItems = ibiActionCards.map(toCardItem);
  const barrelItems = ibiBarrelCards.map(toCardItem);

  return (
    <main id="main" className="brand-house house-ibi fit-cover">
      {/* 1. Hero — image + line only (no shade / origin / title / CTA) */}
      <section className="brand-cinematic ibi-hero" aria-label="IBI hero">
        <img
          className="brand-cinematic-image"
          src={ibiHero}
          alt={brand.heroAlt || brand.name}
          fetchPriority="high"
        />
        <div className="wrap brand-cinematic-copy ibi-hero-line">
          <p>{ibiMindset}</p>
        </div>
      </section>

      <div className="wrap brand-house-body ibi-body">
        {/* 2. 40px gap → logo */}
        <div className="ibi-logo-slot">
          <img src={ibiLogo} alt="IBI Precision Systems" width={brand.logoWidth || 160} height={brand.logoHeight || 160} />
        </div>

        {/* 3. Intro */}
        <section className="ibi-intro" aria-label="About IBI">
          <p>{ibiIntro}</p>
        </section>

        {/* 4–5. Headline + story */}
        <section className="ibi-story" aria-label="IBI story">
          <h2>{ibiHeadline}</h2>
          {ibiStory.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        {/* 6. Deuce 2.0 banner (new pack only) */}
        <figure className="ibi-banner">
          <img src={ibiDeuceBanner.src} alt={ibiDeuceBanner.alt} loading="lazy" decoding="async" />
        </figure>

        {/* 7. | BARRELS */}
        <section className="ibi-barrels" aria-labelledby="ibi-barrels-heading">
          <h2 id="ibi-barrels-heading">{ibiBarrelsHeading}</h2>
          {ibiBarrelsCopy.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </section>

        {/* 8. Centrefire */}
        <section className="ibi-fitment" aria-label="Centrefire barrels">
          <h3>Centrefire</h3>
          <article>
            <h4>Drop In Barrels available for the following</h4>
            <PartnerLogos partners={ibiCentrefireDropIn} label="Centrefire drop-in fitments" />
          </article>
          <article>
            <h4>Prefit Barrels</h4>
            <div className="ibi-placeholder-logos" role="group" aria-label="Custom-action logos pending">
              <p className="ibi-placeholder-note">{ibiCentrefirePrefitPlaceholder}</p>
            </div>
          </article>
          <div className="ibi-tech-specs">
            <h2 id="ibi-tech-specs-heading">{ibiTechnicalSpecsHeading}</h2>
            <ul className="ibi-contour-row" aria-label="Centrefire technical contour charts">
              {ibiCentrefireContours.map((chart) => (
                <li key={chart.src}>
                  <a href={chart.src} target="_blank" rel="noopener noreferrer">
                    <img src={chart.src} alt={chart.alt} loading="lazy" decoding="async" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 9. Rimfire */}
        <section className="ibi-fitment" aria-label="Rimfire barrels">
          <h3>Rimfire</h3>
          <article>
            <h4>Drop In Barrels</h4>
            {ibiRimfireDropInCopy.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <PartnerLogos partners={ibiRimfireDropInLogos} label="Rimfire drop-in fitments" />
          </article>
          <article>
            <h4>Prefit Barrels</h4>
            <ul className="house-label-list">
              {ibiRimfirePrefit.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </article>
        </section>

        {/* 10. Actions — two split rows, justified copy */}
        <section className="ibi-actions" aria-label="IBI actions">
          <ActionRow
            title={ibiHmbTactical.title}
            paragraphs={ibiHmbTactical.paragraphs}
            photos={ibiHmbTactical.photos}
            sliderLabel="IBI HMB Tactical photos"
          />
          <ActionRow
            title={ibiHmbHunter.title}
            paragraphs={ibiHmbHunter.paragraphs}
            photos={ibiHmbHunter.photos}
            sliderLabel="IBI HMB Hunter photos"
          />
        </section>

        {/* 11. Four tabs */}
        <section className="house-tabs ibi-spec-tabs" aria-label="HMB specifications">
          <div className="house-tablist" role="tablist">
            {ibiSpecTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`ibi-tab-${tab.id}`}
                aria-selected={specTab === tab.id}
                aria-controls={`ibi-panel-${tab.id}`}
                className={specTab === tab.id ? "selected" : undefined}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setSpecTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div
            className="house-tab-panel"
            role="tabpanel"
            id={`ibi-panel-${activeTab.id}`}
            aria-labelledby={`ibi-tab-${activeTab.id}`}
          >
            <ul className="ibi-spec-list">
              {activeTab.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* 12. Deuce 2.0 split */}
        <section className="ibi-deuce-split" aria-label="Deuce 2.0">
          <div className="ibi-deuce-left">
            <h2>{ibiDeuce.title}</h2>
            <p>{ibiDeuce.intro}</p>
            <HousePhotoScroller photos={ibiDeuce.photos} label="Deuce 2.0 photos" />
          </div>
          <div className="ibi-deuce-features">
            <p className="eyebrow">
              <span className="red-line" />
              FEATURES
            </p>
            <ul>
              {ibiDeuce.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* 13. Action product cards — quote → invoice, no price */}
        <section className="ibi-product-cards" aria-label="IBI actions to quote">
          <div className="collection-grid ibi-cards-3">
            {actionItems.map((item, index) => (
              <ProductCard key={item.slug} item={item} index={index} quote />
            ))}
          </div>
        </section>

        {/* 14. Barrel product cards */}
        <section className="ibi-product-cards" aria-label="IBI barrels to quote">
          <h2>Barrels</h2>
          <div className="collection-grid ibi-cards-4">
            {barrelItems.map((item, index) => (
              <ProductCard key={item.slug} item={item} index={index} quote />
            ))}
          </div>
        </section>

        {/* 15. Three CTAs */}
        <section className="house-deals-actions ibi-cta-row" aria-label="IBI next steps">
          {ibiCtaButtons.map((cta) => (
            <Link key={cta.href} className="button red" href={cta.href}>
              {cta.label} <ArrowUpRight size={18} />
            </Link>
          ))}
        </section>

        {/* 16. Quote form + rifle builder */}
        <HouseQuote
          brandSlug={brand.slug}
          source="ibi-house"
          specFamily="international-barrels"
          models={[...ibiQuoteModels]}
          builderHref="/customise"
          builderLabel="Build your rifle"
        />
      </div>
    </main>
  );
}
