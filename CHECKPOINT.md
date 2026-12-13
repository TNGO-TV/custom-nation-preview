# Checkpoint — Brand-Rich SEO Optimisation & Structured Data (JSON-LD) — 13 December 2026

- **Branch:** `feat/seo-brands-optimisation` (branched from `origin/grok/launch-20261007` at `3852844`). Ready for PR review & merge; **not merged, not manually deployed**.
- **1. Brand-Rich Meta Titles & Descriptions (`src/lib/public-seo.ts`):**
  - Updated every public page (`/`, `/brands`, `/customise`, `/usa`, `/about`, `/contact`, `/news`, `/specials`, `/go-custom/actions`, `/go-custom/barrels`, `/go-custom/barreled-actions`) to include the relevant exclusive brand names (MDT, Hardy, Grayboe, Kroseg, American Rifle Company / ARC, International Barrels / IBI, VOERE, HST Mechanik, Falcon Optical Systems) and South Africa search intent, all strictly within `<= 60` char titles and `<= 155` char descriptions.
  - Upgraded all 9 brand house titles (`50–60` chars) and descriptions (`140–155` chars) to include full brand names + common acronyms + flagship product lines (e.g., MDT ACC Elite/HNT26/Ckye-Pod, ARC Coup de Grâce/Xylo/M-Brace, IBI carbon & stainless/HMB/Deuce, Falcon X40i/X50i/S40i+/T50i+/Endura, VOERE Victor/Alpha/X3/X5/LBW, Grayboe Phoenix/Halo/Flagstaff/Ridgeback/Core, Hardy Hybrid/Project X, HST Mechanik A30/A30S, Kroseg Precision).
- **2. Brand & Collection JSON-LD Structured Data (`src/lib/seo.ts`, `src/routes/brands.tsx`, `src/routes/brands_.$slug.tsx`):**
  - Enriched homepage `Organization` JSON-LD with all 9 `@type: "Brand"` entities (with `alternateName` and canonical `/brands/<slug>` URLs) plus `knowsAbout`.
  - Added `brandCollectionJsonLd()` (`CollectionPage` + `ItemList` of all 9 brands) and `BreadcrumbList` to `/brands`, and named all 9 exclusive brands in the `/brands` hero intro.
  - Added `brandPageJsonLd()` (`CollectionPage` + `Brand`, strictly zero `Product`/`Offer` prices) to every `/brands/$slug` page and wired published CMS `seoTitle`/`seoDescription` overrides into `head()`.
- **Verification:**
  - `npm test`: 425 passed, 0 failed, 5 pre-existing skipped (including new Brand SEO & JSON-LD regression test in `scripts/brand-seo.test.mjs`).
  - `npm run typecheck`: 0 errors.
  - `npm run lint`: 0 errors.
  - `npm run build` & `npm run deploy:check`: exit 0.
