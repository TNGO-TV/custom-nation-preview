import { associatedBrands, brands, collection, exclusiveBrands, specials } from "./catalogue";
import { homepage } from "./homepage";
import { articles } from "./news";
import type { PublishedContent } from "./published-content";
import { salesPage } from "./sales-page";
import { usa } from "./usa";

/** File-backed public copy. Use this while Coming Soon is on so pages do not call D1. */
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
  };
}
