# Checkpoint — Store: ordering, invoices and payments — 23 December 2026

- **Branch:** `work/store-fixes`, on top of the customer journey work (#171). Approved by Jonathan, 22 Dec 2026. `/store` stays staff preview only.
- **Ordering:** only published products can be ordered. A changed price or a missing item asks the client to confirm again. Optional "Units you can sell" (never shown to shoppers) is taken once per sale and given back on cancel.
- **Licence papers:** orders with actions, barrels, barreled actions or rifles wait for staff before an invoice is raised. Each product can override its shelf (Operations → Store & Prices).
- **Money:** part payments, refunds and cancelling; no overpayment, second receipt or second live invoice. A changed price voids the old invoice and issues `-2`. Store invoices have a due date.
- **Bank details:** none are saved yet. Until they are, pages and emails tell the client to wait for them.
- **Screens:** Cart button on shelf and product pages; checkout uses the site's fonts; staff Orders and Store screens fit a phone.
- **Schema version 2:** `store_products.stock_qty`, `.needs_approval`, `cn_orders.cancelled_at`, `.cancel_reason` (all additive).
- **Before opening the store:** bank details, products with prices and photos, and Custom Nation's own list of items that need licence papers.
