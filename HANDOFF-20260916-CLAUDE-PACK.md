# Pack for the next builder — 16 Sep 2026

This project does not live in GitHub alone. Drive photographs were never committed (on purpose). If you only clone the repo you will miss the real JPEGs and the worker will show dead images again.

## Complete VPS pack (run on the box)

Includes source, `.git`, public photography, `.output` assets, wrangler, scripts, lockfile. Omits only `node_modules` (reinstall with `npm ci`) and `.wrangler` (local cache).

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
git pull --ff-only origin recover/launch-now-20260915-evening
OUT=/srv/ammosync/workspaces/custom-nation/outputs/handoff-20260916-morning
mkdir -p "$OUT"
cp HANDOFF-20260916-MORNING.md HANDOFF-20260916-CLAUDE-PACK.md "$OUT/"
cd /srv/ammosync/workspaces/custom-nation/work
tar --exclude='launch-now/node_modules' --exclude='launch-now/.wrangler' \
  -czf "$OUT/launch-now-COMPLETE.tgz" launch-now
ls -lh "$OUT"
```

That tarball is what to hand to Claude. Not the GitHub zip.

## What GitHub does not have

All dest files under:

- `public/images/brand-photography/hardy/*custom-nation.jpg`
- `public/images/brand-photography/voere/`
- `public/images/brand-photography/american-rifle-company/`
- `public/images/brand-photography/international-barrels/*custom-nation.jpg`
- `public/images/brand-photography/falcon/`
- `public/images/brand-photography/associated/`
- `public/images/brand-photography/hst-mechanik/` (A30 may still be missing as JPEG)

Map: `src/lib/photo-drop.json`  
Drive folder: https://drive.google.com/drive/folders/1ev343B05v7z38kTaOKoIeB0qotF0KFxo

Pull method that works: `https://drive.google.com/uc?export=download&id=FILEID&confirm=t`  
Without `confirm=t` you get ~915KB HTML named `.jpg`.

## Deploy that actually uploads photos

```bash
npm ci
npm run build
npm run deploy
```

Never `npx wrangler deploy`. Root `wrangler.jsonc` has no assets directory.

## Live origin at last check

https://customnation.co.za still served older homepage copy (Why Choose Us 7/9/SA, CMS SA–USA blurb, Grayboe Ryan) even when box HEAD was `915354b`. Treat origin as possibly stale until a hard-refresh after `npm run deploy`.

Branch: recover/launch-now-20260915-evening
