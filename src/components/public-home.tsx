import { lazy, Suspense } from "react";
import type { Article } from "@/lib/news";

export const PUBLIC_HEADLINE = "CUSTOM NATION. BUILT ON EXCELLENCE.";
export const PUBLIC_BRAND_LINE = "Hardy, Grayboe, Kroseg, MDT, ARC, IBI, VOERE, HST, Falcon.";
/** Figma "Karoo landscape" fill (345:502), exported from the homepage frame. */
export const HERO_PHOTO = "/images/heroes/home-hero-mountain.jpg";

const PublicHomeView = lazy(() =>
  import("./public-home-view").then((mod) => ({ default: mod.PublicHomeView })),
);

/**
 * The open homepage is a separate download. While Coming Soon is on, this
 * function is not rendered, so the browser does not fetch the full page.
 */
export function PublicHome({ articles = [] }: { articles?: readonly Article[] }) {
  return (
    <Suspense fallback={null}>
      <PublicHomeView articles={articles} />
    </Suspense>
  );
}
