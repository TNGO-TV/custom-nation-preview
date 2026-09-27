# Custom Nation quote leftovers (2026-09-27 rebuild)

Live path: POST /api/quote to D1 cn_workspace_state, then staff send-to-odoo sale.order on Odoo company 2.

Do not merge grok/qbo-estimate-invoice-20260921 (PR #16).

src/lib/rifle-quote.ts still holds the old catalogue validator plus DEFAULT_CONFIGURATOR_TERMS. Live /customise does not send that catalogue to Books.

server/quickbooks.ts and src/lib/qbo.ts are gone stubs. QBO OAuth routes stay 410/302 so old bookmarks fail closed.

Coming Soon stays ON. No invented default_codes. Worker still reads company 2. No Odoo Website. No public *.odoo.com.
