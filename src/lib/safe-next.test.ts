import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { safeNext } from "./safe-next.ts";

describe("sign-in return path (25 Nov 2026)", () => {
  it("keeps same-site paths with query and anchor", () => {
    assert.equal(safeNext("/specials#build-mdt-acc-elite"), "/specials#build-mdt-acc-elite");
    assert.equal(safeNext("/usa?q=staccato#search"), "/usa?q=staccato#search");
    assert.equal(safeNext("/account/documents/abc"), "/account/documents/abc");
  });
  it("refuses other hosts, schemes, tricks and /account itself", () => {
    for (const bad of ["", "https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "evil.com", "/\tevil", "/account", "/account?next=/x", "/.//evil.com", "/./..//evil.com", "/a/../..//evil.com", null, undefined])
      assert.equal(safeNext(bad as string), "", String(bad));
  });
  it("quote forms open sign-in over the page instead of leaving it", () => {
    const auth = readFileSync(new URL("../components/client-auth.tsx", import.meta.url), "utf8");
    assert.match(auth, /export function SignInDialog/);
    assert.match(auth, /export function SignInLink/);
    assert.match(readFileSync(new URL("../routes/__root.tsx", import.meta.url), "utf8"), /<SignInDialog \/>/);
    for (const file of ["usa-link-form.tsx", "cpq-shell.tsx", "rifle-configurator.tsx"]) {
      const src = readFileSync(new URL(`../components/${file}`, import.meta.url), "utf8");
      assert.match(src, /<SignInLink/, file);
    }
  });
  it("/account has the site header and footer and opens on sign-in", () => {
    const route = readFileSync(new URL("../routes/account.tsx", import.meta.url), "utf8");
    assert.match(route, /<SiteHeader \/>/);
    assert.match(route, /<SiteFooter \/>/);
    assert.match(readFileSync(new URL("../components/client-auth.tsx", import.meta.url), "utf8"), /initialMode="login"/);
  });
});
