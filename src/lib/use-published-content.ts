import { useRouteContext } from "@tanstack/react-router";
import { staticPublishedContent } from "./static-published-content";

export function usePublishedContent() {
  const { publishedContent } = useRouteContext({ from: "__root__" });
  return publishedContent ?? staticPublishedContent();
}
