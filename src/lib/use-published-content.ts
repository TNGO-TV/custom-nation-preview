import { useEffect, useState } from "react";
import { useRouteContext } from "@tanstack/react-router";
import type { HotspotBanner } from "./hotspot-banner";
import { staticPublishedContent } from "./static-published-content";

/**
 * First paint uses the built-in files. After that, published hotspot banners
 * come from Operations (D1 on the Worker, the local ledger in dev) so an edit
 * shows up without a new deploy. A failed read keeps the built-in markers.
 */
export function usePublishedContent() {
  const { publishedContent } = useRouteContext({ from: "__root__" });
  const base = publishedContent ?? staticPublishedContent();
  const [hotspotBanners, setHotspotBanners] = useState<HotspotBanner[]>(base.hotspotBanners);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/public/content", { cache: "no-store", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { hotspotBanners?: HotspotBanner[] } | null) => {
        if (!Array.isArray(data?.hotspotBanners)) return;
        setHotspotBanners(data.hotspotBanners);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return { ...base, hotspotBanners };
}
