import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/associated-brands")({
  beforeLoad: () => {
    throw redirect({ to: "/brands/associated" });
  },
});
