import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/experience")({
  component: () => <Navigate to="/account" />,
});
