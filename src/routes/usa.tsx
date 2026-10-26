import { createFileRoute } from "@tanstack/react-router";
import { UsaBuyPage } from "@/components/usa-page";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { seoForPath } from "@/lib/public-seo";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/usa")({
  head: () => {
    const seo = seoForPath("/usa")!;
    return pageHead(seo.title, seo.description, "/usa", {
      index: !COMING_SOON_ONLY,
      ...(seo.image ? { image: seo.image, imageAlt: seo.imageAlt } : {}),
      ...(seo.lcp ? { lcp: seo.lcp } : {}),
    });
  },
  component: UsaBuyPage,
});
