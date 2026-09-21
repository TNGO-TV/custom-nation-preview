import { createServerFn } from "@tanstack/react-start";

/** Verify the existing signed staff session on every navigation. Never trust URL flags. */
const checkStaffPreview = createServerFn({ method: "GET" }).handler(async () => {
  const { getRequest } = await import("@tanstack/react-start/server");
  const { staffUser } = await import("../../scripts/staff-access.mjs");
  const { staffEnvironment } = await import("../../server/staff-env");
  return Boolean(staffUser(getRequest(), staffEnvironment()));
});

export async function loadStaffPreview() {
  try {
    return await checkStaffPreview();
  } catch {
    // Anonymous server-function requests are gated while Coming Soon is on.
    return false;
  }
}
