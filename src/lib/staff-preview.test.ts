import assert from "node:assert/strict";
import { test } from "node:test";
import { seal, staffUser } from "../../scripts/staff-access.mjs";
import { COMING_SOON_ONLY, publicShouldRedirect } from "./coming-soon-gate.ts";

const secret = "local-preview-test-secret-32-characters";
const env = { AUTH_SECRET: secret, CUSTOM_NATION_PUBLIC_ORIGIN: "https://customnation.co.za", CUSTOM_NATION_ADMIN_EMAILS: "staff@example.invalid" };
const now = Math.floor(Date.now() / 1000);
const session = (email: string, exp = now + 3600) => seal({ sub: "test", email, exp }, "staff", secret);

const PUBLIC_PATHS = ["/news", "/about", "/contact", "/brands", "/customise", "/usa", "/specials"];
const HIDDEN_PATHS = ["/suppressors", "/optics", "/get-triggered", "/sale", "/calculator", "/experience", "/collection", "/collection/a-rifle"];

for (const [name, token, allowed] of [
  ["anonymous", "", false],
  ["valid staff", session("staff@example.invalid"), true],
  ["expired staff", session("staff@example.invalid", now - 60), false],
  ["non-staff", session("client@example.invalid"), false],
  ["tampered session", session("staff@example.invalid") + "x", false],
] as const) {
  test(`${name}: staff preview access follows signed session`, () => {
    assert.equal(COMING_SOON_ONLY, false);
    const request = new Request("https://customnation.co.za/news?preview=true", { headers: { cookie: `cn_staff_session=${token}` } });
    const preview = Boolean(staffUser(request, env));
    assert.equal(preview, allowed);
    assert.equal(publicShouldRedirect("/", preview), false);
    // The wall is off (site live since 19 Oct 2026): public pages are served with or without a staff session.
    for (const path of PUBLIC_PATHS) {
      assert.equal(publicShouldRedirect(path, preview), false);
    }
    for (const path of HIDDEN_PATHS) {
      assert.equal(publicShouldRedirect(path, preview), false);
    }
  });
}
