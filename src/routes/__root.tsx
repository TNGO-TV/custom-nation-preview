import { createRootRoute, HeadContent, notFound, Outlet, redirect, Scripts } from "@tanstack/react-router";
import { AuthProvider } from "@/lib/auth/provider";
import { PreviewHostBridge } from "@/components/preview-host-bridge";
import { COMING_SOON_ONLY, DEV_SHOW_SITE, PREVIEW_SITE, publicShouldNotFound, publicShouldRedirect } from "@/lib/coming-soon-gate";
import { jsonLdScript, organizationJsonLd } from "@/lib/seo";
import { loadStaffPreview } from "@/lib/staff-preview";
import appCss from "../styles.css?url";

const APP_NAME = "Custom Nation";

export const Route = createRootRoute({
  beforeLoad: async ({ location }) => {
    const staffPreview = await loadStaffPreview();
    const showSite = PREVIEW_SITE || DEV_SHOW_SITE || Boolean(staffPreview);
    if (publicShouldNotFound(location.pathname)) throw notFound();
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
    scripts: [jsonLdScript(organizationJsonLd())],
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
        {/* Store chat is hidden until the built-in two-way chat ships (Jonathan, 18 Oct 2026).
            The widget lives at public/assets/custom-nation-widget.js; re-add the script tag to show it:
            <script src="/assets/custom-nation-widget.js" data-accent="#ad322c" data-casing="#baae91"
              data-email="sales@customnation.co.za" data-phone="+27 68 637 3249" data-whatsapp="https://wa.me/27839224211" defer /> */}
      </body>
    </html>
  );
}
