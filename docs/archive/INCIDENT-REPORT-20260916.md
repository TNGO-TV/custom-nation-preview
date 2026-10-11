# Incident report — Custom Nation 15–16 Sep 2026

Worker: custom-nation  
Origin: https://customnation.co.za  
Box: /srv/ammosync/workspaces/custom-nation/work/launch-now  
Branch: recover/launch-now-20260915-evening

## Summary

Brand pages went out with broken images. Drive files were on the connected folder. The worker served HTML documents with `.jpg` names. Repeated `npx wrangler deploy` never uploaded the real photographs. Homepage and brand copy the owner walked at 03:30 were written in git and did not all reach origin.

## Timeline

1. 15 Sep evening save: USA page, builder, quotes, QBO. Commit 18b4aa0 on recover/launch-now-20260915-evening. Backup handoff-20260915-evening.
2. Owner asked for seven exclusive brand pages + /brands/associated from Drive photography. No cropped catalogue cutouts. No secrets or D1 in GitHub.
3. Photos were mapped in src/lib/photo-drop.json. pull-photos / curl without Google `confirm=t` wrote ~915KB HTML interstitials as `.jpg`.
4. Owner screenshots: Hardy, VOERE, IBI dead-file icons. Grayboe wordmarks. ARC and HST cropped logos as heroes.
5. Python probe on the box: dest custom-nation files were HTML; leftover Grayboe field shots, Hardy hybrid-action/alpine/carbon-hunter, Falcon T50i/Endura were real JPEGs. Fakes deleted.
6. `confirm=t` download of Victor 3 produced a real JPEG (45288 bytes).
7. Loop over photo-drop with confirm=t: done ok=22 fail=1. Fail was HST A30 (`ftypavif`).
8. Photos then existed in both public/ and .output/public (Hardy dests 10–22MB). `npx wrangler deploy` still reported Total Upload ~1.7MB and “No updated asset files”.
9. Cause: root wrangler.jsonc has no assets directory. `npx wrangler deploy` does not read `.output/public`. Correct command is `npm run deploy` (`wrangler deploy --config .output/server/wrangler.json --keep-vars`).
10. After that deploy, dest JPEGs (except A30) were on the worker. Pages still showed old CMS copy: Ryan on Grayboe, Why Choose Us 7/9/SA, homepage SA–USA “initiative / details being confirmed”, HST machine-shop line.
11. File copy for those notes landed in git as 915354b. Box HEAD reached 915354b. Origin still served the old homepage at last uncached check.

## Root causes

1. Google Drive download without `confirm=t` returns an HTML login/virus-scan page. Scripts treated size>8k as success.
2. Brand cards pointed at those dest paths, so Chrome showed broken images.
3. `npx wrangler deploy` was the command given and used. It never binds `.output/public`.
4. D1 / publishedContent still paints homepage USA blurb, experience/“know where things stand”, and some brand story when the worker JS is stale or CMS fields win.
5. HST A30 on Drive is AVIF, not JPEG. Dest `.jpg` 404.
6. Notes were written after the owner said go, then origin was not proven on a hard-refresh after `npm run build && npm run deploy` of 915354b.

## Impact

- Owner had to download, rename and upload Drive media because dests looked empty.
- Brand pages looked unfinished: wordmarks, logo crops, dead icons.
- Calculator/USA work was ahead of brand-page photography.
- Time lost repeating the same four-line deploy.

## Fix already known

- Download: `https://drive.google.com/uc?export=download&id=FILEID&confirm=t` then check bytes start `ff d8 ff` or PNG/AVIF signatures. Delete HTML.
- Deploy: `npm run build && npm run deploy` only.
- A30: magick AVIF → jpg 2400 long edge quality 90.
- Do not commit Drive binaries to GitHub. Pack them in the VPS tarball.
- When salesFor(slug) exists, BrandPage must use that story. If origin still shows Ryan, the worker JS is old or CMS films/copy are still injected.

## Still broken or unverified

- Origin homepage Why Choose Us / stand board / SA–USA band vs 915354b file copy.
- Grayboe Ryan on origin.
- HST first-time-in-SA on origin.
- A30 dest JPEG.
- Builder colour-matched photos.
- Responsive alignment of headings, buttons, paragraphs.
- workers.dev vs customnation.co.za can show different gates/copy.

## Evidence on the box (from owner pastes)

- FAKE dests ~915393–916521 bytes, HTML heads.
- REAL leftover JPEGs: Grayboe field/studio, Falcon T50i 1739439 / Endura 579200, Hardy hybrid-action 471612, carbon-hunter 363483.
- After confirm=t: Hybrid 10401790, Project X 12714624, Project X Hunter 22477467, Carbon Hunter 7045332, plus VOERE/ARC/IBI/Associated dests.
- PUBLIC and OUTPUT hardy folders both 52MB before the 1.7MB wrangler uploads.

## Pack for the next builder

See HANDOFF-20260916-CLAUDE-PACK.md. Tarball must include `.git` and `public/images/brand-photography` dests. GitHub zip is not complete.
