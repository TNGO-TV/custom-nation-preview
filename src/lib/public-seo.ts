import { COMING_SOON_ONLY } from "./coming-soon-gate";

export const SITE_ORIGIN = "https://customnation.co.za";
export const DEFAULT_SHARE_IMAGE = "/images/heroes/share-default.jpg";

/** These stay out of the index after the Coming Soon wall comes down. */
export const HIDDEN_PATHS = [
  "/suppressors",
  "/optics",
  "/get-triggered",
  "/sale",
  "/calculator",
  "/experience",
  "/collection",
] as const;

export type PageSeo = {
  title: string;
  description: string;
  /** Path under the site root, or absolute URL. Share default when omitted. */
  image?: string;
  imageAlt?: string;
  lcp?: string;
};

/**
 * Unique title (≤60) and description (≤155) per public route.
 * OG/Twitter image = each page's own hero; share-default only when the page has none.
 * Homepage SEO is defined here only — routes must not invent alternate home meta.
 */
export const HOME_SEO: PageSeo = {
  title: "Custom Nation | Precision Rifles, Components & SA\u2013USA",
  description:
    "Rooted in South Africa. Connected to the world. Precision rifles & parts from MDT, Hardy, Grayboe, Kroseg, ARC, IBI, VOERE, HST & Falcon Optics.",
  image: "/images/heroes/home-hero-mountain.jpg",
  imageAlt: "Precision rifle on a bipod overlooking a mountain valley",
  lcp: "/images/heroes/home-hero-mountain.jpg",
};

/** Static public routes (no dynamic slug). Brand houses live in brandSeo below. */
export const PUBLIC_PAGE_SEO: Record<string, PageSeo> = {
  "/": HOME_SEO,
  "/about": {
    title: "About us | Custom Nation",
    description:
      "Custom Nation is the official production channel for Swartland Armory in South Africa, representing MDT, Hardy, Grayboe, ARC, IBI, VOERE, HST & Falcon.",
    image: "/images/heroes/about-hero-ridge.jpg",
    imageAlt: "Carbon rifle on a bipod on a misty mountain ridge",
    lcp: "/images/heroes/about-hero-ridge.jpg",
  },
  "/contact": {
    title: "Contact Custom Nation South Africa | Quotes & Imports",
    description:
      "Contact Custom Nation in South Africa for MDT, Hardy, Grayboe, Kroseg, ARC, IBI, VOERE, HST or Falcon quotes. sales@customnation.co.za · 068 637 3249.",
    image: "/images/heroes/contact-hero-camp.jpg",
    imageAlt: "Two shooters at camp with a rifle and a cooler, mountains behind",
    lcp: "/images/heroes/contact-hero-camp.jpg",
  },
  "/usa": {
    title: "SA–USA | Custom Nation",
    description:
      "Anything from the US, sourced and quoted for you. Import MDT, Grayboe, ARC, Proof & Timney rifles, parts and optics to South Africa via our US FFLs.",
    image: "/images/usa/usa-hero-pof.jpg",
    imageAlt: "POF USA rifle with a scope, resting against a muddy steel track",
    lcp: "/images/usa/usa-hero-pof.jpg",
  },
  "/customise": {
    title: "Custom Rifle Builder South Africa | Custom Nation",
    description:
      "Build your custom precision rifle in South Africa. Pair MDT, Grayboe or Kroseg stocks with ARC, HST or IBI actions, barrels and triggers for a quote.",
    // No page hero — share default only.
  },
  "/brands": {
    title: "Precision Rifle Brands in South Africa | Custom Nation",
    description:
      "Exclusive precision rifle brands in South Africa: MDT, Hardy, Grayboe, Kroseg, American Rifle Company, IBI, VOERE, HST Mechanik & Falcon Optical Systems.",
    image: "/images/brand-photography/grayboe/halo-hero.jpg",
    imageAlt: "Grayboe Halo in country",
    lcp: "/images/brand-photography/grayboe/halo-hero.jpg",
  },
  "/news": {
    title: "Precision Rifle News South Africa | Custom Nation",
    description:
      "South African precision rifle news, PRS match reports, new MDT, Hardy, Grayboe, ARC, IBI, VOERE, HST and Falcon arrivals, and SA–USA import updates.",
  },
  "/specials": {
    title: "Custom Rifle Specials in South Africa | Custom Nation",
    description:
      "Full custom precision rifle builds on special in South Africa: MDT ACC Elite, Premier Gen 2, HNT26, ARC Xylo, Grayboe, IBI & Hardy. Request a quote.",
    image: "/images/heroes/specials-hero-rock.jpg",
    imageAlt: "Hardy Project X rifle on a bipod against a rock outcrop",
    lcp: "/images/heroes/specials-hero-rock.jpg",
  },
  "/go-custom/actions": {
    title: "Custom Rifle Actions in South Africa | Custom Nation",
    description:
      "Precision rifle actions quoted in South Africa: American Rifle Company Coup de Grâce, HST Mechanik A30, IBI HMB, Lone Peak & Terminus. Request a build.",
    image: "/images/brand-photography/grayboe/flagstaff-field-a.jpg",
    imageAlt: "Shooter prone on a rock behind a suppressed precision rifle",
    lcp: "/images/brand-photography/grayboe/flagstaff-field-a.jpg",
  },
  "/go-custom/barrels": {
    title: "Custom Rifle Barrels in South Africa | Custom Nation",
    description:
      "Match-grade rifle barrels in South Africa: International Barrels (IBI) carbon & stainless, Lothar Walther and Proof Research. Chambered to your build.",
    image: "/images/brand-photography/grayboe/halo-field-d.jpg",
    imageAlt: "Shooter kneeling behind a tripod-mounted rifle in the snow",
    lcp: "/images/brand-photography/grayboe/halo-field-d.jpg",
  },
  "/go-custom/barreled-actions": {
    title: "Custom Barreled Actions South Africa | Custom Nation",
    description:
      "Chambered barreled actions in South Africa: ARC, HST Mechanik, IBI, Lone Peak & Terminus actions fitted with IBI, Lothar Walther or Proof barrels.",
    image: "/images/brand-photography/grayboe/flagstaff-field-c.jpg",
    imageAlt: "Shooter prone behind a precision rifle on a pack",
    lcp: "/images/brand-photography/grayboe/flagstaff-field-c.jpg",
  },
  "/privacy": {
    title: "Privacy Notice | Custom Nation",
    description: "Privacy Notice for Custom Nation, operated by The Tactical Nation, Inc.",
  },
  "/terms": {
    title: "Terms and Conditions | Custom Nation",
    description: "Terms and Conditions for Custom Nation purchases, operated by The Tactical Nation, Inc.",
  },
  "/terms-of-use": {
    title: "Terms of Use | Custom Nation",
    description: "Terms of Use for the Custom Nation website, operated by The Tactical Nation, Inc.",
  },
};

