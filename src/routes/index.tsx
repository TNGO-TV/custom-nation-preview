import { createFileRoute } from "@tanstack/react-router";
import { ComingSoonHome } from "@/components/coming-soon-home";
import { FullHome } from "@/components/full-home";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      COMING_SOON_ONLY
        ? "Coming soon | Custom Nation"
        : "Custom Nation — Exclusive manufacturers. Precision rifles.",
      COMING_SOON_ONLY
        ? "Custom Nation is moving customnation.co.za onto a new home. Reach the Pretoria team by email or phone."
        : "Hardy, Grayboe, IBI, American Rifle Company, VOERE, HST Mechanik and Falcon. Exclusive South African representation. Build a rifle. Pretoria.",
      "/",
    ),
  component: Home,
});

function Home() {
  return COMING_SOON_ONLY ? <ComingSoonHome /> : <FullHome />;
}
