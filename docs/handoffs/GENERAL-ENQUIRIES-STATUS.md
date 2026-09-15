# General enquiries — ready for Task 3 integration

The owner accepted a general contact form, secure storage, staff inbox and status tracking while the other three tasks continue. Branch: `codex/general-enquiries`; working copy: `/srv/ammosync/workspaces/custom-nation/work/general-enquiries`.

## Implemented

- `/enquiries`: responsive general contact form with name, email, optional phone, subject, message and processing acknowledgement. Shows a receipt only after successful storage. Retrying the same submission does not create another record.
- `/operations/enquiries`: inbox protected by the existing Google staff session and current allowlist. Staff can read messages, filter and paginate, and mark New, In progress or Closed. A saved status survives reload.
- `/api/enquiries`: public POST only, JSON and payload validation, same-origin protection, honeypot and atomic five-per-hour IP-bucket limit. Raw IP addresses are never stored; buckets use keyed hashes and expire.
- `/api/staff/enquiries`: authenticated GET/PATCH, same-origin writes, optimistic revisions and atomic staff-attributed status history. No public record-reading endpoint.
- HTML uses a nonce-based content security policy, no-store responses and safe text rendering. Submitted text cannot become executable markup in the inbox. No contact/message contents are logged in storage errors.

There is no SKU catalogue, pricing, quotation, order, automated email or payment flow. No production records, migrations, external messages or deployments were touched by this task.

## Integration contract — no overlapping implementation files

New files only: `scripts/general-enquiries*`, `server/middleware/00-general-enquiries.ts`, `migrations/enquiries/0001_general_enquiries.sql` and this report. Existing Task 1/2 routes, CMS code, styles, auth helpers and package dependencies are unchanged.

The `00-` middleware deliberately runs before the broader API gate. It handles only the four exact routes above. Every staff route reuses `accessResponse`/`staffUser`; the only new public API permission is POST to `/api/enquiries`. Keep this ordering when integrating with Task 1's CMS middleware and verify it in the built Worker. It reads existing request-scoped Cloudflare bindings from `event.req.runtime.cloudflare.env`.

The staff inbox and form are standalone server-rendered pages, so they remain independent of Coming Soon and the CMS React providers. Task 3/presentation owners should add a public contact link to `/enquiries` and a staff-only navigation link to `/operations/enquiries`. They do not currently appear automatically in the existing menus.

Task 2 has reported branch `codex/launch-content` ready at `16e511f`; these new files do not overlap that change. Task 3 remains sole deployment owner and should integrate this branch alongside the three-task release. There is no default-branch merge approval for this addition.

## Storage and rollout

Additive tables: `cn_general_enquiries`, `cn_general_enquiry_events`, `cn_general_enquiry_limits`. No existing table is changed and no seed/customer import is required. Table names are distinct from Task 1's `cn_editorial_*` tables.

After Task 3's approved backup and schema review, apply this exact file explicitly to the existing database:

```bash
npx wrangler d1 execute DB --remote --config .output/server/wrangler.json --file migrations/enquiries/0001_general_enquiries.sql
```

Do not run migrations during build. Existing `AUTH_SECRET`, `CUSTOM_NATION_ADMIN_EMAILS`, `CUSTOM_NATION_PUBLIC_ORIGIN` and Google staff authentication are reused. No new external service credentials are required. Follow the existing secret-setting process; never copy the synthetic test secret into production.

If the tables/binding/config are missing, submissions return 503 and the form retains the visitor's input; no false receipt is shown. The schema should therefore be applied before exposing the new contact link. For rollback, restore the prior Worker version and retain the additive tables/data; do not drop received messages.

## Verification

- Clean locked dependency install and production Cloudflare build pass.
- TypeScript and lint on all new implementation/test files pass with no errors or warnings.
- Full suite: **266 tests passed, four platform-document-only tests skipped, zero failures**.
- Nine enquiry tests use real isolated D1 storage: persistence across a new Worker instance; idempotent retries; input/origin/anonymous denial; concurrent stale-write protection and staff attribution; concurrent rate limiting; private projection and bounded pagination; missing-storage error behavior.
- Built-Worker Chromium acceptance: form at 320, 390, 768 and 1440px has no overflow/broken images; synthetic submission returns 201 and a receipt; anonymous inbox request returns 401; staff can save a status and see it after reload; HTML-shaped message remains literal text. No JavaScript page errors.
- Browser test `scripts/general-enquiries-browser.mjs` refuses non-loopback hosts to avoid accidental live synthetic submissions.

Local evidence is in `.local-data/enquiry-evidence/` (screenshots and browser JSON) and `/srv/ammosync/workspaces/custom-nation/outputs/general-enquiries-20260915/` (logs and copied evidence). Fixtures are synthetic and excluded from Git.

To reproduce locally after building and applying the schema with `--local`, run Wrangler on `127.0.0.1:18976` using `CUSTOM_NATION_PUBLIC_ORIGIN=http://127.0.0.1:18976`, `CUSTOM_NATION_ADMIN_EMAILS=staff@example.com` and test-only `AUTH_SECRET=local-test-only-enquiries-secret-1234567890`. Then run `node scripts/general-enquiries-browser.mjs`. Stop the preview after testing. The test settings are not production credentials.

## Remaining release work

Task 3 must integrate the tested commit, apply the additive migration through the existing release process, add navigation links, and verify the combined built/live Worker. Production staff acceptance must use a real allowed account, not a forged test session. The enquiry form and inbox are **implemented and tested locally, not deployed yet**.

Reference: [Cloudflare D1 database API and atomic batches](https://developers.cloudflare.com/d1/worker-api/d1-database/).
