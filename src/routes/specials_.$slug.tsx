import { createFileRoute, notFound } from "@tanstack/react-router";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SalesOfferDetail } from "@/components/sales-template";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { loadPublishedSpecials } from "@/lib/specials-loader";

export const Route = createFileRoute("/specials_/$slug")({
  loader: async ({ params, context }) => {
    const staticList = context.publishedContent?.specials ?? [];
    let special = staticList.find((entry) => entry.slug === params.slug && entry.active !== false);
    if (!special) {
      const liveList = await loadPublishedSpecials();
      special = liveList.find((entry) => entry.slug === params.slug && entry.active !== false);
    }
    // A real 404 (not a 200 "not on the list" page) so Google drops unknown or retired specials.
    if (!special && context.publishedContent) throw notFound();
    return { special };
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.special ? `${loaderData.special.name} | Custom Nation` : "Special | Custom Nation",
      loaderData?.special?.summary || loaderData?.special?.description || "A current Custom Nation rifle package. Ask the house for a quote. No public price.",
      `/specials/${loaderData?.special?.slug ?? ""}`,
      {
        index: !COMING_SOON_ONLY,
        crumbs: [
          { name: "Home", path: "/" },
          { name: "Specials", path: "/specials" },
          { name: loaderData?.special?.name || "Special", path: `/specials/${loaderData?.special?.slug ?? ""}` },
        ],
      },
    ),
  component: SpecialPage,
});

function SpecialPage() {
  const { special } = Route.useLoaderData();

  if (!special) {
    return (
      <>
        <SiteHeader />
        <main id="main" className="directory-page specials-page">
          <section className="wrap specials-empty">
            <p>This package is not on the public list.</p>
            <div className="actions">
              <Link className="button red" href="/specials">
                Current specials
              </Link>
              <Link className="text-link" href="/customise">
                Build Your Rifle
              </Link>
            </div>
          </section>
        </main>
        <SiteFooter />
      </>
    );
  }

  return (
    <>
      <SiteHeader />
      <SalesOfferDetail offer={special} />
      <SiteFooter />
    </>
  );
}
