import { createFileRoute } from "@tanstack/react-router";
import { UsaBuyPage } from "@/components/usa-page";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/usa")({
  head: () =>
    pageHead(
      "Buy from the USA | Custom Nation",
      "South African shooters buying rifles and parts from the United States. Quote, paperwork and delivery through Custom Nation.",
      "/usa",
      { index: !COMING_SOON_ONLY },
    ),
  component: UsaBuyPage,
});
