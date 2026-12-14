import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { TngoEmbed } from "@/components/tngo-embed";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

const TNGO_FILM = "media_af91edff-37ae-4715-b979-8339291957bf";

export const Route = createFileRoute("/watch_/archon-firearms")({
  head: () =>
    pageHead(
      "Meet Archon Firearms | Custom Nation",
      "Watch Archon Firearms on the range. Tap the dots on the film to see the Type B and its parts, and request a quote.",
      "/watch/archon-firearms",
      { index: !COMING_SOON_ONLY },
    ),
  component: ArchonFilmPage,
});

function ArchonFilmPage() {
  return (
    <>
      <SiteHeader />
      <main className="watch-page" style={{ maxWidth: 1100, margin: "0 auto", padding: "96px 16px 48px" }}>
        <h1 style={{ margin: "0 0 8px" }}>Meet Archon Firearms</h1>
        <p style={{ margin: "0 0 20px" }}>
          Tap a dot on the film to see the pistol or part on screen, then request a quote. Prices shown are demo
          figures.
        </p>
        <TngoEmbed video={TNGO_FILM} title="Meet Archon Firearms on TNGO" />
        <p style={{ margin: "20px 0 0" }}>
          Looking for something else from the USA? <Link to="/usa">Search US stock</Link>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
