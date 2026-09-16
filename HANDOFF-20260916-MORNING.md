# Custom Nation handoff — 16 Sep 2026 morning

Worker: custom-nation  
Origin: https://customnation.co.za  
Repo: zenascapetown-code/custom-nation-preview  
Branch: recover/launch-now-20260915-evening  
VPS checkout: /srv/ammosync/workspaces/custom-nation/work/launch-now  
Backup target: /srv/ammosync/workspaces/custom-nation/outputs/handoff-20260916-morning/

Do not put secrets or D1 dumps in GitHub.

## What this save is

A hard stop after a night of brand-page and photo work. Git HEAD on the box at last check: `915354b` — Restore Why Choose Us, stand board, SA-USA homepage rulebook copy, bigger builder heading.

Live origin and workers.dev can disagree. Always hard-refresh origin after `npm run deploy`.

## Correct deploy (this was the incident)

Root `wrangler.jsonc` has **no assets directory**.  
`npx wrangler deploy` therefore never uploads `.output/public` photography. That is why Total Upload stayed ~1.7MB while 52MB of Hardy JPEGs sat on disk.

Use only:

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
npm run build
npm run deploy
```

`npm run deploy` is `wrangler deploy --config .output/server/wrangler.json --keep-vars`.

## Photos

Drive folder: https://drive.google.com/drive/folders/1ev343B05v7z38kTaOKoIeB0qotF0KFxo

`src/lib/photo-drop.json` maps file IDs → dest paths under `public/images/brand-photography/`.

What went wrong: `curl` without `confirm=t` saved Google HTML interstitials (~915KB) named `.jpg`. The worker then served HTML as JPEG. Chrome showed dead-file icons.

What worked: `https://drive.google.com/uc?export=download&id=FILEID&confirm=t`. Victor 3 proved JPEG. A loop over photo-drop then landed **22 real files**, **1 fail**.

Fail: HST A30 is AVIF (`ftypavif`). Dest `.jpg` was 404 on the worker. Convert with ImageMagick before deploy:

```bash
curl -sL "https://drive.google.com/uc?export=download&id=1UpaK3RgBeLIUzIlh-gn2QzN4rWpWwwiX&confirm=t" -o /tmp/hst-a30.avif
magick /tmp/hst-a30.avif -auto-orient -resize '2400x2400>' -quality 90 public/images/brand-photography/hst-mechanik/hst-a30-custom-nation.jpg
```

On the box after the good pull (sizes approx):

- Hardy dests: Hybrid 10MB, Project X 13MB, Project X Hunter 22MB, Carbon Hunter 6.8MB
- Also leftover real files: hybrid-action.jpg, hybrid-alpine.jpg, carbon-hunter.jpg, Grayboe field shots, Falcon T50i+/Endura, IBI workshop shots
- VOERE dests: Action Days, LBW Hunter, Hunter Deluxe, Victor 3, X3, Alpha, M2, X5
- ARC dests: Coup de Grâce, Xylo
- IBI dests: rimfire prefit, HMB
- Associated dests: Lone Peak, Zeus, Apollo Lite, TriggerTech

Do not commit those binaries to GitHub. They live on the VPS + worker assets only.

## Notes from the 03:30 walkthrough — status at last live check

Done or partly on origin:

- Homepage gate off (walk as a customer)
- Drive dest photographs exist on the worker except A30
- `/usa` copy moved toward direct-access / rulebook language
- Builder Grok video removed in git
- Header in git: Client Login only; Staff login in footer
- Grayboe file copy in git: Ryan off, People’s Riflestock, field photos
- HST file copy in git: first time in South Africa; fallback image `/images/collection/hst-a30.png`

Not confirmed live on origin after hard-refresh (CMS publishedContent can still win):

- Why Choose Us original: THE LATEST TRENDS / PREMIUM QUALITY / NO PRICE WAR + cheaper / quality / delivery
- Know where you stand: contrast board, **not** a journey diagram, **not** CMS “checkpoint / account services” paragraphs
- Homepage SA–USA band still served D1 text (“international outlook / initiative / details being confirmed”) unless FullHome override is on the worker
- Grayboe live still named Ryan McMillan — that line is in the published CMS brand record
- HST live still old machine-shop line
- Builder colour-matched option photos not verified
- Alignment mobile / laptop / desktop not verified

If file copy is on HEAD and origin still shows old Why Choose Us, either the last deploy used `npx wrangler deploy`, or origin is cached, or D1 homepage fields are still painted by another component.

## Do not

- Rebuild from a starter
- Put secrets or D1 in GitHub
- Point cards at dest files that `file`/`python` says are HTML
- Use `npx wrangler deploy` for this project
- Crop catalogue cutouts as heroes
- Lead Grayboe with Ryan McMillan
- Put Operations in the public header
- Repeat Opening Soon as page copy

## Next after restore

1. Confirm `git log -1` is `915354b` or later.
2. Convert A30 AVIF → jpg on the box.
3. `npm run build && npm run deploy`.
4. Hard-refresh `/`, `/brands/grayboe`, `/brands/hst-mechanik`, `/brands/hardy`, `/usa`.
5. If Grayboe still names Ryan, edit the published brand record in Operations → Content, or stop reading CMS story when `salesFor(slug)` exists (file copy already does this on BrandPage — then the worker JS is stale).
6. Finish colour-matched builder photos.
7. Check cards at mobile and desktop widths.

## Backup commands (run on the VPS)

```bash
STAMP=handoff-20260916-morning
OUT=/srv/ammosync/workspaces/custom-nation/outputs/$STAMP
mkdir -p "$OUT"
cp /srv/ammosync/workspaces/custom-nation/work/launch-now/HANDOFF-20260916-MORNING.md "$OUT/"
cd /srv/ammosync/workspaces/custom-nation/work
tar --exclude='launch-now/node_modules' --exclude='launch-now/.wrangler' --exclude='launch-now/.git' -czf "$OUT/launch-now-source.tgz" launch-now
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
git rev-parse HEAD > "$OUT/HEAD.txt"
git log -5 --oneline > "$OUT/git-log.txt"
ls -lh public/images/brand-photography/*/* > "$OUT/photos-public.txt"
ls -lh .output/public/images/brand-photography/*/* > "$OUT/photos-output.txt" 2>/dev/null || true
echo "$OUT"
```

Paste `HEAD.txt` and the tarball path into the next thread.
