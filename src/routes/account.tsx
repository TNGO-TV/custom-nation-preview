import { createFileRoute } from "@tanstack/react-router";
import { ClientAuthGate } from "@/components/client-auth";
import { ClientPortal } from "@/components/client-portal";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Your private client space | Custom Nation" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  return (
    <ClientAuthGate>
      <ClientPortal />
    </ClientAuthGate>
  );
}
