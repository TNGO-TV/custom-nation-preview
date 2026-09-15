import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Link, SiteFooter, SiteHeader } from "@/components/site-chrome";
import { SalesOfferDetail } from "@/components/sales-template";
import { usePublishedContent } from "@/lib/use-published-content";
import { pageHead } from "@/lib/seo";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";

export const Route = createFileRoute("/specials_/$slug")({
  loader: ({ params, context }) => {
    const list = context.publishedContent?.specials ?? [];
    return { special: list.find((entry) => entry.slug === params.slug && entry.active !== false) };
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.special ? `${loaderData.special.name} | Custom Nation` : "Special | Custom Nation",
      loaderData?.special?.summary || loaderData?.special?.description || "Current package.",
      `/specials/${loaderData?.special?.slug ?? ""}`,
      { index: !COMING_SOON_ONLY },
    ),
  component: SpecialPage,
});

function SpecialPage() {
  const { special } = Route.useLoaderData();
  const published = usePublishedContent();
  const offer = special ?? published.specials.find((item) => item.slug === special?.slug);

  if (!special) {
    return (
      <>
        <SiteHeader />
        <main id="main" className="directory-page specials-page">
          <section className="wrap specials-empty">
            <p>This package is not on the public list.</p>
            <div className="actions">
              <Link className="button red" href="/specials">
                Current specials <ArrowUpRight size={19} />
              </Link>
              <Link className="text-link" href="/customise">
                Build Your Rifle <ArrowUpRight size={18} />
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
      <SalesOfferDetail offer={offer ?? special} />
      <SiteFooter />
    </>
  );
}
