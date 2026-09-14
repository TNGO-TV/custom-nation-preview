import { PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";

export function InnerPage({
  number,
  title,
  description,
}: {
  number: string;
  title: string;
  description: string;
}) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro number={number} title={title} description={description} />
      </main>
      <SiteFooter />
    </>
  );
}
