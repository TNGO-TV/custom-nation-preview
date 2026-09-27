import { createFileRoute } from "@tanstack/react-router";
import { UsaBuyPage } from "@/components/usa-page";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/usa")({
  head: () =>
    pageHead(
      "USA prices in rand | Custom Nation",
      "Live prices in rand. Custom Nation arranges the import into South Africa.",
      "/usa",
      { index: !COMING_SOON_ONLY },
    ),
  component: UsaBuyPage,
});
