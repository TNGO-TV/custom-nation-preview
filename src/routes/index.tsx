import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { AgeSplash } from "@/components/age-splash";
import { FullHome } from "@/components/full-home";
import { PUBLIC_BRAND_LINE, PUBLIC_HEADLINE, PublicHome } from "@/components/public-home";
import { readAgeGate, rememberAgeGate } from "@/lib/age-gate";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { useComingSoon } from "@/lib/use-coming-soon";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/")({
  loader: async () => ({ entered: await readAgeGate() }),
  head: ({ matches }) => {
    const publicHome = COMING_SOON_ONLY && !matches[0]?.context.staffPreview;
    return pageHead(
      publicHome ? PUBLIC_HEADLINE : "Custom Nation — Built on excellence.",
      publicHome
        ? PUBLIC_BRAND_LINE
        : "Custom Nation. Built on excellence. Exclusive manufacturers in South Africa. Build a rifle.",
      "/",
      { index: !COMING_SOON_ONLY },
    );
  },
  component: Home,
});

function Home() {
  const comingSoon = useComingSoon();
  const { entered: enteredOnServer } = Route.useLoaderData();
  const [entered, setEntered] = useState(enteredOnServer);
  if (!entered) {
    return (
      <AgeSplash
        onEnter={() => {
          rememberAgeGate();
          setEntered(true);
        }}
      />
    );
  }
  return comingSoon ? <PublicHome /> : <FullHome />;
}
