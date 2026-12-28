import { createRootRoute, HeadContent, notFound, Outlet, redirect, Scripts } from "@tanstack/react-router";
import { SignInDialog } from "@/components/client-auth";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { isPrivatePage, SiteChat } from "@/components/site-chat";
import { COMING_SOON_ONLY, DEV_SHOW_SITE, PREVIEW_SITE, publicShouldNotFound, publicShouldRedirect } from "@/lib/coming-soon-gate";
import { loadStaffPreview } from "@/lib/staff-preview";
import appCss from "../styles.css?url";

const APP_NAME = "Custom Nation";

export const Route = createRootRoute({
  beforeLoad: async ({ location, preload }) => {
    // Removing a script tag cannot stop code already running in a public
    // document. Navigate before mounting private views or loading their data.
    if (!preload && isPrivatePage(location.pathname) && typeof document !== "undefined"
      && document.querySelector("script[data-bot-key]")) {
      throw redirect({ href: location.href, reloadDocument: true });
    }
    const staffPreview = await loadStaffPreview();
    const showSite = PREVIEW_SITE || DEV_SHOW_SITE || Boolean(staffPreview);
    if (publicShouldNotFound(location.pathname, Boolean(staffPreview))) throw notFound();
    if (publicShouldRedirect(location.pathname, showSite)) {
      throw redirect({
        to: "/",
        statusCode: 307,
        headers: { "x-robots-tag": "noindex, nofollow" },
      });
    }
    // The Coming Soon wall does not render catalogue, news, or hotspot data.
    // Keep that work out of the first response and out of the browser download.
    if (
      location.pathname.startsWith("/operations") ||
      location.pathname.startsWith("/account") ||
      (COMING_SOON_ONLY && !showSite)
    ) {
      return { staffPreview, publishedContent: null };
    }
    const { loadPublishedContent } = await import("@/lib/published-content-loader");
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
      { rel: "icon", href: "/favicon.ico", sizes: "48x48" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", href: "/images/custom-nation-precision-rifle-works.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
      { rel: "manifest", href: "/site.webmanifest" },
      {
        rel: "preload",
        href: "/fonts/figma/barlow-condensed-600.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: "/fonts/figma/inter-400.woff2",
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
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
        <Outlet />
        {/* Quote forms open sign-in here, over the page, so nothing the client chose is lost. */}
        <SignInDialog />
        <Scripts />
        <SiteChat />
      </body>
    </html>
  );
}
