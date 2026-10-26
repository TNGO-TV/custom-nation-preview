/** Homepage brief copy — Zenas ~9:17 AM PT 2026-10-05. Hero copy stays elsewhere. */

import type { HotspotBanner } from "@/lib/hotspot-banner";
import { HOTSPOT_BANNER_HEIGHT, HOTSPOT_BANNER_WIDTH } from "@/lib/hotspot-banner";

export const HOME_VISION = {
  eyebrow: "OUR VISION",
  mantra: "Break the market. Positively.",
  body: "Custom Nation is here to provide our customers with the opportunity to have their dream rifle built using the best components from the leading and most innovative manufacturers across the globe. All the products offered here are from manufacturers whose reputation and quality of work is impeccable and are trusted by leading shooting professionals and hunters worldwide.",
} as const;

export const HOME_WHY_US = {
  eyebrow: "WHY US?",
  lead: "ZERO MIDDLE ANYONE!",
  facts: [
    "Registered Firearm Dealers in South Africa",
    "Approved FFL in the USA",
    "1000 Import Permits registered",
    "4 Year US Export Permit",
  ],
} as const;

/** Big figure shown on each Why Us card (the fact text above stays verbatim underneath). */
export const HOME_WHY_US_FIGURES = [
  { figure: "SA", count: 0, icon: "shield" },
  { figure: "FFL", count: 0, icon: "flag" },
  { figure: "1000", count: 1000, icon: "file" },
  { figure: "4 YR", count: 4, icon: "plane" },
] as const;

/** Homepage hotspot banners before the news (Jonathan, 12 Oct 2026). */
export const HOME_FEATURE_HOTSPOTS = [
  { slug: "mdt-hnt26-hotspot", brand: "MDT", href: "/brands/mdt" },
  { slug: "grayboe-hotspot", brand: "Grayboe", href: "/brands/grayboe" },
] as const;

/** Go Custom tiles (Jonathan, 12 Oct 2026). */
export const HOME_GO_CUSTOM = [
  {
    title: "Barreled Actions",
    line: "An action and a barrel, quoted as one piece.",
    href: "/go-custom/barreled-actions",
    photo: "/images/heroes/tile-barreled-actions.jpg",
  },
  {
    title: "Actions",
    line: "The heart of a precision rifle.",
    href: "/go-custom/actions",
    photo: "/images/brand-photography/american-rifle-company/american-rifle-company-gallery-3-custom-nation.jpg",
  },
  {
    title: "Barrels",
    line: "Match-grade barrels for the rifle you shoot.",
    href: "/go-custom/barrels",
    photo: "/images/heroes/tile-barrels.jpg",
  },
] as const;

export const HOME_SA_USA = {
  eyebrow: "SA – USA",
  title: "Cutting out the middlemen.",
  body: [
    "The Custom Nation spent 18 months in pursuit of cutting out the middlemen like Easy Export and get our very own FFL registered. We did this so we are able to drive down the costs of goods and continue our pursuit of bringing this market genuinely fair pricing.",
    "We now have our own API keys straight from the USA’s biggest distributors. The feeds are live on the SA – USA page: search any brand, see one landed rand price, and we facilitate the import from start to finish.",
  ],
  cta: { label: "Open SA – USA", href: "/usa" as const },
  searchCta: { label: "Search the US catalogue", href: "/usa#search" as const },
} as const;

export const HOME_JOURNEY = {
  eyebrow: "THE CLIENT JOURNEY · TRACKED FROM THE SOURCE TO YOUR RIFLE",
  title: "Tracked from the source to your rifle.",
  body: "Every order has a trackable journey from the USA, Europe or New Zealand to South Africa, with live updates in your client portal and a stage to upload all your licence paperwork.",
} as const;

export const HOME_JOURNEY_STAGES = [
  { id: "export-permit", label: "Export Permit Approved", place: "Phoenix, Arizona", flash: false },
  { id: "order-lax", label: "Order at LAX", place: "Los Angeles", flash: true },
  { id: "awaiting-flights", label: "Awaiting Flights", place: "", flash: false },
  { id: "or-tambo", label: "OR Tambo International", place: "Johannesburg", flash: false },
  { id: "waiting-arrival", label: "Waiting for Order Arrival", place: "", flash: false },
] as const;

/** Always-on homepage ARC hotspot artwork (1600×500 canvas). Pins empty until Ops CMS. */
export const ARC_HOME_BANNER: HotspotBanner = {
  slug: "american-rifle-company-hotspot",
  name: "American Rifle Company",
  artwork: "/images/arc/american-rifle-company-hotspot-banner.jpg",
  width: HOTSPOT_BANNER_WIDTH,
  height: HOTSPOT_BANNER_HEIGHT,
  active: true,
  sortOrder: 10,
  pins: [],
};
