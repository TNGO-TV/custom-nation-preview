import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight, Play } from "lucide-react";
import { HotspotBannerView } from "@/components/hotspot-banner";
import { NewsletterSignup } from "@/components/newsletter-signup";
import { Link } from "@/components/site-chrome";
import { NEWSLETTER_SIGNUP_AVAILABLE } from "@/lib/coming-soon-gate";
import { asPublishedHotspotBanners, hotspotBannersFor } from "@/lib/hotspot-banner";
import srcsetManifest from "@/lib/image-srcset.json";
import { usePublishedContent } from "@/lib/use-published-content";
import { EyebrowPipe } from "@/components/eyebrow-pipe";

type SrcVariant = { src: string; width: number; height: number; webp: string; avif?: string };
const SRCSET = srcsetManifest as Record<string, SrcVariant>;

/**
 * Shared brand-page blocks, built to Jonathan's ARC (10:2) and MDT (106:26) Figma masters.
 * Every brand page is assembled from these so they stay consistent.
 */

export type HouseImg = {
  /** null = slot built, image still to be supplied */
  src: string | null;
  alt: string;
  /** short silent loop that plays in place of the still (src stays as its poster) */
  video?: string;
  fit?: "cover" | "contain";
};

export const BRAND_NAV = [
  { slug: "hardy", label: "Hardy" },
  { slug: "grayboe", label: "Grayboe" },
  { slug: "kroseg", label: "Kroseg" },
  { slug: "mdt", label: "MDT" },
  { slug: "american-rifle-company", label: "ARC" },
  { slug: "international-barrels", label: "IBI" },
  { slug: "voere", label: "VOERE" },
  { slug: "hst-mechanik", label: "HST" },
  { slug: "falcon-optics", label: "Falcon" },
] as const;

/* ---------- media ---------- */

function LoopVideo({ src, poster, label }: { src: string; poster: string | null; label: string }) {
  return (
    <video
      ref={(el) => {
        if (!el) return;
        el.muted = true;
        el.defaultMuted = true;
        void el.play().catch(() => undefined);
      }}
      src={encodeURI(src)}
      poster={poster ? encodeURI(poster) : undefined}
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-label={label}
    />
  );
}

const IMAGE_SIZES = "(max-width: 800px) 100vw, 960px";

/** Responsive picture: AVIF and WebP candidates when the build has them, lazy unless it is the first paint. */
export function ResponsiveImg({
  src,
  alt,
  eager,
  width,
  height,
  className,
  sizes,
  decorative,
}: {
  src: string;
  alt: string;
  eager?: boolean;
  width?: number;
  height?: number;
  className?: string;
  sizes?: string;
  decorative?: boolean;
}) {
  const variant = SRCSET[src];
  const file = variant?.src || src;
  const sizeAttr = sizes ?? IMAGE_SIZES;
  return (
    <picture className={className} aria-hidden={decorative ? true : undefined}>
      {variant?.avif ? <source type="image/avif" srcSet={variant.avif} sizes={sizeAttr} /> : null}
      {variant?.webp ? <source type="image/webp" srcSet={variant.webp} sizes={sizeAttr} /> : null}
      <img
        src={encodeURI(file)}
        alt={decorative ? "" : alt}
        width={width ?? variant?.width}
        height={height ?? variant?.height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        fetchPriority={eager ? "high" : undefined}
      />
    </picture>
  );
}

/** A picture slot of fixed shape. Empty slots hold their space until the file arrives. */
export function HouseWell({ img, className, eager }: { img: HouseImg; className?: string; eager?: boolean }) {
  const fit = img.fit === "cover" ? "is-cover" : img.fit === "contain" ? "is-contain" : "";
  const cls = ["hb-well", fit, className ?? ""].filter(Boolean).join(" ");
  if (img.video) {
    return (
      <span className={cls}>
        <LoopVideo src={img.video} poster={img.src} label={img.alt} />
      </span>
    );
  }
  // No photo yet: keep the slot and name it. Do not invent a picture.
  if (!img.src) {
    return (
      <span className={`${cls} is-empty`} role="img" aria-label={img.alt}>
        <span className="hb-well-name">{img.alt}</span>
      </span>
    );
  }
  return (
    <span className={cls}>
      <ResponsiveImg src={img.src} alt={img.alt} eager={eager} />
    </span>
  );
}
