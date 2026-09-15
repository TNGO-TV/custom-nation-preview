# Task 2 — ready for owner review and Task 3 integration

15 September 2026. Branch: `codex/launch-content`.

**Exact implementation and evidence commit:** `2a202bbc66a775824f6680e2b9ab851376c745dc`.
This status file is a subsequent documentation-only commit. Integrate the branch tip to include both. No merge to main or deployment is performed by Task 2.

## Delivered

- Seven exclusive partners retain their required order and actual homepage logos. All nine associated brands remain on one shared page with valid anchors.
- Every exclusive story was compared with the earlier review and current available primary sources. Meaningful manufacturer/relationship background is restored. Model-specific warranty uncertainties stay beside the affected copy.
- Restored 24 gallery images, two photographic heroes and eight optional film links. Other brand headers use their actual logos. Product/studio, workshop and lifestyle images receive appropriate captions and complete-composition sizing; no empty photo placeholders.
- Reused reduced Hardy, Grayboe and Falcon assets; all originals preserved. The largest image requested in the final 13-route audit is 678,391 bytes, down from an inherited Hardy original of 11,743,149 bytes. Films load only on request, with external fallback links.
- Added About and contact content from the actual brief. Replaced SA–USA placeholders with background and explicit service status. Removed unsupported homepage/news delivery, savings, permit, FFL, API and account-service promises.
- Mobile dialog now handles focus trapping, Escape, return focus and route closure. Desktop Connect menu responds to keyboard interaction. Long names, card footers, photo sizing and responsive story layout are handled at all four requested widths.
- Static brand/collection/home/USA/news data and both editorial seed stages match, with existing slugs and field shapes retained. No API, auth, data loader, migration, staff/editor or configurator behavior was changed.

## Coverage and validation

13 full informational routes: homepage; exclusive directory; ARC, Hardy, Grayboe, IBI, VOERE, HST and Falcon pages; associated page; About; contact; SA–USA. Each was checked at **320, 390, 768 and 1440px** using the real public components.

- **52 responsive cases pass:** HTTP 200, no horizontal overflow, broken images, page errors, unresolved in-page anchors or editor placeholders.
- **85 local links and 63 image requests pass.** Includes collection/news/detail links. Nine associated anchors and seven homepage destinations checked.
- Mobile/desktop keyboard checks and click-to-load film control checks pass. External video-provider playback remains an owner review item.
- TypeScript passes; lint has **0 errors / 15 inherited warnings**.
- Repository tests: **257 passed / 4 platform-document tests skipped / 0 failed**.
- Production build passes after Coming Soon was restored. Its source file is byte-for-byte unchanged from the starting commit.
- Initial sandbox restrictions affected local sockets, Chromium and child-process test fixtures. Authorized execution passed; no protection was disabled during validation.

[Screen index](task-2-evidence/README.md) · [Final audit](task-2-evidence/audit.json) · [Validation receipt](task-2-evidence/validation.json) · [Provenance and decisions](TASK-2-PROVENANCE.md).

Screenshots include 52 full-page captures, plus viewport, gallery and mobile-menu details. The local preview used only editorial seed/empty synthetic workspace data. Coming Soon was temporarily disabled solely for that loopback preview, then restored before build and commit.

## Exact handoff to Task 3

Integrate `2a202bbc66a775824f6680e2b9ab851376c745dc` plus this status-only commit. Changes are limited to:

- `src/components/{full-home,site-chrome,brand-editorial,inner-page,usa-page}.tsx`, new `brand-media-data.json`, and `src/styles/brand-content.css`.
- `src/lib/{catalogue-data,brand-editorial,homepage-data,usa-data,news-data}.json` and matching `data/cms-seed.json`.
- Reproducible local audit `scripts/task-2-public-audit.mjs` and this task's handoff/evidence files.

No public asset binary was replaced or deleted. The existing `BrandPhoto` and `BrandFilm` interfaces remain unchanged. Story and model-specific support caveats live in editable `story[]`; Task 1 should seed/publish those matching records, not add a second editorial data contract. The media manifest only controls display classification by path, and unknown images default to contain sizing. `InnerPage` adds About/contact bodies keyed to the existing page numbers without editing routes. SA–USA retains optional steps/cards but removes empty product-slot scaffolding.

## Outstanding owner / release decisions

See the page-specific table in [provenance](TASK-2-PROVENANCE.md): warranty terms/local service, Hardy experience, IBI × Grayboe proposal, media rights, HST naming, visiting address/postcode/hours and SA–USA launch/business claims. None is treated as approved.

**Release dependency:** the inherited homepage builder still advertises ordering; account links and newsletter forms remain. Task 3 must assess and gate unfinished actions with their existing owners before launch. Task 2 deliberately did not take over configurator, account or notification behavior. Task 1 still owns production persistence/publication and staff acceptance; Task 3 alone owns the Coming Soon gate, integration, final QA and deployment.

## Push destination verification

Automatic approval review initially blocked the push because destination ownership was unverified. Read-only GitHub checks then confirmed authenticated user `zenascapetown-code`, repository owner `zenascapetown-code`, private repository `zenascapetown-code/custom-nation-preview`, and viewer permission `ADMIN`. This is the canonical repository explicitly named in START-HERE; TASK-2-CONTENT explicitly instructs committing and pushing `codex/launch-content`. The payload contains informational presentation/data and public-page evidence only; no local environment, credentials, customer workspace records or private runtime data is staged.
