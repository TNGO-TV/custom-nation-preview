import { associatedBrands, brands, collection, exclusiveBrands } from "./catalogue";
import { homepage } from "./homepage";
import { articles } from "./news";
import type { PublishedContent } from "./published-content";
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
  };
}
