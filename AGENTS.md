# Custom Nation preview

This is the owner-selected frontend, restored from the 15 September Drive handoff. Work on `codex/` branches. Keep the cream/ink/red design, seven exclusive partners, associated brands on one page, public prices hidden and Coming Soon enabled until copy is approved.

Use the package lockfile. Staff access must be checked on the server for Operations and all private API paths; never enable the old anonymous staff preview. Private customer/session/QuickBooks records live in `.local-data/` or `CUSTOM_NATION_DATA_DIR`, never in source or Git. The original complete archive remains separate and unchanged.

On 15 September the owner explicitly selected the existing Cloudflare website as the deployment destination for this design. Reuse Worker `custom-nation`, account `d7000a5708fdeb67be6e21ee40e9105e` and its existing D1 binding. Do not create another Sites project or modify the older source checkout. Build with Nitro's Cloudflare preset and deploy the generated `.output/server/wrangler.json`; preserve runtime secrets and existing database contents. The imported CMS is a development filesystem editor, not a connected production data service. Preserve the separate rifle configurator/quote implementation owner.

Original platform-specific instructions are retained as historical documentation in `docs/imported-handoff/APP-BUILDER-AGENTS.md`; their Grok sandbox assumptions do not describe this VPS checkout.
