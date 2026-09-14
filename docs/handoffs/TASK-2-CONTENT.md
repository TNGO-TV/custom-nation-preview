# Task 2 — brand content, media and mobile presentation

Work in `/srv/ammosync/workspaces/custom-nation/work/launch-content`, branch `codex/launch-content`. Read `AGENTS.md`, `docs/handoffs/START-HERE.md` and `docs/CLOUDFLARE-RELEASE-20260915.md` first. Execute the website improvements; do not recover the source again.

## Outcome

The full informational website is ready for owner review: substantive supported brand stories, correctly assigned images/logos/films, clear navigation and usable phone layouts. Preserve the latest cream/ink/red design.

## Starting points

- `src/components/full-home.tsx`, `site-chrome.tsx`, `brand-directory.tsx`, `brand-editorial.tsx`, `usa-page.tsx` and associated public components.
- `src/lib/catalogue-data.json`, `homepage-data.json`, `brand-editorial.json`, `usa-data.json`, `news-data.json` and editorial seed records in `data/cms-seed.json`.
- `public/images/`, `public/videos/`, `src/styles.css`, `src/styles/brand-content.css`.
- Earlier source-reviewed content and provenance in the older root repository, listed in START-HERE. It is a read-only reference, not the application to change.

## Do

1. Compare every exclusive brand's existing draft/seed against the earlier restored information and current source evidence. Restore missing meaningful background, Custom Nation relationship/support information and appropriate media captions. Verify unstable warranty, availability, representation and business claims; record unresolved facts precisely instead of inventing copy.
2. Keep the seven exclusive partners in the specified order on the homepage, each with its actual logo and correct destination. Keep all nine associated brands on their shared page. Check every brand/link/anchor and associated entry.
3. Classify product, factory/workshop, lifestyle and logo images correctly. Preserve originals; choose appropriate display assets, aspect ratios, alt text, crop behavior and loading priority. Avoid giant originals on mobile where existing display variants suffice. Preserve valid optional films and provide usable controls.
4. Review the full homepage, exclusive pages, associated page, About, contact, SA–USA and navigation at 320/390/768/1440px. Fix clipping, unreadable text, crowded menus, image distortion and missing focus/keyboard behavior. Test real public components; current Coming Soon-only screenshots are insufficient.
5. Use a strictly local preview of the full site when needed. Any temporary local change to the Coming Soon flag must be reverted and excluded from your commit. Task 3 owns the production gate.
6. Maintain a small content/provenance and remaining-decisions report. Where editing both seed and static presentation data is necessary, retain matching slugs and shapes so Task 1 can seed the approved copy without a second migration/rewrite.

## Boundaries

Own public presentation, copy/media data and responsive styles. Task 1 owns APIs, auth, content type contracts, public data loaders and staff/editor UI. Keep component interfaces compatible; agree before changing shared files. Do not modify quote/configurator behavior, add public prices, publish unverified financial/legal promises, deploy, change DNS or flip the committed Coming Soon flag.

## Done when

All 16 brands are accounted for, the homepage lists only seven exclusive logos, reviewed informational routes work, mobile/desktop screenshots demonstrate the full design and a link/media audit passes. Any owner decision is explicit and attached to the affected copy/page; do not represent unknown facts as approved.

Commit and push your branch. Write `docs/handoffs/TASK-2-STATUS.md` with page coverage, screenshots, provenance, exact SHA and unresolved owner decisions. Hand Task 3 the exact content/media changes; do not publish independently.
