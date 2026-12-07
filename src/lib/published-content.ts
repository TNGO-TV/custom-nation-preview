import type { Brand, CollectionItem, SpecialPublic } from "./catalogue";
import type { HomepageCopy } from "./homepage";
import type { UsaPage } from "./usa";
import type { Article } from "./news";
import type { HotspotBanner } from "./hotspot-banner";
import type { SalesPageLayout } from "./sales-page";
import type { TngoVideoDoc } from "./cms-v2-types";

export type CmsJson = string | number | boolean | null | CmsJson[] | { [key: string]: CmsJson };
export type CmsRecord = { [key: string]: CmsJson };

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
  // CMS v2 overlays (6 Dec 2026). JSON-typed so router context stays serializable.
  cmsHomepage?: CmsRecord | null;
  cmsBrands?: Record<string, CmsRecord>;
  cmsGoCustom?: Record<string, CmsRecord>;
  cmsUsa?: CmsRecord | null;
  cmsPages?: Record<string, CmsRecord>;
  tngoVideos?: TngoVideoDoc[];
  isDraftPreview?: boolean;
};

