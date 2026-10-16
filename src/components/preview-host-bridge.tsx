/**
 * Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
 * (and later receive registered routes). Noops when the app is not embedded.
 */

import { useEffect } from "react";
import { useRouter } from "@tanstack/react-router";
import { resolveCurrentEmbedderOrigin } from "@/lib/preview-embedder-origin";

export function PreviewHostBridge() {
  const router = useRouter();

  useEffect(() => {
    // Live and Coming Soon pages are not inside the Grok frame, so they skip
    // this download. The framed preview still gets the same bridge.
    if (resolveCurrentEmbedderOrigin() === null) return;
    let dispose = () => {};
    let cancelled = false;
    void import("@/lib/preview-host-bridge").then((bridge) => {
      if (cancelled) return;
      dispose = bridge.installPreviewHostBridge({
        navigate: (path) => {
          router.history.push(path);
        },
        getRoutePaths: () => bridge.collectRoutePathsFromTree(router.routeTree),
      });
    });
    return () => {
      cancelled = true;
      dispose();
    };
  }, [router]);

  return null;
}
