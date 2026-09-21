# Quote infrastructure audit — 21 September 2026

**Not ready for a complete customer workflow.** Live TEST request `dc5e4c05-bc18-4692-a951-2ad726cbaae5` reached Ops, confirmed by Jonathan's screenshot. No email/QBO submission was sent.

Local tests found lost concurrent quotes (8 acknowledged, 2 retained), wrong QBO estimate amounts (R1,234.50 stored versus R0 outgoing), non-delivering Send quotation, non-opening Accept and open journey, staff-only client portal, missing client actions and insufficient validation. QBO secret bindings exist; live connection/environment remain unverified. Live D1 metadata access was denied by the available token.

See `docs/infrastructure-audit-2026-09-21/README.md` and its saved test results for evidence, limitations and repair order. Reproduction scripts are loopback-only/offline. This is an audit milestone; no app code or live deployment was changed. One labelled live TEST request remains. Public Coming Soon stays ON.

Owner clarified a hard requirement: clients must sign in and verify identity before submitting quotes. The current API accepts anonymous submissions, confirmed by this audit; enforce verified server-side client identity before reopening quote intake.

Owner's next requirement: configurator SKUs must map to verified QuickBooks items. Keep cosmetic cleanup paused until workflow blockers are repaired and the complete test passes.

---

# Ops Website staff preview — 21 September 2026

The owner needs the Website link inside Ops to open the full site while public Coming Soon stays ON.

The root route now verifies the existing signed staff session server-side before choosing the Coming Soon view. Staff see FullHome, full navigation and can visit gated pages including enquiries. Invalid, expired, non-staff and anonymous sessions retain the public gate. No query-string flag grants access. Ops → Website uses a full navigation to refresh session state. Account and QBO controls are unchanged.

Validation: production build and active-site typecheck passed (excluding the previously documented archived-route errors); 53 existing targeted tests passed. Added session/gate coverage for valid staff, expired, tampered, non-staff and anonymous sessions. Local Playwright with a dummy signed session passed Ops → Website, homepage, News navigation/reload, Contact, Enquiries, and logout-to-Coming-Soon checks. Anonymous URL flag bypass was rejected. No real staff credentials were used. Live authenticated verification still depends on the owner's signed-in session.

PR #13 merged at `3d8a293`. Deployed Worker `aa4d6d85-4be8-4727-afc9-7eb835349e0f`. Live anonymous checks passed: homepage and `?preview=true` show Coming Soon; news/contact/enquiries redirect; workspace API returns 401. Public COMING_SOON_ONLY remains true. Staff flow passed local browser testing; the owner can now verify it using their live Ops session.

---

# Coming Soon restored — 21 September 2026

Jonathan requested “Turn off public site” while collecting a list of walkthrough changes. COMING_SOON_ONLY is true again. The existing preview-route allowlist is unchanged; this restores the previous Coming Soon mode, not a blanket shutdown of every URL.

Deployed from the live tree on top of Ops Settings/QBO fix 47ce880. Worker version: `4351ad35-9a99-4dc4-a904-be6d0b970fbe`.

Build and all 53 targeted gate/auth/brand/USA tests passed. Live checks: homepage shows Coming Soon (200); news/contact redirect (307); anonymous published-content API is gated (503); Operations requires sign-in (303); anonymous workspace API returns 401. Staff/QBO code, tokens, brand imagery and account protections were not changed.

Owner will provide the requested change list later. No further implementation started.

---

# Public client opening — 21 September 2026

Jonathan explicitly requested: “please make the site completely open, I want to walk through as a client”. This supersedes the previous Coming Soon hold for this release.

- COMING_SOON_ONLY is false. FullHome, full navigation and public pages are enabled.
- Staff and client authentication remain unchanged. No QBO connection or data changes were made.
- Production build and 53 targeted release/brand/USA/auth tests passed. Previously recorded unrelated archived-route type errors and social-preview test failures remain.
- Owner reported a missing “workbooks” panel during preparation. Staff workspace tabs and QuickBooks Settings controls remain in source. Anonymous live checks: Operations redirects to sign-in, staff workspace/session APIs return 401, public quote catalogue returns 200. Exact missing panel/page still needs identification; authenticated panel behavior has not been verified.
- PR #11 merged at `db775e02f1d1c966cde8404eab7d635e59cbfd7d`. Deployed Worker `6587119b-d9b6-4a9d-9149-ffe5653c5919` from the live recover tree.
- Live checks passed: FullHome replaces Coming Soon; about, contact, news, experience, enquiries, brands, customise, USA, specials and published-content API return 200. Operations redirects to staff login and anonymous workspace API returns 401. Account entry returns 200; authenticated client/backend workflows remain unverified.

