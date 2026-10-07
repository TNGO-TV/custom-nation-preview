import { staticPublishedContent } from "./static-published-content";

/** Public pages read files only. Do not call /_serverFn or /api/public/content. */
export async function loadPublishedContent() {
  return staticPublishedContent();
}
