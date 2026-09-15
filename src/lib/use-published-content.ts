import { useRouteContext } from "@tanstack/react-router";
export function usePublishedContent() {
  const { publishedContent } = useRouteContext({ from: "__root__" });
  if (!publishedContent)
    throw new Error("Published website content is unavailable.");
  return publishedContent;
}
