import srcsetManifest from "./image-srcset.json";
import { COMING_SOON_ONLY } from "./coming-soon-gate";

type SrcVariant = { src: string; webp?: string; avif?: string };
const SRCSET = srcsetManifest as Record<string, SrcVariant>;

const SITE = "https://customnation.co.za";
export const DEFAULT_SHARE_IMAGE = `${SITE}/images/heroes/share-default.jpg`;
const SHARE_WIDTH = 1200;
const SHARE_HEIGHT = 630;

export type Crumb = { name: string; path: string };

export type PageHeadOptions = {
  image?: string;
  imageAlt?: string;
  /** Ignored while COMING_SOON_ONLY is true — the wall stays noindex. */
  index?: boolean;
  type?: string;
  crumbs?: Crumb[];
  jsonLd?: unknown[];
  /** LCP photo. Emits a preload with the responsive srcset when one exists. */
  lcp?: string;
};

export function absoluteUrl(pathOrUrl: string) {
  if (!pathOrUrl) return SITE;
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) return pathOrUrl;
  return `${SITE}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

export function jsonLdScript(data: unknown) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data).replace(/</g, "\\u003c"),
  };
}

/** Pretoria locality only. No street address is published until the owner confirms one. */
export function organizationJsonLd() {
  const logo = absoluteUrl("/images/custom-nation-logo.png");
  const org = {
    "@type": "Organization",
    "@id": `${SITE}/#organization`,
    name: "Custom Nation",
    url: SITE,
    logo: { "@type": "ImageObject", url: logo },
    email: "sales@customnation.co.za",
    telephone: "+27 68 637 3249",
    contactPoint: {
      "@type": "ContactPoint",
      telephone: "+27 68 637 3249",
      email: "sales@customnation.co.za",
      contactType: "sales",
      areaServed: "ZA",
      availableLanguage: ["en"],
    },
    // Social URLs match the footer links in site-chrome.tsx — do not invent others.
    sameAs: [
      "https://www.instagram.com/customnationsa",
      "https://www.facebook.com/thecustomnation",
      "https://www.youtube.com/@customnationsa",
    ],
  };
  return {
    "@context": "https://schema.org",
    "@graph": [
      org,
      {
        "@type": "LocalBusiness",
        "@id": `${SITE}/#local`,
        name: "Custom Nation",
        url: SITE,
        image: logo,
        email: "sales@customnation.co.za",
        telephone: "+27 68 637 3249",
        parentOrganization: { "@id": `${SITE}/#organization` },
        address: {
          "@type": "PostalAddress",
          addressLocality: "Pretoria",
          addressCountry: "ZA",
        },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE}/#website`,
        name: "Custom Nation",
        url: SITE,
        inLanguage: "en-ZA",
        publisher: { "@id": `${SITE}/#organization` },
      },
    ],
  };
}

export function breadcrumbJsonLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

/** Product markup without an Offer. Prices stay off the public graph until a real ZAR price is approved. */
export function productJsonLd(input: { name: string; description: string; image?: string; brand?: string; path: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: input.name,
    description: input.description,
    url: absoluteUrl(input.path),
    ...(input.image ? { image: [absoluteUrl(input.image)] } : {}),
    brand: { "@type": "Brand", name: input.brand || "Custom Nation" },
  };
}

function encodeSrcSet(value: string) {
  return value
    .split(", ")
    .map((part) => {
      const splitAt = part.lastIndexOf(" ");
      if (splitAt === -1) return encodeURI(part);
      return `${encodeURI(part.slice(0, splitAt))} ${part.slice(splitAt + 1)}`;
    })
    .join(", ");
}

/** Preload the hero the browser will paint, including the AVIF/WebP srcset. */
export function imagePreloadLink(src: string) {
  const variant = SRCSET[src];
  const imageSrcSet = [variant?.avif, variant?.webp].filter((value): value is string => Boolean(value)).map(encodeSrcSet).join(", ");
  return {
    rel: "preload" as const,
    as: "image" as const,
    href: encodeURI(variant?.src || src),
    ...(imageSrcSet ? { imageSrcSet, imageSizes: "100vw" } : {}),
    fetchPriority: "high" as const,
  };
}

export function pageHead(title: string, description: string, path: string, options?: PageHeadOptions) {
  const url = absoluteUrl(path);
  const image = absoluteUrl(options?.image || DEFAULT_SHARE_IMAGE);
  const imageAlt = options?.imageAlt || title;
  const index = !COMING_SOON_ONLY && options?.index !== false;
  const crumbs = options?.crumbs;
  const scripts = [
    ...(crumbs && crumbs.length ? [jsonLdScript(breadcrumbJsonLd(crumbs))] : []),
    ...(options?.jsonLd ?? []).map((entry) => jsonLdScript(entry)),
  ];
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: index ? "index,follow" : "noindex,nofollow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: options?.type || "website" },
      { property: "og:url", content: url },
      { property: "og:image", content: image },
      { property: "og:image:width", content: String(SHARE_WIDTH) },
      { property: "og:image:height", content: String(SHARE_HEIGHT) },
      { property: "og:image:alt", content: imageAlt },
      { property: "og:locale", content: "en_ZA" },
      { property: "og:site_name", content: "Custom Nation" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [{ rel: "canonical", href: url }, ...(options?.lcp ? [imagePreloadLink(options.lcp)] : [])],
    scripts,
  };
}
