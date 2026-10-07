import { createServerFn } from "@tanstack/react-start";
import { staticPublishedContent } from "./static-published-content";

const fetchPublishedContent = createServerFn({ method: "GET" }).handler(
  async () => {
    try {
      const { publicPublishedContent } = await import("../../server/public-content");
      return await publicPublishedContent();
    } catch {
      return { ...staticPublishedContent(), articles: [] };
    }
  },
);

export async function loadPublishedContent() {
  try {
    return await fetchPublishedContent();
  } catch {
    // Anonymous server-function requests are gated while Coming Soon is on.
    // A brand-page click must not throw The full website is not available yet.
    return staticPublishedContent();
  }
}
