import { createRootRoute, HeadContent, Outlet, redirect, Scripts, useRouterState } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { COMING_SOON_ONLY, comingSoonShouldRedirect, isUnavailableLaunchPath } from "@/lib/coming-soon-gate";
import { loadPublishedContent } from "@/lib/published-content-loader";
import { LaunchUnavailable } from "@/components/launch-unavailable";
import appCss from "../styles.css?url";

const APP_NAME = "Custom Nation";

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    if (comingSoonShouldRedirect(location.pathname)) {
      throw redirect({ to: "/" });
    }
    return { publishedContent: COMING_SOON_ONLY || location.pathname.startsWith("/operations") || location.pathname.startsWith("/account") ? null : await loadPublishedContent() };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: APP_NAME },
      { name: "theme-color", content: "#f9f8f5" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss.includes("?") ? `${appCss}&direct` : `${appCss}?direct` },
      { rel: "manifest", href: "/__grok/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/__grok/icon-180.png" },
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  const path = useRouterState({ select: (state) => state.location.pathname });
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        {isUnavailableLaunchPath(path) ? (
          <LaunchUnavailable />
        ) : (
          <AuthProvider>
            <Outlet />
          </AuthProvider>
        )}
        <Scripts />
      </body>
    </html>
  );
}
