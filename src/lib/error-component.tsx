import type { ErrorComponentProps } from "@tanstack/react-router";
import { Link, PageIntro, SiteFooter, SiteHeader } from "@/components/site-chrome";

const FALLBACK_MESSAGE = "Something went wrong. Try reloading the page.";

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return FALLBACK_MESSAGE;
}

export function AppErrorComponent({ error }: ErrorComponentProps) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro number="ERROR" title="SOMETHING WENT WRONG." description={errorMessage(error)} />
        <section className="wrap" style={{ paddingBottom: 80 }}>
          <Link className="button red" href="/">
            Back to home
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

export function AppNotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="directory-page">
        <PageIntro
          number="404"
          title="PAGE NOT FOUND."
          description="That address is not on this site. The studio page has been removed — the client portal is the place for your order."
        />
        <section className="wrap" style={{ paddingBottom: 80 }}>
          <div className="actions">
            <Link className="button red" href="/">
              Back to home
            </Link>
            <Link className="text-link" href="/account">
              Client portal
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
