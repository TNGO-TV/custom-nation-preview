import assert from "node:assert/strict";
import { test } from "node:test";
import { seal, staffUser } from "../../scripts/staff-access.mjs";
import { COMING_SOON_ONLY, comingSoonShouldRedirect } from "./coming-soon-gate.ts";

const secret = "local-preview-test-secret-32-characters";
const env = { AUTH_SECRET: secret, CUSTOM_NATION_PUBLIC_ORIGIN: "https://customnation.co.za", CUSTOM_NATION_ADMIN_EMAILS: "staff@example.invalid" };
const now = Math.floor(Date.now() / 1000);
const session = (email: string, exp = now + 3600) => seal({ sub: "test", email, exp }, "staff", secret);

for (const [name, token, allowed] of [
  ["anonymous", "", false],
  ["valid staff", session("staff@example.invalid"), true],
  ["expired staff", session("staff@example.invalid", now - 60), false],
  ["non-staff", session("client@example.invalid"), false],
  ["tampered session", session("staff@example.invalid") + "x", false],
] as const) {
  test(`${name}: staff preview access follows signed session`, () => {
    assert.equal(COMING_SOON_ONLY, true);
    const request = new Request("https://customnation.co.za/news?preview=true", { headers: { cookie: `cn_staff_session=${token}` } });
    const preview = Boolean(staffUser(request, env));
    assert.equal(preview, allowed);
    assert.equal(comingSoonShouldRedirect("/news", preview), false);
    for (const path of ["/about", "/contact", "/enquiries"]) {
      assert.equal(comingSoonShouldRedirect(path, preview), !allowed);
    }
  });
}
