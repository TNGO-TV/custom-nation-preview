import { z } from "zod";

const text = z.string().max(20000);
const short = z.string().max(300);
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(100);
import { safeMedia } from "../src/lib/cms-media.ts";
export { safeMedia } from "../src/lib/cms-media.ts";
const media = z
  .string()
  .max(2048)
  .refine(
    safeMedia,
    "Use an /images/ or /videos/ path, or a complete HTTPS URL.",
  );
const link = z
  .string()
  .max(2048)
  .refine(
    (v) => !v || (safeMedia(v) && v.startsWith("https://")),
    "Use a complete HTTPS URL.",
  );
const base = { slug: slugSchema, name: short.min(1) };
const strings = z.array(text).max(100);
const brand = z
  .object({
    ...base,
    shortName: short,
    origin: short,
    categories: z.array(short).max(30),
    description: text,
    headline: text,
    story: strings,
    logo: media,
    logoDark: z.boolean(),
    logoWidth: z.number().int().min(1).max(20000),
    logoHeight: z.number().int().min(1).max(20000),
    sources: z.array(link).max(50),
    relationship: z.enum(["exclusive", "associated"]),
    sortOrder: z.number().int().min(0).max(100000),
    heroImage: media.optional(),
    heroAlt: text.optional(),
    heroFit: z.enum(["cover", "contain"]).optional(),
    gallery: z
      .array(z.object({ src: media, caption: text }).strict())
      .max(50)
      .optional(),
    films: z
      .array(z.object({ title: short, url: link, description: text }).strict())
      .max(30)
      .optional(),
  })
  .strict();
const collection = z
  .object({
    ...base,
    brand: short,
    brandSlug: slugSchema,
    category: short,
    image: media,
    width: z.number().int().min(1).max(20000),
    height: z.number().int().min(1).max(20000),
    description: text,
    editorial: text.optional(),
    imageAlt: text.optional(),
    imageKind: short.optional(),
    imageDark: z.boolean().optional(),
    sku: short.optional(),
    source: link.optional(),
  })
  .strict();
const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const date = new Date(`${v}T12:00:00Z`);
    return (
      Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === v
    );
  }, "Use a valid calendar date.");
const article = z
  .object({
    ...base,
    description: text,
    body: z.string().max(60000),
    publishedAt: date,
    seoTitle: short.optional(),
    seoDescription: text.optional(),
    image: media.optional(),
  })
  .strict();
const home = z
  .object({
    ...base,
    slug: z.literal("home"),
    heroEyebrow: text,
    heroTitleLine1: text,
    heroTitleLine2: text,
    heroBody: text,
    brandsEyebrow: text,
    brandsTitle: text,
    brandsSubtitle: text,
    brandsIntro: text,
    experienceEyebrow: text,
    experienceTitle: text,
    experienceBody1: text,
    experienceBody2: text,
    usaEyebrow: text,
    usaTitle: text,
    usaSubtitle: text,
    usaBody: text,
    closingEyebrow: text,
  })
  .strict();
const usa = z
  .object({
    ...base,
    slug: z.literal("usa"),
    heroEyebrow: text,
    heroTitle: text,
    heroBody: text,
    pathEyebrow: text,
    pathTitle: text,
    pathSubtitle: text,
    pathIntro: text,
    steps: z
      .array(z.object({ title: text, body: text, status: short }).strict())
      .max(30),
    quoteEyebrow: text,
    quoteTitle: text,
    quoteSubtitle: text,
    quoteIntro: text,
    quotes: z
      .array(
        z
          .object({ label: short, title: text, body: text, hold: text })
          .strict(),
      )
      .max(30),
    slotsEyebrow: text,
    slotsTitle: text,
    slotsSubtitle: text,
    slotsIntro: text,
    slotCount: z.number().int().min(0).max(12),
    contactEyebrow: text,
    contactTitle: text,
    contactSubtitle: text,
    contactIntro: text,
  })
  .strict();

const special = z.object({
  slug: slugSchema,
  name: short.min(1),
  description: text,
  summary: text,
  priceCents: z.number().int().min(0),
  currency: z.literal("ZAR"),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
  sku: short,
  image: media.optional().or(z.literal("")),
  highlights: z.array(text).max(50),
  terms: text,
}).strict();
const stepKey = z.enum(["stock","barrel-brand","stainless-spec","carbon-addon","trigger","case"]);
const configuratorGroup = z.object({
  slug: slugSchema,
  name: short.min(1),
  description: text,
  stepKey,
  selection: z.enum(["single","optional"]),
  sortOrder: z.number().int().min(0).max(100000),
  active: z.boolean(),
  helpText: text,
}).strict();
const configuratorOption = z.object({
  slug: slugSchema,
  name: short.min(1),
  description: text,
  groupSlug: slugSchema,
  parentSlug: short,
  stepKey,
  priceCents: z.number().int().min(0),
  currency: z.literal("ZAR"),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
  sku: short,
  specFamily: z.enum(["","rimfire","centrefire"]),
  clearsContour: z.boolean(),
  image: media.optional().or(z.literal("")),
}).strict();
const pinHref = z.string().max(2048).refine(
  (value) => {
    if (!value) return true;
    // Site path, optionally with an in-page anchor (/brands/mdt#acc-elite). No query strings.
    if (value.startsWith("/")) {
      const [path, fragment, extra] = value.split("#");
      if (extra !== undefined || (fragment !== undefined && !/^[a-z0-9][a-z0-9-]{0,79}$/.test(fragment))) return false;
      return !path.startsWith("//") && !path.includes("..") && !path.includes("\\") && !path.includes("?");
    }
    return safeMedia(value) && value.startsWith("https://");
  },
  "Use a site path or a complete HTTPS URL.",
);
const hotspotPin = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(40),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  name: short.min(1).max(120),
  price: short.max(40),
  href: pinHref,
  image: media.optional().or(z.literal("")),
}).strict();
const hotspotBanner = z.object({
  slug: slugSchema,
  name: short.min(1).max(120),
  artwork: media.optional().or(z.literal("")),
  width: z.literal(1600),
  height: z.literal(500),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
  pins: z.array(hotspotPin).max(24),
}).strict();
export const schemas = {
  brand,
  collection,
  article,
  page: z.discriminatedUnion("slug", [home, usa]),
  special,
  "configurator-group": configuratorGroup,
  "configurator-option": configuratorOption,
  "hotspot-banner": hotspotBanner,
};
export const kindSchema = z.enum(["brand", "collection", "article", "page", "special", "configurator-group", "configurator-option", "hotspot-banner"]);
export type EditorialKind = z.infer<typeof kindSchema>;
export type EditorialContent = z.infer<(typeof schemas)[EditorialKind]>;
export const actionSchema = z
  .object({
    action: z.enum(["save", "publish", "unpublish"]),
    kind: kindSchema,
    slug: slugSchema,
    revision: z
      .number()
      .int()
      .min(0)
      .max(Number.MAX_SAFE_INTEGER - 1),
    create: z.boolean().optional(),
    content: z.unknown().optional(),
  })
  .strict();
export function parseContent(
  kind: EditorialKind,
  slug: string,
  value: unknown,
): EditorialContent {
  const result = schemas[kind].parse(value);
  if (result.slug !== slug)
    throw new Error("The entry slug must match its content slug.");
  return result;
}
