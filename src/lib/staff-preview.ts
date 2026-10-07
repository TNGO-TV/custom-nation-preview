import { createIsomorphicFn } from "@tanstack/react-start";

/** Verify the existing signed staff session on the server. Public clients never call /_serverFn. */
export const loadStaffPreview = createIsomorphicFn()
  .server(async () => {
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const { staffUser } = await import("../../scripts/staff-access.mjs");
      const { staffEnvironment } = await import("../../server/staff-env");
      return Boolean(staffUser(getRequest(), staffEnvironment()));
    } catch {
      return false;
    }
  })
  .client(() => false);
