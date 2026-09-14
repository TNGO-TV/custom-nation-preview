# Cloudflare release — 15 September 2026

The owner explicitly selected the existing Custom Nation Cloudflare website for the recovered preview design. This supersedes the earlier instruction to wait for an App Builder import. No new hosting project is created.

## Destination and rollback

- Worker: `custom-nation`
- URL: https://custom-nation.zenas-capetown.workers.dev
- Account: `d7000a5708fdeb67be6e21ee40e9105e`
- Existing database binding: `DB`, `custom-nation-d1`, `479d4c1b-432b-4491-ac74-c78428e83401`
- Previous active version: `a1132910-3987-4023-bfcc-b41d4266ee23` (100% traffic, verified before replacement)
- Source: https://github.com/zenascapetown-code/custom-nation-preview
- Review: https://github.com/zenascapetown-code/custom-nation-preview/pull/1

Build uses Nitro `cloudflare_module`. `wrangler.jsonc` selects the existing Worker and database; Nitro generates `.output/server/wrangler.json` with the complete asset binding. Deploy with `npm run deploy` after `npm run verify` and `npm run deploy:check`. Runtime secrets and dashboard variables are preserved. No migrations, customer-record changes, email sends, domain changes or quote processing are part of deployment.

Rollback command: `npx wrangler rollback a1132910-3987-4023-bfcc-b41d4266ee23 --config .output/server/wrangler.json`.

## Checks and fixes

- Clean `npm ci --ignore-scripts` succeeds with the repaired lockfile.
- TypeScript, tests and Cloudflare production build pass.
- Ten focused staff-access tests include malformed path handling, signed sessions, verified allowlist identity, CSRF, private-file denial, callback state and the existing Google redirect.
- ESLint passes with inherited warnings in the client/quote preview modules; the empty catch error is fixed. No broad reformat or unrelated quote implementation changes.
- Production dependency audit reports zero known vulnerabilities.
- Cloudflare deployment dry run succeeds: 233 static files and approximately 317 kB compressed Worker code.
- Chromium checks on the built Cloudflare runtime at 320, 390, 768 and 1440 pixels: no horizontal overflow, broken images or JavaScript page errors.
- Local Worker HTTP checks confirm homepage/privacy 200, protected Operations redirect, anonymous CMS 401 and private files 404.
- Seven exclusive partners and nine associated brands remain in source; the Coming Soon gate remains enabled.

## Google staff sign-in

Cloudflare access was renewed using browser device authorization. The existing Worker already has `AUTH_SECRET`, `CUSTOM_NATION_ADMIN_EMAILS`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Secret values were not downloaded or committed.

Before replacement, the live sign-in route generated `https://custom-nation.zenas-capetown.workers.dev/auth/callback`. The new build explicitly preserves that callback using `CUSTOM_NATION_GOOGLE_CALLBACK_PATH=/auth/callback`; both the old sign-in bookmark and the new `/auth/staff` entry work with the same configuration. A real allowed/denied Google account session still needs owner acceptance testing; automated tests use synthetic identity responses.

## Remaining full-launch work

This release publishes the recovered **Coming Soon page and protected staff entry**. It does not activate the full brand site or claim production editing is ready. The original CMS still writes development files; production content/account API requests fail explicitly after authentication until durable persistence is connected. The existing D1 data is preserved, not automatically converted to the newer app's unrelated JSON schema.

The separate quote/accounting/email implementation owner remains responsible for those integrations. Complete content approval, persistent production editing and staff acceptance testing before removing the Coming Soon gate. The existing public `customnation.co.za` domain is not switched by this release.

## Published result

Published successfully to the existing Worker. Version: `6299d2d8-27c1-451a-a9bb-8a55cac5f336`. Exact deployed source commit: `fadee083622caca1f724a8cd20263618f71491fb`.

Live HTTP verification passed: homepage and privacy 200; staff entry 200; Operations redirects to sign-in; Google authorization uses the existing `/auth/callback`; anonymous content API 401; private files 404; gated brand routes redirect to the homepage. The homepage contains the recovered latest design.

The final complete test suite passed **257 tests**, with four platform-document-only tests skipped and zero failures. All ten focused staff-access tests pass. ESLint has zero errors and 15 inherited warnings. No live email/quote sends or real Google account acceptance test were performed.

The live mobile Chromium check also passed: HTTP 200, no overflow, no broken images and no JavaScript page errors.

Companion receipt: `CLOUDFLARE-RELEASE-20260915.json`. Evidence is saved under `/srv/ammosync/workspaces/custom-nation/outputs/cloudflare-release-20260915/`, including build/test/lint/audit logs, local responsive browser results, live HTTP checks, live mobile screenshot and previous deployment versions.

References: [Nitro Cloudflare deployment](https://nitro.build/deploy/providers/cloudflare), [Cloudflare Worker best practices](https://developers.cloudflare.com/workers/best-practices/workers-best-practices/).
