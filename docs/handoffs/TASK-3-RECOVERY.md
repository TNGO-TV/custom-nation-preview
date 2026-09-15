# Release recovery plan

The local SQL-export request was rejected by automatic approval review because it could copy private customer/session/accounting data. That export has not run. An explicit request for it remains pending; no approval is inferred.

## Verified safer backup method

Cloudflare D1 Time Travel keeps database recovery history within Cloudflare without exporting private records. A read-only lookup succeeded after one transient authentication error:

- Database: `custom-nation-d1`, `479d4c1b-432b-4491-ac74-c78428e83401`.
- Recovery bookmark observed: `00000153-00000000-000050e7-1a2eaaaa2a032a4aa9bbb52c8ef58c01`.
- Local metadata receipt: `.local-data/release-evidence/d1-recovery-bookmark-retry.json`.
- Database metadata confirms matching name/UUID, 192,512 bytes and no writes in the reported 24-hour window. Successful Time Travel lookup confirms recovery support. Re-fetch the bookmark immediately before production schema application. Use a conservative seven-day retention window. Do not represent a bookmark lookup as an independent SQL export or a tested full restore.

[Cloudflare's backup documentation](https://developers.cloudflare.com/d1/reference/time-travel/) describes automatic recovery history, supported production storage and the in-place restore operation. Retention is plan-dependent; use a conservative seven-day recovery deadline unless the account's longer retention is verified.

## Application rollback

The current verified pre-release Worker is `6299d2d8-27c1-451a-a9bb-8a55cac5f336`. Refresh this immediately before deployment. Roll back using the generated configuration:

```bash
npx wrangler rollback 6299d2d8-27c1-451a-a9bb-8a55cac5f336 --config .output/server/wrangler.json
```

Keep both namespaced CMS tables and their audit triggers. Existing legacy tables are untouched by the proposed migration. Worker rollback does not undo database changes, and old code will not display new CMS edits.

## Database recovery — incident action only

If database recovery is actually necessary, first stop writes and assess changes since the bookmark. Restoring in place discards intervening writes across the entire database, including unrelated customer data. Do not automatically run a restore for a code rollback. Record the current bookmark first, preserve new writes through an approved process, obtain the incident's required authorization, and then use:

```bash
npx wrangler d1 time-travel restore custom-nation-d1 --config wrangler.jsonc --bookmark <verified-pre-migration-bookmark>
```

No restore command has been executed as a test. No new storage service or backup exporter has been created. Private records remain in their existing Cloudflare database and original protected archive.
