import { createServerFn } from "@tanstack/react-start";
import { staticPublishedContent } from "./static-published-content";

export const loadPublishedContent = createServerFn({ method: "GET" }).handler(
  async () => {
    try {
      const { publicPublishedContent } = await import("../../server/public-content");
      return await publicPublishedContent();
    } catch {
      return { ...staticPublishedContent(), articles: [] };
    }
  },
);
