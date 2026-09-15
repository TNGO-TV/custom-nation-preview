# Separate quote integration — release boundary

Checked 2026-09-15 against `HANDOFF.md`, `docs/REPAIR-20260915.md`, `docs/handoffs/START-HERE.md`, Task 3's assignment, and the older read-only repository's `docs/IMPLEMENTATION.md` and `docs/CMS-CATALOGUE-20260912.md`.

**No verified live quote provider or integration contract is available in these records.** The old implementation notes explicitly say QuickBooks is not called; the recovered handoff says QuickBooks/PaymentCo/US ingest were scoped later and unfinished. The Task 3 assignment records QuickBooks Online as requested, catalogue loading as outstanding and Typeform as discussed only. These statements are planning evidence, not a provider selection, successful connection or completed acceptance test.

The recovered `/customise` consumes `/api/quote?catalogue=1` and client sign-in components call `/api/auth/me` plus signup/verification handlers. The deployed access middleware denies anonymous private APIs and returns 503 for authenticated unsupported production data APIs. Development-only handlers and preview verification codes are not working production integrations. Existing D1 table names such as `quote_requests` do not establish an operational integration.

## Required handoff from the separate owner before activation

- Selected provider and responsible owner; environment and endpoint/interface specification.
- Catalogue import completion and authoritative product/price source.
- Identity and account ownership contract, required fields, consent and error behavior.
- Quote versus order/document lifecycle; idempotency, retries and reconciliation.
- QuickBooks OAuth ownership and accounting mappings if selected.
- Approved notification provider/domain and actual delivery acceptance if needed.
- Explicit authorized end-to-end acceptance evidence and customer-facing availability copy.

Task 3 does not implement these systems. The informational site can launch once core acceptance passes, with optional client/configurator/quote/accounting/email actions clearly unavailable. No production quote submissions, emails or synthetic customer records are authorized as tests.
