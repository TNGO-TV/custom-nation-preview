import { COMING_SOON_ONLY } from "./coming-soon-gate";

export const SITE_ORIGIN = "https://customnation.co.za";
export const DEFAULT_SHARE_IMAGE = "/images/heroes/share-default.jpg";

/** These stay out of the index after the Coming Soon wall comes down. */
export const HIDDEN_PATHS = [
  // Store: staff preview only until launch (25 Nov 2026).
  "/store",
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
  title: "CUSTOM NATION. BUILT ON EXCELLENCE.",
  description:
    "Rooted in South Africa. Connected to the world. Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon.",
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
      "Custom Nation is the official production channel for Swartland Armory, a registered firearms dealer in South Africa.",
    image: "/images/heroes/about-hero-ridge.jpg",
    imageAlt: "Carbon rifle on a bipod on a misty mountain ridge",
    lcp: "/images/heroes/about-hero-ridge.jpg",
  },
  "/contact": {
    title: "Contact | Custom Nation",
    description: "Email sales@customnation.co.za, call 068 637 3249 or WhatsApp 083 922 4211.",
    image: "/images/heroes/contact-hero-camp.jpg",
    imageAlt: "Two shooters at camp with a rifle and a cooler, mountains behind",
    lcp: "/images/heroes/contact-hero-camp.jpg",
  },
  "/usa": {
    title: "SA–USA | Custom Nation",
    description:
      "Anything from the US, sourced and quoted for you. Custom Nation handles the import through Swartland Armory.",
    image: "/images/usa/usa-hero-pof.jpg",
    imageAlt: "POF USA rifle with a scope, resting against a muddy steel track",
    lcp: "/images/usa/usa-hero-pof.jpg",
  },
  "/customise": {
    title: "Build Your Rifle | Custom Nation",
    description: "Build a custom precision rifle. Stock, action, barrel, trigger. A quote is not an order.",
    // No page hero — share default only.
  },
  "/brands": {
    title: "Brands | Custom Nation",
    description: "Exclusive manufacturers represented in South Africa.",
    image: "/images/brand-photography/grayboe/halo-hero.jpg",
    imageAlt: "Grayboe Halo in country",
    lcp: "/images/brand-photography/grayboe/halo-hero.jpg",
  },
  "/news": {
    title: "News | Custom Nation",
    description: "Latest industry news, new arrivals, specials and trends from Custom Nation.",
  },
  "/specials": {
    title: "Current rifle specials in South Africa | Custom Nation",
    description:
      "Full rifle builds on special at Custom Nation. ARC, Grayboe, ACC Elite, Premier Gen 2 and HNT26. Ask for a quote.",
    image: "/images/heroes/specials-hero-rock.jpg",
    imageAlt: "Hardy Project X rifle on a bipod against a rock outcrop",
    lcp: "/images/heroes/specials-hero-rock.jpg",
  },
  "/go-custom/actions": {
    title: "Custom rifle actions in South Africa | Custom Nation",
    description:
      "Actions Custom Nation quotes with a rifle: Lone Peak, ARC, HST, Terminus and the rest of the house list. Ask for a build. Prices stay off the page.",
    image: "/images/brand-photography/grayboe/flagstaff-field-a.jpg",
    imageAlt: "Shooter prone on a rock behind a suppressed precision rifle",
    lcp: "/images/brand-photography/grayboe/flagstaff-field-a.jpg",
  },
  "/go-custom/barrels": {
    title: "Custom rifle barrels in South Africa | Custom Nation",
    description:
      "IBI, Lothar Walther, Proof and the other barrels Custom Nation quotes on a rifle. Pick a contour and a chamber. The price is sent with the quote.",
    image: "/images/brand-photography/grayboe/halo-field-d.jpg",
    imageAlt: "Shooter kneeling behind a tripod-mounted rifle in the snow",
    lcp: "/images/brand-photography/grayboe/halo-field-d.jpg",
  },
  "/go-custom/barreled-actions": {
    title: "Barreled actions in South Africa | Custom Nation",
    description:
      "A barreled action as one piece: the action and the barrel chambered and fitted, quoted by Custom Nation in South Africa. No public price on the page.",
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
    title: "Hardy hunting rifles in South Africa | Custom Nation",
    description:
      "Hardy Rifle Engineering builds the Hybrid, Project X and the lighter hunters in New Zealand. Custom Nation is Hardy for South African marksmen.",
    image: "/images/brands/heroes/Hardy Rifle.jpeg",
    imageAlt: "Hardy Rifle",
    lcp: "/images/brands/heroes/Hardy Rifle.jpeg",
  },
  grayboe: {
    title: "Grayboe stocks and chassis in South Africa | Custom Nation",
    description:
      "Grayboe Phoenix, Halo, Flagstaff and Core stocks, quoted and built in South Africa by Custom Nation. Carbon and fibreglass, ready to fit your action.",
    image: "/images/brand-heroes/grayboe-rifle-stocks.jpeg",
    imageAlt: "Grayboe rifle stocks",
    lcp: "/images/brand-heroes/grayboe-rifle-stocks.jpeg",
  },
  kroseg: {
    title: "Kroseg precision rifles in South Africa | Custom Nation",
    description:
      "Kroseg Precision rifles and components, represented in South Africa by Custom Nation. Ask for a build, a stock colour, or a quote from the Pretoria team.",
    image: "/images/brands/heroes/Kroseg Rifle Stocks.jpeg",
    imageAlt: "Kroseg Precision carbon fibre rifle stock",
    lcp: "/images/brands/heroes/Kroseg Rifle Stocks.jpeg",
  },
  mdt: {
    title: "MDT chassis and stocks in South Africa | Custom Nation",
    description:
      "MDT ACC Elite, Premier Gen 2, HNT26, DRT and TIMBR CORE chassis in South Africa. Custom Nation quotes the chassis, the build and the parts around it.",
    image: "/images/brands/mdt/root/MDT-Hero-One.jpg",
    imageAlt: "MDT chassis rifle in the field",
    lcp: "/images/brands/mdt/root/MDT-Hero-One.jpg",
  },
  "american-rifle-company": {
    title: "ARC actions and chassis in South Africa | Custom Nation",
    description:
      "American Rifle Company Xylo chassis and Coup de Grâce actions, quoted in South Africa by Custom Nation. Pair them with a barrel and a brake we stock.",
    image: "/images/brand-heroes/american-rifle-company.jpeg",
    imageAlt: "American Rifle Company rifle in the field",
    lcp: "/images/brand-heroes/american-rifle-company.jpeg",
  },
  "international-barrels": {
    title: "IBI barrels and actions in South Africa | Custom Nation",
    description:
      "IBI Precision Systems barrels, HMB actions and Deuce rimfire, built to order for South Africa. Custom Nation is the IBI house: quote a barrel or build.",
    image: "/images/brands/heroes/IBI Precision Systems.jpeg",
    imageAlt: "IBI Precision Systems",
    lcp: "/images/brands/heroes/IBI Precision Systems.jpeg",
  },
  voere: {
    title: "VOERE hunting rifles in South Africa | Custom Nation",
    description:
      "VOERE hunting rifles from Austria, including Victor, Alpha, X3 and X5, represented in South Africa by Custom Nation. Ask the house for the rifle you want.",
    image: "/images/brands/heroes/Voere Rifles.jpeg",
    imageAlt: "VOERE rifle on the bench",
    lcp: "/images/brands/heroes/Voere Rifles.jpeg",
  },
  "hst-mechanik": {
    title: "HST actions and triggers in South Africa | Custom Nation",
    description:
      "HST Mechanik A30 and A30S actions, now in South Africa through Custom Nation. German short actions on a Remington 700 footprint, quoted as a build.",
    image: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
    imageAlt: "Shooter behind an HST-actioned rifle",
    lcp: "/images/brand-photography/hst-mechanik/hst-field-hero-custom-nation.jpg",
  },
  "falcon-optics": {
    title: "Falcon Optics riflescopes in South Africa | Custom Nation",
    description:
      "Falcon Optical Systems S40i+, T50i+ and Endura riflescopes, supplied in South Africa by Custom Nation. Ask for a scope on a build or as a standalone quote.",
    image: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg",
    imageAlt: "Falcon X40i Ultra riflescope",
    lcp: "/images/brands/falcon/x40i/X40iA-Full-Front-scaled.jpg",
  },
};

