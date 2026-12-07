import type { Brand, CollectionItem, SpecialPublic } from "./catalogue";
import type { HomepageCopy } from "./homepage";
import type { UsaPage } from "./usa";
import type { Article } from "./news";
import type { HotspotBanner } from "./hotspot-banner";
import type { SalesPageLayout } from "./sales-page";
import type { TngoVideoDoc } from "./cms-v2-types";

export type PublishedContent = {
  brands: Brand[];
  exclusiveBrands: Brand[];
  associatedBrands: Brand[];
  collection: CollectionItem[];
  articles: Article[];
  homepage: HomepageCopy | null;
  usa: UsaPage | null;
  specials: SpecialPublic[];
  sales?: SalesPageLayout;
  hotspotBanners: HotspotBanner[];
  // CMS v2 overlays (6 Dec 2026)
  cmsHomepage?: Record<string, unknown> | null;
  cmsBrands?: Record<string, Record<string, unknown>>;
  cmsGoCustom?: Record<string, Record<string, unknown>>;
  cmsUsa?: Record<string, unknown> | null;
  cmsPages?: Record<string, Record<string, unknown>>;
  tngoVideos?: TngoVideoDoc[];
  isDraftPreview?: boolean;
};
