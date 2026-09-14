import { createFileRoute } from "@tanstack/react-router";
import { UsaBuyPage } from "@/components/usa-page";

export const Route = createFileRoute("/usa")({
  head: () => ({
    meta: [{ title: "SA → USA buying | Custom Nation" }],
  }),
  component: UsaBuyPage,
});