/**
 * Store (milestone 1, 25 Nov 2026). Hidden while /store is in STAFF_PREVIEW_ONLY, so every store
 * page says noindex, nofollow. No Product or Offer schema, ever: firearms are a restricted Google
 * category and the owner forbids prices in structured data. BreadcrumbList only.
 */
export const STORE_ROBOTS_HIDDEN = "noindex, nofollow";

export const STORE_SEO: PageSeo = {
  title: "Store | Custom Nation",
  description:
    "Rifles, actions, barrels, stocks, triggers, optics, mounts, suppressors and accessories from the brands Custom Nation carries in South Africa.",
};

export function storeShelfSeo(shelf: { label: string }): PageSeo {
  return {
    title: `${shelf.label} | Custom Nation Store`.slice(0, 60),
    description: `${shelf.label} from the brands Custom Nation carries in South Africa. One rand price per item, or ask for a quote.`.slice(0, 155),
  };
}

export function storeProductSeo(product: { title: string; brand: string; summary?: string }, shelf: { label: string }): PageSeo {
  const title = `${product.title} | Custom Nation`;
  const fallback = `${product.brand} ${product.title} on the ${shelf.label.toLowerCase()} shelf at Custom Nation, South Africa.`;
  const description = (product.summary || fallback).replace(/\s+/g, " ").trim();
  return {
    title: title.length <= 60 ? title : `${product.title.slice(0, 57).trimEnd()}…`,
    description: description.length <= 155 ? description : `${description.slice(0, 154).trimEnd()}…`,
  };
}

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