/** Brand house SEO. Image = that house's hero photo (never another page's hero, never a shared OG). */
export const brandSeo: Record<string, PageSeo> = {
  hardy: {
    title: "Hardy Rifle Engineering South Africa | Custom Nation",
    description:
      "Hardy Rifle Engineering Hybrid, Project X and lightweight carbon hunting rifles from New Zealand, represented in South Africa by Custom Nation.",
    image: "/images/brands/heroes/Hardy Rifle.jpeg",
    imageAlt: "Hardy Rifle Engineering rifle",
    lcp: "/images/brands/heroes/Hardy Rifle.jpeg",
  },
  grayboe: {
    title: "Grayboe Rifle Stocks in South Africa | Custom Nation",
    description:
      "Grayboe Phoenix, Halo, Flagstaff, Ridgeback and Core carbon & fibreglass rifle stocks in South Africa, quoted and fitted to order by Custom Nation.",
    image: "/images/brand-heroes/grayboe-rifle-stocks.jpeg",
    imageAlt: "Grayboe rifle stocks",
    lcp: "/images/brand-heroes/grayboe-rifle-stocks.jpeg",
  },
  kroseg: {
    title: "Kroseg Precision Rifles South Africa | Custom Nation",
    description:
      "Kroseg Precision carbon fibre rifle stocks, chassis and custom rifles in South Africa, represented by Custom Nation. Request a custom build quote.",
    image: "/images/brands/heroes/Kroseg Rifle Stocks.jpeg",
    imageAlt: "Kroseg Precision carbon fibre rifle stock",
    lcp: "/images/brands/heroes/Kroseg Rifle Stocks.jpeg",
  },
  mdt: {
    title: "MDT Chassis & Stocks in South Africa | Custom Nation",
    description:
      "MDT ACC Elite, ACC Premier Gen 2, HNT26, DRT, TIMBR CORE chassis and Ckye-Pod bipods in South Africa. Quoted and built to order by Custom Nation.",
    image: "/images/brands/mdt/root/MDT-Hero-One.jpg",
    imageAlt: "MDT chassis rifle in the field",
    lcp: "/images/brands/mdt/root/MDT-Hero-One.jpg",
  },
  "american-rifle-company": {
    title: "American Rifle Company ARC South Africa | Custom Nation",
    description:
      "American Rifle Company (ARC) Coup de Grâce actions, Xylo chassis, M-Brace rings and muzzle brakes in South Africa. Quoted and built by Custom Nation.",
    image: "/images/brand-heroes/american-rifle-company.jpeg",
    imageAlt: "American Rifle Company rifle in the field",
    lcp: "/images/brand-heroes/american-rifle-company.jpeg",
  },
  "international-barrels": {
    title: "IBI International Barrels South Africa | Custom Nation",
    description:
      "International Barrels (IBI) carbon & stainless match barrels, HMB actions and Deuce rimfire in South Africa. Custom Nation is the official IBI house.",
    image: "/images/brands/heroes/IBI Precision Systems.jpeg",
    imageAlt: "International Barrels (IBI) Precision Systems",
    lcp: "/images/brands/heroes/IBI Precision Systems.jpeg",
  },
  voere: {
    title: "VOERE Rifles Austria in South Africa | Custom Nation",
    description:
      "VOERE hunting and precision rifles from Austria — Victor, Alpha, X3, X5 and LBW — represented in South Africa by Custom Nation. Request a quote.",
    image: "/images/brands/heroes/Voere Rifles.jpeg",
    imageAlt: "VOERE rifle on the bench",
    lcp: "/images/brands/heroes/Voere Rifles.jpeg",
  },
  "hst-mechanik": {
    title: "HST Mechanik Actions in South Africa | Custom Nation",
    description:
      "HST Mechanik A30 and A30S German precision short actions on a Remington 700 footprint, supplied in South Africa by Custom Nation. Request a build quote.",
    image: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
    imageAlt: "Shooter behind an HST Mechanik rifle",
    lcp: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
  },
  "falcon-optics": {
    title: "Falcon Optical Systems South Africa | Custom Nation",
    description:
      "Falcon Optical Systems (Falcon Optics) X40i, X50i, S40i+, T50i+ and Endura riflescopes in South Africa, supplied by Custom Nation. Request a quote.",
    image: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg",
    imageAlt: "Falcon X40i Ultra riflescope",
    lcp: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg",
  },
};

