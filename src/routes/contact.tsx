import { createFileRoute } from "@tanstack/react-router";
import { ContactPageBody } from "@/components/contact-page";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  head: () =>
    pageHead(
      "Contact | Custom Nation",
      "Email sales@customnation.co.za, call 068 637 3249 or WhatsApp 083 922 4211.",
      "/contact",
      { index: !COMING_SOON_ONLY },
    ),
  component: ContactPage,
});

function ContactPage() {
  return (
    <>
      <SiteHeader overlay />
      <ContactPageBody />
      <SiteFooter />
    </>
  );
}
