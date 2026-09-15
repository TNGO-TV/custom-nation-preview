# Informational launch acceptance matrix

Status is pending unless accompanied by dated execution evidence. Existing Coming Soon checks are not full-site acceptance.

| Area | Required check | Evidence / current state |
| --- | --- | --- |
| Source/runtime | Remote main, exact integrated owner SHAs, current Worker version, generated config targets existing Worker and DB | Remote main verified in TASK-3-STATUS; runtime audit underway |
| Public routing | Home, brands, all seven exclusive pages, associated aliases, About, contact, SA–USA, news, privacy; unknown slug returns appropriate unavailable/404 | Pending full-site build |
| Brand inventory | Exactly seven homepage partners in specified order; nine associated brands on one page; correct links and logos | Task 2 + independent browser checks pending |
| Content correctness | Source-grounded copy, media/captions, no unapproved promises or prices; owner decisions explicitly resolved | Task 2 report pending |
| Draft privacy | Anonymous published API, HTML and JS contain no draft/private records; new draft and existing-record draft remain private | Task 1 + independent built Worker checks pending |
| Publish durability | Save → restart → reopen → publish → fresh public read without rebuild; unpublish hides record and does not resurrect fallback | Built local D1 required; real production staff acceptance also required |
| Concurrency | Two updates with same revision yield one success and one 409; attribution retained | Built Worker pending |
| API validation | Malformed/oversized payload, invalid media, unknown type/action rejected without mutation | Built Worker pending |
| Anonymous boundary | Operations redirects; private APIs 401; private source/data paths 404; spoofed/expired sessions rejected | Baseline and integrated checks required |
| Staff/auth | Existing Google callback, PKCE/state, signed session, verified allowlist, identity in Operations | Automated synthetic + real allowed/denied account acceptance |
| Logout/origin | POST-only logout, same-origin mutation, invalid/missing origin rejected, cookie cleared | Automated + real browser logout |
| Optional flows | Quote/configurator, client/accounting/email clearly unavailable; no false success or outbound tests | Public presentation change requested in TASK-3-STATUS |
| Layout/accessibility | 320/390/768/1440 widths on all informational pages; no overflow, keyboard menu/focus, meaningful alt text, film controls | Full built-runtime browser evidence required |
| Media/links | Internal links resolve, images load, film URLs usable; lazy-loaded media checked after scroll | Full browser route/asset audit required |
| Cache | Staff/private responses no-store; public publish reflected on fresh request and browser navigation without rebuild | Integrated API/browser tests pending |
| Build | Clean lockfile install, typecheck, lint, meaningful tests, Cloudflare build, generated-config dry run | Baseline underway; repeat after integration |
| Data safety | Existing schema inspected; migration additive; ignored restricted backup before production write; no private/synthetic seeding | Schema audit underway; no production writes |
| Rollback | Previous version retained, exact command, D1 preservation and recovery plan, source pushed | Document before deployment |
| Live acceptance | Full site ungated, production editor functional, real staff publication and mobile checked | Not yet launched |

## Rollback contract

Capture the current deployment again immediately before release. Roll back the Worker with `wrangler rollback <captured-version> --config .output/server/wrangler.json`; this does not revert D1 contents. Keep additive CMS tables and staff changes intact during application rollback. Do not drop tables or blindly restore an old database. A database restore requires a separately reviewed data-loss window and preservation of later writes. Use the verified Cloudflare-hosted Time Travel recovery path documented in TASK-3-RECOVERY.md, refreshing the bookmark before migrations. A separate full local D1 export requires explicit approval and has not run; never commit or serve private backups. Validate migration compatibility against a schema-only local database, then with isolated synthetic CMS records.

Cloudflare references: [Worker versions and storage state](https://developers.cloudflare.com/workers/versions-and-deployments/), [D1 export](https://developers.cloudflare.com/workers/wrangler/commands/d1/), [Worker rollback](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/).
