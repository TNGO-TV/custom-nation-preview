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
  /** Exact robots content, e.g. "noindex, nofollow" for pages that are hidden while they are built. */
  robots?: string;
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

export const EXCLUSIVE_BRAND_ENTITIES = [
  { slug: "mdt", name: "MDT", alternateName: "Modular Driven Technologies" },
  { slug: "hardy", name: "Hardy Rifle Engineering", alternateName: "Hardy" },
  { slug: "grayboe", name: "Grayboe", alternateName: "Grayboe Rifle Stocks" },
  { slug: "kroseg", name: "Kroseg Precision", alternateName: "Kroseg" },
  { slug: "american-rifle-company", name: "American Rifle Company", alternateName: "ARC" },
  { slug: "international-barrels", name: "International Barrels", alternateName: "IBI" },
  { slug: "voere", name: "VOERE", alternateName: "VOERE Precision Technology" },
  { slug: "hst-mechanik", name: "HST Mechanik", alternateName: "HST" },
  { slug: "falcon-optics", name: "Falcon Optical Systems", alternateName: "Falcon Optics" },
] as const;

/** Pretoria locality only. No street address is published until the owner confirms one. */
export function organizationJsonLd() {
  const logo = absoluteUrl("/images/custom-nation-logo.png");
  const brands = EXCLUSIVE_BRAND_ENTITIES.map((b) => ({
    "@type": "Brand",
    name: b.name,
    alternateName: b.alternateName,
    url: absoluteUrl(`/brands/${b.slug}`),
  }));
  const org = {
    "@type": "Organization",
    "@id": `${SITE}/#organization`,
    name: "Custom Nation",
    url: SITE,
    logo: { "@type": "ImageObject", url: logo },
    email: "sales@customnation.co.za",
    telephone: "+27 68 637 3249",
    brand: brands,
    knowsAbout: [
      "Custom precision rifles in South Africa",
      "MDT chassis systems",
      "Hardy Rifle Engineering rifles",
      "Grayboe rifle stocks",
      "Kroseg Precision carbon fibre stocks",
      "American Rifle Company actions and Xylo chassis",
      "International Barrels (IBI) carbon and stainless barrels",
      "VOERE hunting and precision rifles",
      "HST Mechanik precision actions",
      "Falcon Optical Systems riflescopes",
      "South Africa to USA firearm and component imports",
    ],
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

/** Structured ItemList for /brands so search engines index all 9 exclusive brands cleanly. */
export function brandCollectionJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Exclusive Precision Rifle Brands in South Africa | Custom Nation",
    url: absoluteUrl("/brands"),
    inLanguage: "en-ZA",
    isPartOf: { "@id": `${SITE}/#website` },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: EXCLUSIVE_BRAND_ENTITIES.map((b, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Brand",
          name: b.name,
          alternateName: b.alternateName,
          url: absoluteUrl(`/brands/${b.slug}`),
        },
      })),
    },
  };
}

/** CollectionPage + Brand JSON-LD for individual brand house pages (no Product or Offer prices). */
export function brandPageJsonLd(brand: { slug: string; name: string }, seo: { title: string; description: string; image?: string }) {
  const entity = EXCLUSIVE_BRAND_ENTITIES.find((b) => b.slug === brand.slug);
  const url = absoluteUrl(`/brands/${brand.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: seo.title,
    description: seo.description,
    url,
    inLanguage: "en-ZA",
    isPartOf: { "@id": `${SITE}/#website` },
    about: {
      "@type": "Brand",
      name: entity?.name || brand.name,
      ...(entity?.alternateName ? { alternateName: entity.alternateName } : {}),
      description: seo.description,
      url,
      ...(seo.image ? { image: absoluteUrl(seo.image) } : {}),
    },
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
      { name: "robots", content: options?.robots ?? (index ? "index,follow" : "noindex,nofollow") },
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
