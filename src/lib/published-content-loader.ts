import { createServerFn } from "@tanstack/react-start";

export const loadPublishedContent = createServerFn({ method: "GET" }).handler(
  async () => {
    const { env } = await import("cloudflare:workers");
    const { publishedContent } = await import("../../server/editorial");
    // The same allowlisted projection backs SSR and the anonymous JSON endpoint.
    return publishedContent(env.DB);
  },
);
