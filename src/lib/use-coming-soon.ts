import { useRouteContext } from "@tanstack/react-router";
import { COMING_SOON_ONLY, DEV_SHOW_SITE, PREVIEW_SITE } from "./coming-soon-gate";

export function useComingSoon() {
  const { staffPreview } = useRouteContext({ from: "__root__" });
  return COMING_SOON_ONLY && !PREVIEW_SITE && !DEV_SHOW_SITE && !staffPreview;
}