/**
 * Store SEO strings live in src/lib/store-seo.ts (titles, descriptions, noindex), not here:
 * this module ships with every public page, and the store stays out of public page source
 * while it is hidden (STAFF_PREVIEW_ONLY).
 */
export function seoForBrand(slug: string): PageSeo | undefined {
  return brandSeo[slug];
}

export function seoForPath(path: string): PageSeo | undefined {
  if (!path) return undefined;
  const normalised = path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
  return PUBLIC_PAGE_SEO[normalised === "" ? "/" : normalised];
}

const STAFF_DISALLOW = [
  "Disallow: /operations",
  "Disallow: /operations/",
  "Disallow: /account",
  "Disallow: /account/",
  "Disallow: /auth/",
  "Disallow: /api/",
];

function hiddenDisallowLines() {
  const lines: string[] = [];
  for (const path of HIDDEN_PATHS) {
    if (path === "/sale") {
      lines.push("# End anchor so /specials stays public.");
      lines.push("Disallow: /sale$");
    } else {
      lines.push(`Disallow: ${path}`);
    }
  }
  return lines;
}

/**
 * While Coming Soon is on, only the homepage may be crawled.
 * Shop addresses redirect to that page and are left out of the sitemap.
 * Hidden pages stay disallowed after the wall comes down.
 */
export function robotsTxt(comingSoon = COMING_SOON_ONLY) {
  const lines = ["User-agent: *"];
  if (comingSoon) {
    lines.push("# Coming Soon is on. Only the homepage is public. Shop pages stay out of the index.");
    lines.push("Allow: /$");
    lines.push("Disallow: /");
  } else {
    lines.push("Allow: /");
    lines.push("Allow: /customise");
    lines.push("Allow: /usa");
    lines.push("Allow: /privacy");
    lines.push("Allow: /brands");
    lines.push("Allow: /news");
    lines.push("Allow: /specials");
  }
  lines.push(...STAFF_DISALLOW, ...hiddenDisallowLines(), "");
  lines.push(`Sitemap: ${SITE_ORIGIN}/sitemap.xml`);
  if (!comingSoon) lines.push(`Sitemap: ${SITE_ORIGIN}/news-sitemap.xml`);
  lines.push("");
  return lines.join("\n");
}

/** Sitemap while the wall is up: the Coming Soon page only. */
export function comingSoonSitemapXml(lastmod = "2026-10-16") {
  const safe = /^\d{4}-\d{2}-\d{2}$/.test(lastmod) ? lastmod : "2026-10-16";
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE_ORIGIN}/</loc><lastmod>${safe}</lastmod></url>\n</urlset>\n`;
}

/** News sitemap while the wall is up. Article addresses are not listed. */
export function emptyNewsSitemapXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n</urlset>\n`;
}
