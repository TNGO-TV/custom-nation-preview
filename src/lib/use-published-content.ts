import { useEffect, useState } from "react";
import { useRouteContext } from "@tanstack/react-router";
import type { PublishedContent } from "./published-content";
import { staticPublishedContent } from "./static-published-content";

/**
 * First paint uses the built-in files. After that, published CMS v2 overlays
 * (hotspot banners, homepage/brand/SA-USA/page overrides, and TNGO videos)
 * come from Operations (D1 on the Worker) so edits show up without a new deploy.
 * A failed read keeps the built-in defaults.
 */
export function usePublishedContent(): PublishedContent {
  const { publishedContent } = useRouteContext({ from: "__root__" });
  const base = publishedContent ?? staticPublishedContent();
  const [overlay, setOverlay] = useState<Partial<PublishedContent> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const isPreview =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("preview") === "1";
    const url = isPreview ? "/api/public/content?preview=1" : "/api/public/content";
    fetch(url, { cache: "no-store", credentials: isPreview ? "same-origin" : "omit", signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Partial<PublishedContent> | null) => {
        if (!data || typeof data !== "object") return;
        const next: Partial<PublishedContent> = {};
        if (Array.isArray(data.hotspotBanners)) next.hotspotBanners = data.hotspotBanners;
        if (data.cmsHomepage && typeof data.cmsHomepage === "object") next.cmsHomepage = data.cmsHomepage;
        if (data.cmsBrands && typeof data.cmsBrands === "object") next.cmsBrands = data.cmsBrands;
        if (data.cmsGoCustom && typeof data.cmsGoCustom === "object") next.cmsGoCustom = data.cmsGoCustom;
        if (data.cmsUsa && typeof data.cmsUsa === "object") next.cmsUsa = data.cmsUsa;
        if (data.cmsPages && typeof data.cmsPages === "object") next.cmsPages = data.cmsPages;
        if (Array.isArray(data.tngoVideos)) next.tngoVideos = data.tngoVideos;
        if (Array.isArray(data.specials)) next.specials = data.specials;
        if (typeof data.isDraftPreview === "boolean") next.isDraftPreview = data.isDraftPreview;
        setOverlay(next);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return overlay ? { ...base, ...overlay } : base;
}
