# QBO estimate and invoice slice — 21 September 2026

Draft PR: https://github.com/zenascapetown-code/custom-nation-preview/pull/16
Branch: `grok/qbo-estimate-invoice-20260921`
Base: `recover/launch-now-20260915-evening`
Coming Soon stays ON. This is source only until Jonathan deploys from the VPS.

## Loop

1. Ops **Send quotation** stores the ZAR and creates a QuickBooks sandbox Estimate.
2. Status stays `quoted` so **Accept and open journey** remains visible.
3. Accept opens the journey and creates a QuickBooks sandbox Invoice.
4. Repeats reuse the stored Estimate/Invoice IDs.
5. Configurator line names are sent as descriptions. No SKU catalogue was invented.

## Item ID

Required before a live TEST send, in this order:

1. Worker var `QBO_ITEM_REF`
2. Ops Settings `quickbooks.itemId` (saved through save-quickbooks)
3. Lookup by Settings item name

If none exist, send fails closed.

## Deploy

Do not deploy from this chat. Jonathan pastes the VPS commands after reviewing the PR. Stash unpublished VPS work first so local sign-in drafts are not lost.
