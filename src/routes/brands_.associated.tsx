import { useEffect } from "react";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader, PageIntro } from "@/components/site-chrome";
import { BrandDirectory } from "@/components/brand-directory";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

export const Route = createFileRoute("/brands_/associated")({
  head: () =>
    pageHead(
      "Associated brands | Custom Nation",
      "Lone Peak. Terminus. Faxon. Warrior. TriggerTech. Borden. Proof Research. Custom Rifle Barrels. Lothar Walther.",
      "/brands/associated",
      { index: !COMING_SOON_ONLY },
    ),
  component: AssociatedBrandsPage,
});

function AssociatedBrandsPage() {
  const hash = useRouterState({ select: (s) => s.location.hash });
  useEffect(() => {
    const id = hash.replace(/^#/, "");
    if (!id) return;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [hash]);

  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro
          number="ASSOCIATED"
          title="THE REST OF THE RIFLE."
          description="Lone Peak. Terminus. Faxon. Warrior. TriggerTech. Borden. Proof Research. Custom Rifle Barrels. Lothar Walther. Fit them in the build."
        />
        <BrandDirectory relationship="associated" />
        <section className="wrap" style={{ paddingBottom: 72 }}>
          <Link className="button red" href="/customise">
            Build Your Rifle <ArrowUpRight size={19} />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
