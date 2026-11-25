import { createIsomorphicFn } from "@tanstack/react-start";

/**
 * Verify the signed staff session.
 * The server reads the httpOnly cookie. The browser asks GET /api/staff/session
 * on each client navigation, so a staff user keeps the Coming Soon bypass on
 * every deep link. Public visitors get 401 and stay on the wall. This is not
 * a /_serverFn call.
 */
export const loadStaffPreview = createIsomorphicFn()
  .server(async () => {
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const { staffUser } = await import("../../scripts/staff-access.mjs");
      let env: Record<string, string | undefined>;
      try {
        const { staffEnvironment } = await import("../../server/staff-env");
        env = staffEnvironment();
      } catch (error) {
        // Vite dev SSR has no cloudflare:workers module; the dev server reads the same keys from process.env.
        if (!import.meta.env.DEV) throw error;
        env = process.env;
      }
      return Boolean(staffUser(getRequest(), env));
    } catch {
      return false;
    }
  })
  .client(async () => {
    try {
      const response = await fetch("/api/staff/session", {
        credentials: "same-origin",
        headers: { accept: "application/json" },
      });
      return response.ok;
    } catch {
      return false;
    }
  });
