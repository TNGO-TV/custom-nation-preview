import { createFileRoute } from "@tanstack/react-router";
import { AboutPageBody } from "@/components/about-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/about")({
  head: () =>
    pageHead(
      "About us | Custom Nation",
      "Custom Nation is the official production channel for Swartland Armory, a registered firearms dealer in South Africa.",
      "/about",
      { index: !COMING_SOON_ONLY },
    ),
  component: AboutPage,
});

function AboutPage() {
  return (
    <>
      <SiteHeader overlay />
      <AboutPageBody />
      <SiteFooter />
    </>
  );
}
