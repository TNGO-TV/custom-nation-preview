import { createRootRoute, HeadContent, Outlet, redirect, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { comingSoonShouldRedirect } from "@/lib/coming-soon-gate";
import { loadPublishedContent } from "@/lib/published-content-loader";
import { loadStaffPreview } from "@/lib/staff-preview";
import appCss from "../styles.css?url";

const APP_NAME = "Custom Nation";

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const staffPreview = await loadStaffPreview();
    if (comingSoonShouldRedirect(location.pathname, staffPreview)) {
      throw redirect({ to: "/" });
    }
    if (location.pathname.startsWith("/operations") || location.pathname.startsWith("/account")) {
      return { staffPreview, publishedContent: null };
    }
    return { staffPreview, publishedContent: await loadPublishedContent() };
  },
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: APP_NAME },
      { name: "theme-color", content: "#0a0a0a" },
      { name: "application-name", content: APP_NAME },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", href: "/images/custom-nation-logo.png" },
      { rel: "apple-touch-icon", href: "/images/custom-nation-logo.png" },
      { rel: "stylesheet", href: appCss.includes("?") ? `${appCss}&direct` : `${appCss}?direct` },
    ],
  }),
  component: RootDocument,
});

function RootDocument() {
  return (
    <html lang="en-ZA" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <PreviewHostBridge />
        <AuthProvider>
          <Outlet />
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
