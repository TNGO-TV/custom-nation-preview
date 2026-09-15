# Task 1 interface / ownership notice

Task 1 keeps existing CMS field names and `{records,user}` / `{ok,revision}` responses. Supported launch kinds: brand, collection (informational), article, page (home/usa). Configurator, pricing and transactional handlers remain unavailable.

Public data: `/api/public/content` and `loadPublishedContent` return only published brand/collection/article/home/usa fields. Source JSON provides fallback for keys absent from the new D1 tables; explicit unpublish suppresses fallback. D1 failures fail closed. Staff drafts never enter public loaders.

Shared route loader wiring: Task 1 updates `src/routes/__root.tsx`, brand/collection/news detail loaders and public data consumers. Minimal imports/hooks in `full-home`, `usa-page`, `brand-directory`, `news-sidebar`, `site-chrome` replace static reads; Task 2 owns their markup/copy/media. Task 3 must preserve both changes during integration. No Coming Soon flag changes.

New schema: `migrations/cms/0001_editorial.sql`, additive `cn_editorial_records` / `cn_editorial_events`, leaving old tables untouched. Task 3 alone applies to production after backup. Commands and rollback risks are in TASK-1-MIGRATION.md; final evidence and commit are in TASK-1-STATUS.md.

Required build integration: `vite.config.ts` adds `build.rolldownOptions.external: ["cloudflare:workers"]` for the D1-backed server function. Preserve this single configuration addition during Task 3 integration. Runtime bindings and the generated deployment target are unchanged.
