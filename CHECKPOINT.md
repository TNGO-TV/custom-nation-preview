# Checkpoint — Operations Website CMS Connected to Live Built-In Content — 10 December 2026

- **Branch:** `feat/operations-website-cms-polish` (branched from `origin/grok/launch-20261007` at `932e9cf`, right after PR #162 merged). Ready for PR merge; **not merged, not manually deployed**.
- **What changed (`src/components/cms/cms-studio.tsx`):**
  - Pre-populated **Homepage** from `src/lib/homepage-data.json` (real live eyebrow, hero title, lede, mantra, SEO).
  - Pre-populated all **9 Brand Houses** with real live SEO titles & descriptions from `src/lib/brand-seo.ts`.
  - Merged all **5 built-in live Hotspot Banners** (with artwork & pins) from `src/lib/hotspot-banner-data.json` into the Hotspots sidebar so they appear immediately and auto-select.
  - Merged built-in **News articles** from `src/lib/news-data.json` into the News sidebar so every live article is visible and editable.
  - Pre-populated **Terms & Conditions (`/terms`)** from `src/content/legal/terms-and-conditions.md?raw`.
  - Auto-filled URL slugs from the Title when creating new drafts, and replaced `"default"` badges with `"live (built-in)"`.
- **Deploy note on PR #162 (`932e9cf`):**
  - PR #162 merged cleanly into `grok/launch-20261007`, but GitHub Actions run `48580588025` failed in 2 seconds with 0 steps (same Actions billing/spending limit lock affecting `News sync timer` since 9 Dec). Once Actions billing is unlocked, trigger **Actions → Build and deploy live site → Run workflow → `deploy`**.
- **Verification:**
  - `npm test`: 424 passed, 0 failed, 5 pre-existing skipped.
  - `npm run typecheck`: 0 errors.
  - `npm run lint`: 0 errors.
  - `npm run build` & `npm run deploy:check`: exit 0.
