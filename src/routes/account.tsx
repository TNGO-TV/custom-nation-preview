import { createFileRoute } from "@tanstack/react-router";
import { ClientPortal } from "@/components/client-portal";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your private client space | Custom Nation" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClientPortal,
});
