import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/site-chrome";

/**
 * Approved house hero shell (history: Kroseg 7730ee4 / IBI 63feb49):
 * brand-cinematic + shade + wrap.brand-cinematic-copy with title ON the hero.
 */
export function BrandHouseHero({
  src,
  alt,
  title,
  blurb,
  origin,
  ctaHref = "/customise",
  ctaLabel = "Build a rifle",
  label,
}: {
  src: string;
  alt: string;
  title: string;
  blurb?: string;
  origin?: string;
  ctaHref?: string;
  ctaLabel?: string;
  label?: string;
}) {
  return (
    <section className="brand-cinematic brand-house-hero-shell" aria-label={label || title}>
      <img className="brand-cinematic-image" src={src} alt={alt} fetchPriority="high" />
      <div className="brand-cinematic-shade" aria-hidden="true" />
      <div className="wrap brand-cinematic-copy">
        {origin ? (
          <p className="eyebrow">
            <span className="red-line" />
            {origin}
          </p>
        ) : (
          <p className="eyebrow">
            <span className="red-line" />
          </p>
        )}
        <h1>{title}</h1>
        {blurb ? <p>{blurb}</p> : null}
        <Link className="button red" href={ctaHref}>
          {ctaLabel} <ArrowUpRight size={18} />
        </Link>
      </div>
    </section>
  );
}

/** CN-red leading accent for house section titles — replaces literal `|` pipes. */
export function HouseAccentTitle({
  id,
  children,
  as: Tag = "h2",
}: {
  id?: string;
  children: ReactNode;
  as?: "h2" | "h3" | "h4";
}) {
  return (
    <Tag id={id} className="house-accent-title">
      <span className="red-line" aria-hidden="true" />
      <span className="house-accent-title-text">{children}</span>
    </Tag>
  );
}
