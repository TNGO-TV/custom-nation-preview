import { associatedBrands, brands, collection, exclusiveBrands, specials } from "./catalogue";
import { homepage } from "./homepage";
import { articles } from "./news";
import type { PublishedContent } from "./published-content";
import { staticHotspotBanners } from "./hotspot-banner";
import { salesPage } from "./sales-page";
import { usa } from "./usa";

/** Public pages read files only. D1 stays on Operations. */
export function staticPublishedContent(): PublishedContent {
  return {
    brands,
    exclusiveBrands,
    associatedBrands,
    collection,
    articles,
    homepage,
    usa,
    specials,
    sales: salesPage,
    hotspotBanners: staticHotspotBanners(),
  };
}
