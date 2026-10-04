import type { Brand, CollectionItem } from "@/lib/catalogue";
import type { HotspotBanner } from "@/lib/hotspot-banner";
import type { UsaPage } from "@/lib/usa";

export type ConfiguratorStepKey =
  | "stock"
  | "barrel-brand"
  | "stainless-spec"
  | "carbon-addon"
  | "trigger"
  | "case";

export type Special = {
  slug: string;
  name: string;
  description: string;
  summary: string;
  priceCents: number;
  currency: "ZAR";
  active: boolean;
  sortOrder: number;
  sku: string;
  image: string;
  highlights: string[];
  terms: string;
};

export type ConfiguratorGroup = {
  slug: string;
  name: string;
  description: string;
  stepKey: ConfiguratorStepKey;
  selection: "single" | "optional";
  sortOrder: number;
  active: boolean;
  helpText: string;
};

export type ConfiguratorOption = {
  slug: string;
  name: string;
  description: string;
  groupSlug: string;
  parentSlug: string;
  stepKey: ConfiguratorStepKey;
  priceCents: number;
  currency: "ZAR";
  active: boolean;
  sortOrder: number;
  sku: string;
  specFamily: "" | "rimfire" | "centrefire";
  clearsContour: boolean;
  image: string;
};

export type Article = {
  slug: string;
  name: string;
  description: string;
  body: string;
  publishedAt: string;
  seoTitle: string;
  seoDescription: string;
  image: string;
};

export type SitePage = {
  slug: string;
  name: string;
  heroEyebrow: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroBody: string;
  brandsEyebrow: string;
  brandsTitle: string;
  brandsSubtitle: string;
  brandsIntro: string;
  experienceEyebrow: string;
  experienceTitle: string;
  experienceBody1: string;
  experienceBody2: string;
  usaEyebrow: string;
  usaTitle: string;
  usaSubtitle: string;
  usaBody: string;
  closingEyebrow: string;
};

export type ContentDraft = Brand | CollectionItem | Special | ConfiguratorGroup | ConfiguratorOption | Article | SitePage | UsaPage | HotspotBanner;
export type ContentKind = "brand" | "collection" | "special" | "configurator-group" | "configurator-option" | "article" | "page" | "hotspot-banner";
export type ContentRecord = {
  kind: ContentKind;
  slug: string;
  draft: ContentDraft;
  revision: number;
  visible: boolean;
  hasDraft: boolean;
  updatedAt: string;
  updatedBy?: string;
};
export type ContentWorkspace = { records: ContentRecord[]; user: { name: string; email: string } };

/** Restored shared catalogue shape used by the archived type declarations. */
export type Catalogue = { configuratorGroups: ConfiguratorGroup[]; configuratorOptions: ConfiguratorOption[]; terms?: string };
