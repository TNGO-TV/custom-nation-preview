import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [{ title: "Contact | Custom Nation" }] }),
  component: () => (
    <InnerPage
      number="CONNECT"
      title="LET’S TALK."
      description="Write to the Pretoria team. Email info@customnation.co.za or call +27 68 637 3249."
    />
  ),
});
