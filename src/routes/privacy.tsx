import { createFileRoute } from "@tanstack/react-router";
import { InnerPage } from "@/components/inner-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy | Custom Nation" }] }),
  component: () => (
    <InnerPage number="PRIVACY" title="PRIVACY." description="Custom Nation (Pty) Ltd. Pretoria, South Africa." />
  ),
});
