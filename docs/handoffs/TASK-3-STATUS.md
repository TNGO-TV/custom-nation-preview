# Task 3 — integrated release status

Updated 2026-09-15. **Owner-directed gated release.** The owner explicitly instructed: “Publish but keep everything behind the coming soon”. Publish the integrated services with Coming Soon enabled. The full pages, anonymous publication transports and public enquiry form/submission stay closed; staff CMS and inbox remain protected. This is not a full public launch.

## Exact integrated owners

- CMS implementation `8442c87a8d51b43e7570a486e11766bd88ff92ec`; handoff tip `c11c7d704d02ebaeceb11b4ccc2a61cb76686de6`.
- Content implementation `2a202bbc66a775824f6680e2b9ab851376c745dc`; handoff tip `16e511f617e50f186e2075f2a15b0b3b4be7c32d`.
- General enquiries `49650b2e39da442c6f00efb821ece033d2ea6874`, explicitly added by the owner during Task 3.
- All three tips verified against the existing private GitHub repository. Integrated on `codex/launch-release`; no main merge. Remote main baseline remains `d51669335d5b669ea34d08d1d9143744734ac805`.

## Integration changes

Resolved navigation and SA–USA conflicts by retaining reviewed copy/accessibility markup and request-scoped CMS publication hooks. Associated brand redirects use the durable route loader. No static fallback is reintroduced after unpublish.

Unconnected `/customise`, `/account`, `/account/documents/*` and `/experience` render a clear unavailable page without mounting client forms or their API calls. Newsletter signup shows an unavailable notice. The inherited ordering explainer is replaced by service status. Underlying quote/configurator/accounting/email implementations remain with their owners; see `QUOTE-INTEGRATION-STATUS.md`.

Added working full-site contact/navigation links to `/enquiries` (hidden from Coming Soon) and staff-only desktop/mobile links to `/operations/enquiries`. Standalone server pages use real navigation. Enquiry middleware remains ahead of the general API gate and shares bounded rejected-body draining with the CMS boundary.

## Passed integrated validation

- Clean locked install; dependencies unchanged by owners. Production dependency audit: zero vulnerabilities.
- TypeScript; lint (zero errors, 15 inherited warnings); **278 tests pass, four platform-document tests skip**.
- Full-site Cloudflare build and **15 CMS built-Worker checks**, including actual local browser editing, save/restart/reopen/publish without rebuild, draft privacy, unpublish, concurrency, attribution and fail-closed behavior.
- **149 full-site browser checks:** 60 route/viewport cases at 320/390/768/1440, plus 89 internal links. Exact seven-logo order; nine associated anchors; no overflow, broken images, missing alt attributes or page JavaScript errors.
- **37 HTTP routing/security checks** and **11 local signed-session/logout/origin checks**, including reused connections with the integrated body-draining fix.
- Enquiry browser: four viewport sizes; synthetic storage receipt; protected inbox status save/reload; HTML-shaped messages remain literal text; no JavaScript errors.
- Six availability/navigation checks: unconnected forms never mount, no client API calls, contact link reaches the form, mobile staff link reaches the inbox.
- Both additive migrations pass schema-only SQLite compatibility against all 14 existing table definitions (including Cloudflare's internal table). Five new tables total. CMS audit failure rolls back its parent update.

Evidence: `.local-data/release-evidence/`; enquiry browser evidence `.local-data/enquiry-evidence/`. Full-preview build preserved in `.local-data/full-preview-output/`. All these paths are ignored and contain synthetic local fixtures only; no production records were imported. The full-site flag was changed only for local builds and restored to true. Final gate-on build, dry run, typecheck/lint and 278 tests also pass. Gate-specific local acceptance: 42 HTTP checks, 11 signed-session checks and six protected-publication/enquiry-gate checks. Anonymous JSON and framework RPC are blocked; signed staff can review publication. The enquiry form and POST are closed while the gate is on.

An initial browser assertion confused the service's “Coming soon” text with the site-wide gate. It now targets the actual gate element; the corrected final run passes. Initial baseline Wrangler reused-socket failures are retained as diagnostic evidence; integrated server-side draining fixes the same cases without weakening auth.

## Recovery and release boundaries

**Deployed successfully at 2026-09-15 00:53:43 UTC.** Worker `custom-nation`, version `4cb79994-1c7e-475c-a028-2f9fd45de24e`, receives 100% traffic. Exact application source: `1aee238875aa42b94dcd2285e9e4b8b7d6408c82`, pushed on `codex/launch-release`. Coming Soon remains enabled.

Both production migrations applied successfully: two CMS tables and three enquiry tables, with audit triggers/indexes. All 14 existing table definitions remain unchanged. No customer imports, seeds or live synthetic submissions ran. Cloudflare-hosted recovery bookmark was captured before migration; see `TASK-3-RECOVERY.md`.

Post-deployment verification passed **42 read-only live HTTP checks and 24 live browser checks**. Deployment listing confirms the version at 100% traffic. Receipt: `../CLOUDFLARE-GATED-RELEASE-20260915.md`. No full public launch is claimed.

Keep the existing D1, Google callback, secrets and dashboard variables. Use only schema migrations, no seeds/customer imports. Retain old Worker version and all additive tables on rollback. No DNS cutover, external emails, live quote transactions or live synthetic enquiry submissions.

## Owner direction and future acceptance

The owner approved publishing only with Coming Soon retained. No instruction to open the full website was given. Real allowed/denied Google account acceptance and production editor save/publish/unpublish remain outstanding and are not claimed by synthetic local tests. Use `STAFF-ACCEPTANCE-GATED.md` for the real-account acceptance procedure; passwords, cookies and codes stay out of chat. Clearly distinguish the protected-services release from the later full informational launch.

Workflow: zero helpers; reused both worktrees' completed commits and original source. Exact model/cache token totals are unavailable and were not estimated. Revalidation followed integration changes, new enquiry scope or diagnosed test failures only.
