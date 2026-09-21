# CN quote infrastructure audit — 21 September 2026

**Verdict: not ready for a complete customer quote workflow.** Do not treat the visible buttons or Connected badge as proof of delivery. This milestone tests the existing implementation; it does not claim the defects below are repaired.

## Live evidence

- Worker under test: `aa4d6d85-4be8-4727-afc9-7eb835349e0f`; source at `cd30339`.
- Coming Soon stays ON. Staff Website preview remains available.
- With owner authorization, submitted one labelled **TEST CN infrastructure audit — DO NOT FULFIL** request for `sales@customnation.co.za`, with no real products and a zero-value test line. The API returned HTTP 200 and ID `dc5e4c05-bc18-4692-a951-2ad726cbaae5`.
- The owner confirmed arrival and supplied a screenshot showing that request in Ops → Quote requests, status **new**. This proves request intake and staff visibility; it does not prove email delivery.
- QBO client ID, client secret, redirect URI, environment and auth-secret bindings are present. Values were not printed. QBO environment is a secret binding, so sandbox versus production was not established by this check.
- Live D1 aggregate/token-metadata query was denied by Cloudflare (7403). No tokens or customer records were extracted. Runtime Connected/expired badge and an actual QBO estimate remain unverified.
- No email was sent, no QBO estimate was created, and no payment or customer fulfilment was initiated. Known payload errors make a real QBO submission inappropriate until repaired. The TEST request remains for inspection.

## Required client identity boundary

Jonathan explicitly requires sign-in and identity verification **before quote submission**. Current handleQuoteApi accepts anonymous quote creation; the live test was anonymous. This is a failed requirement, not intended public access. Enforce verified client identity server-side, bind the owner/email to that identity, reject absent/unverified/expired sessions, and retain separate staff permissions. Staff authentication alone is not a substitute for client sign-in. The existing passing anonymous-intake test must become a rejection test after repair.

## Confirmed blockers

| Priority | Finding | Evidence and consequence |
|---|---|---|
| Critical | Unverified anonymous quote submission | Live TEST request and local test were accepted without a client session. Violates the owner's verified-sign-in requirement. |
| Critical | Concurrent writes lose acknowledged quotes | Isolated current Worker: 8 concurrent requests returned IDs, but only 2 were retained. Both quote and workspace writers replace a shared JSON row after reading it; there is no revision check. Repair must cover all writers, not just the quote endpoint. |
| Critical | QBO estimate total differs from staff quote | Offline test of the actual QBO function: stored quote R1,234.50, one zero-priced configuration line, outgoing estimate total R0.00. Populated lines cause the function to ignore total_cents. |
| High | Send quotation does not deliver a quotation | Actual UI request shape saves status/amount only. Local test added 0 documents and 0 outbox jobs. No email delivery implementation was found in the current Worker workflow. |
| High | Accept and open journey does not open it | Ops sends update-status with accepted; journey creation only exists in the separate accept action. Local test added 0 journeys. The separate accept action also needs the required invoice/payment policy enforced. |
| High | Client portal is not a usable client workflow | Portal uses an email lookup against /api/workspace, but the endpoint requires staff authentication and returns the staff workspace rather than a client-scoped projection. Anonymous client requests return 401. Do not fix this by allowing email-only access. |
| High | Input/status/amount validation is absent | Local empty and unknown-action requests both returned 200. Invalid staff status and negative amount also returned 200. |
| High | Messages and client follow-up actions are missing | Message action returns 400 (“not available yet”). Client UI also requests add-paperwork and accept-quote actions, absent from mutateWorkspace. Document lookup expects a shape the current workspace handler does not implement. |
| High | Delivery automation controls are not delivery infrastructure | process-outbox marks email jobs blocked and has no email transport; QBO queued jobs are also marked disconnected regardless of token presence. Current send-to-QBO is a separate direct path. Receipt/payment automation is not implemented in this handler. |
| Required next milestone | Configurator options do not map to QBO items | Builder emits descriptive lines; estimate payload has no ItemRef. Owner requires stable configurator SKUs mapped to QuickBooks items. Do not invent those IDs or mappings. |

## What passed

Local current Worker: request storage/readback, staff price persistence, rejection of anonymous staff actions, explicit error when QBO is unconnected. Live: test submission and owner-verified Ops visibility. Earlier staff preview and public gate checks remain documented in CHECKPOINT.md.

## Repair order and acceptance criteria

1. Enforce verified client sign-in at quote submission, with tests for anonymous, unverified, expired and valid client sessions. Make workspace writes concurrency-safe across quote, settings, document and journey writers. Add idempotent submission/retry handling and bounded input validation. Re-run concurrency and invalid-input tests with no lost or duplicate requests.
2. Implement the quote lifecycle: durable priced quotation/document, accurate delivery state, acceptance, invoice/payment prerequisites and journey creation. Make buttons accurately describe what happened.
3. Provide real client authentication and per-client data access for quotes, documents, messages and paperwork; prove one client cannot access another's records.
4. Align configurator SKU records to verified QBO Item IDs. Define quantities, approved prices, tax/currency and rounding; assert quote/document/QBO totals agree. Prevent duplicate estimates on retries.
5. Verify QBO runtime status in Ops Settings. Existing secrets are present: use Connect only if needed; no Intuit rebuild. Then run the authorized complete sandbox test and delivery to sales@customnation.co.za, with actual estimate/document/message IDs as evidence.

These are proposed repair milestones, not claims of completed work. Keep cosmetic cleanup paused.

## Repeat the isolated tests

Use the current production build with a **separate local database**, never production. The audit scripts intentionally fail with exit code 1 while defects remain.

1. `npm run build`
2. Initialize local D1 with `wrangler d1 execute custom-nation-d1 --local --persist-to /tmp/cn-infra-audit-state --file migrations/cms/0002_workspace.sql` and `0003_qbo.sql`.
3. Run `wrangler dev --config .output/server/wrangler.json --local --persist-to /tmp/cn-infra-audit-state --ip 127.0.0.1 --port 18901 --var AUTH_SECRET:local-infrastructure-test-secret-32-characters --var CUSTOM_NATION_ADMIN_EMAILS:infra-test@example.invalid --var CUSTOM_NATION_PUBLIC_ORIGIN:http://127.0.0.1:18901`.
4. `node scripts/audit-quote-workflow.mjs` and `node scripts/audit-quote-concurrency.mjs` (loopback-only, creates synthetic local records).
5. `node scripts/audit-qbo-payload.cjs` (offline mock; no external requests).

Fixtures use dummy credentials only. Run on a fresh isolated local state directory for a clean baseline; no production token is needed. The checked-in result files preserve this run's evidence.
