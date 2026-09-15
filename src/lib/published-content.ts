import type { Brand, CollectionItem } from "./catalogue";
import type { HomepageCopy } from "./homepage";
import type { UsaPage } from "./usa";
import type { Article } from "./news";
export type PublishedContent = {
  brands: Brand[];
  exclusiveBrands: Brand[];
  associatedBrands: Brand[];
  collection: CollectionItem[];
  articles: Article[];
  homepage: HomepageCopy | null;
  usa: UsaPage | null;
};