---

# Checkpoint — live house image cleanup — 21 September 2026

Jonathan authorized going ahead and merging PR #10 in the current task. Coming Soon remains ON; release, QBO and Specials were not authorized.

## Result

In the live `custom-nation-preview` tree, `brand-sales.ts` now uses the existing approved A30 destination for the HST hero and removes the mislabelled field photo from its gallery. ARC's Coup de Grâce 3D image tile is removed. VOERE's crop tiles and crop gallery images are removed; the four Action Days photographs remain. No new imagery was invented. The vinext tree and hermes-cn were not changed.

## Checks

- Production build and Wrangler deployment dry run passed.
- Local rendered homepage still says Coming Soon. HST, ARC and VOERE pages show the intended images; `/customise` renders.
- All 81 library tests passed, including house pages and auth/gate tests.
- Script suite: 222 passed, 2 failed, 4 skipped. The two failures are existing social-preview expectations in `scripts/grok-pwa-plugin.test.mjs`; those files are unchanged by this PR.
- Full typecheck reports three existing route-type errors in `src/archive/associated-brands`. A temporary check excluding that archive passed. No TypeScript configuration was changed.
- Known handover residual: Warrior G7 still exists in shared catalogue metadata; this image-only completion does not claim to remove it from all page source.

## Final deployment and merge receipt

Jonathan renewed confirmation after the initial approval blocks. PR #10 merged into `recover/launch-now-20260915-evening` at `e65d7b6d98a351d2a297e2500516f887cf6f45a0`. The live VPS checkout is now on that recover branch.

The rebuilt merged source was deployed from this live tree with `--keep-vars` on 21 September 2026 SAST. Worker version: `f682d80f-6dea-4fe9-9fcc-0eef547e9b90`.

Live HTTP checks passed: homepage says Coming Soon; all eight exclusive brand houses and `/customise` return 200; associated, Warrior and Lone Peak house routes return 404. HST uses A30 without the old field shot; ARC has no CdG 3D tile; VOERE uses its four Action Days photographs without the crop images. Every rendered image URL on the three changed houses returned 200.

Coming Soon remains ON. No RELEASE, QBO or Specials work was performed. Milestone complete; stop here.

---

# Checkpoint — CN M16: FullHome house cleanup

Updated 19 September 2026.

## LIVE pointer

- Repo: `zenascapetown-code/custom-nation-preview`
- Branch for this work: `cursor/fullhome-house-cleanup-1d33` → `recover/launch-now-20260915-evening`
- VPS (CoS deploys later): `/srv/ammosync/workspaces/custom-nation/work/launch-now`
- Domain: customnation.co.za
- See **AGENTS.md** for locked rules.

## What changed

Homepage only. `/customise` and `/brands` houses were left alone.

1. **News** — one `news-home` band. BKFC-level hierarchy, not a clone: full-width 16:9 featured visual with cream type on an ink shade, then two equal supporting frames. Ops-wired `usePublishedContent().articles.slice(0, 3)` stays. Public `/news` stays gated.
2. **Photos** — fixed `16 / 10` wells on houses, specials and news thumbs; featured news is `16 / 9`; builder is `3 / 2`. Field JPEGs cover; PNG/SVG marks and cutouts contain. Missing files fall back to the mark or an empty cream well so the grid does not collapse.
3. **House energy** — cream / ink / red. Brand tiles are photo + origin + name. News is not a white WordPress card.

Hero is unchanged. `COMING_SOON_ONLY` is still `true`.

## Honest assets

Same class of problem as the configurator:

- HST news thumb is the A30 catalogue PNG, not a field still.
- MDT home tile is the SVG wordmark — no media kit on this tree.
- IBI strip uses the wide Deuce banner.
- Hardy / VOERE / HST mapped lead JPEGs are not in this GitHub checkout (`hardy-rifle-hybrid-hero-custom-nation.jpg`, `voere-action-days-custom-nation.jpg`, `hst-field-hero-custom-nation.jpg`). The well stays; the mark shows if the JPEG 404s.

## Gate

`COMING_SOON_ONLY = true`. This milestone did not touch the flag.

**To reveal FullHome publicly: flip `COMING_SOON_ONLY` to false — CoS/Jonathan only.**

## STOP

Draft PR only. Do not merge, deploy, or flip the gate.
