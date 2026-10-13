import { createFileRoute } from "@tanstack/react-router";
import { UsaBuyPage } from "@/components/usa-page";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/usa")({
  head: () =>
    pageHead(
      "SA–USA | Custom Nation",
      "Anything from the US, sourced and quoted for you. Custom Nation handles the import through Swartland Armory.",
      "/usa",
      { index: !COMING_SOON_ONLY },
    ),
  component: UsaBuyPage,
});
