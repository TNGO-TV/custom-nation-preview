import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";

/** Informational launch boundary; do not mount unconnected customer forms. */
export function LaunchUnavailable() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <PageIntro
          number="CUSTOM NATION"
          title="NOT AVAILABLE YET."
          description="Online customer accounts and the custom-build enquiry service are not available on this website yet."
        />
        <div className="wrap" style={{ paddingBottom: "4rem" }}>
          <p>No details have been submitted and no request has been created.</p>
          <p>
            <Link className="text-link" href="/brands">Explore our brands</Link>
            {" · "}
            <Link className="text-link" href="/contact">Contact Custom Nation</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
