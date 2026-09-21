import { useRouteContext } from "@tanstack/react-router";
import { COMING_SOON_ONLY } from "./coming-soon-gate";

export function useComingSoon() {
  const { staffPreview } = useRouteContext({ from: "__root__" });
  return COMING_SOON_ONLY && !staffPreview;
}
