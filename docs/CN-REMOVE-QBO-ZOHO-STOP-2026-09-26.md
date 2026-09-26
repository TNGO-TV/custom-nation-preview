# STOP — Custom Nation remove QBO + Zoho (2026-09-26)

**Agent:** AmmoSync CoS Fresh (ZA only)  
**Repo:** `zenascapetown-code/custom-nation-preview`  
**Branch:** `recover/launch-now-20260915-evening`  
**Commit:** `707666ea864cfe8ae79572958d1d5d1d70bb7076`  
**Message:** Remove QuickBooks Online and Zoho from Ops accounting surface  
**VPS tree:** `/srv/ammosync/workspaces/custom-nation/work/launch-now`  
**Worker:** `custom-nation`  
**Deploy Version ID:** `cb7e9450-6451-4227-8b2f-4d49a1376f56`  
**Workers.dev:** https://custom-nation.zenas-capetown.workers.dev  

## Outcome
Jonathan asked to remove QuickBooks Online and Zoho after QBO proved annoying. Strip landed on recover, build passed, Worker deployed with `--keep-vars`.

## What was removed / disabled
1. **Ops Settings:** Removed OPTIONAL ACCOUNTING connect/reconnect/disconnect panel and QuickBooksForm. Replaced with short note that QBO and Zoho accounting integrations were removed. Kept Process automation queue + outbox list.
2. **Quotes:** Removed "Send to QuickBooks" button; status notice no longer mentions QBO.
3. **Auth routes:** `/auth/quickbooks` and `/auth/quickbooks/callback` redirect to `/operations` (no OAuth). `/auth/quickbooks/disconnect` returns 410.
4. **API:** `send-to-quickbooks` returns 410 with clear message. `save-quickbooks` throws removed error. Outbox `quickbooks.*` jobs block with removed message.
5. **Server stubs:** `server/quickbooks.ts` and `src/lib/qbo.ts` are fail-closed stubs (no token exchange / accounting calls).
6. **workspace-store:** Staff payload always reports `quickbooks.connected: false` / `removed: true`.
7. **Zoho:** No Zoho source paths on recover tip (already absent). Worker Zoho secrets deleted. Ops copy notes Zoho removed alongside QBO.

## D1 `custom-nation-d1` (`479d4c1b-432b-4491-ac74-c78428e83401`)
- `cn_qbo_tokens` id=1 cleared: `realm_id`, `access_token`, `refresh_token`, `expires_at` set empty (UPDATE only; token values never selected into logs).
- Verified after clear: realm empty, access/refresh empty.

## Worker secrets
**Deleted (names only; values never printed):**
- QBO_CLIENT_ID, QBO_CLIENT_SECRET, QBO_ENVIRONMENT, QBO_ITEM_REF, QBO_REDIRECT_URI
- ZOHO_API_DOMAIN, ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_GRANT_CODE, ZOHO_REFRESH_TOKEN

**Remaining:** AUTH_SECRET, CUSTOM_NATION_ADMIN_EMAILS, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET

## Coming Soon
`COMING_SOON_ONLY = true` unchanged in `src/lib/coming-soon-gate.ts`. Launch not flipped.

## Pre-work note
Dirty branch `grok/qbo-estimate-invoice-20260921` had staged partial strip. Stashed as `stash-qbo-partial-strip-grok-branch-20260926-before-recover` before checking out recover tip `cd30339`.

## Left intact
Quote requests, brands, Coming Soon, public site behavior otherwise; USA handoff / invoice email / US catalogue settings panels.

## Blockers
None for ship. Jonathan PC not used.
