import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact | Custom Nation" }] }),
  component: () => (
    <InnerPage
      number="CONNECT"
      title="Contact us."
      description="Email sales@customnation.co.za or call +27 68 637 3249."
    />
  ),
});
