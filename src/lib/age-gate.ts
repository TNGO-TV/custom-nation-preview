import { createIsomorphicFn } from "@tanstack/react-start";

export const AGE_GATE_COOKIE = "cn-enter-site";

export function ageGateChosen() {
  if (typeof document === "undefined") return false;
  return document.cookie.split(/;\s*/).includes(`${AGE_GATE_COOKIE}=1`);
}

export function rememberAgeGate() {
  document.cookie = `${AGE_GATE_COOKIE}=1; Path=/; SameSite=Lax`;
}

/** Session cookie. The browser drops it when the session ends. */
export const readAgeGate = createIsomorphicFn()
  .server(async () => {
    const { getCookie } = await import("@tanstack/react-start/server");
    return getCookie(AGE_GATE_COOKIE) === "1";
  })
  .client(() => ageGateChosen());
