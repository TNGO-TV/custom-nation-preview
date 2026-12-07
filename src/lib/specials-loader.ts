import { createIsomorphicFn } from "@tanstack/react-start";
import { staticPublishedContent } from "./static-published-content";
import type { SpecialPublic } from "./catalogue";

/**
 * Loads published specials (static + D1 CMS v2).
 * On the server it reads D1 directly via publicPublishedContent(); in the browser it calls /api/public/content.
 */
export const loadPublishedSpecials = createIsomorphicFn()
  .server(async (): Promise<SpecialPublic[]> => {
    try {
      const { publicPublishedContent } = await import("../../server/public-content");
      const content = await publicPublishedContent();
      return content.specials ?? staticPublishedContent().specials;
    } catch {
      return staticPublishedContent().specials;
    }
  })
  .client(async (): Promise<SpecialPublic[]> => {
    try {
      const response = await fetch("/api/public/content", { headers: { accept: "application/json" } });
      if (!response.ok) return staticPublishedContent().specials;
      const json = (await response.json()) as { specials?: SpecialPublic[] };
      return json.specials ?? staticPublishedContent().specials;
    } catch {
      return staticPublishedContent().specials;
    }
  });
