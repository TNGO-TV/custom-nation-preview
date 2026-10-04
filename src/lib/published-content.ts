import type { Brand, CollectionItem, SpecialPublic } from "./catalogue";
import type { HomepageCopy } from "./homepage";
import type { UsaPage } from "./usa";
import type { Article } from "./news";
import type { HotspotBanner } from "./hotspot-banner";
import type { SalesPageLayout } from "./sales-page";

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
};
