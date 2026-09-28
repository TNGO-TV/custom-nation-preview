# Handover — Custom Nation — 28 Sep 2026 02:48 PDT

Owner is done with Grok. Do not reopen Grok work on this job.

## Live right now

- Site: https://customnation.co.za
- Worker: `custom-nation`
- Version ID: `748a55a2-38ea-423b-885e-e4b0f124f6ea`
- Box: `ssh ammodev` → `ammosync@dev:/srv/ammosync/workspaces/custom-nation/work/launch-now`
- HEAD: `8e71eb0` on `recover/launch-now-20260915-evening`
- Homepage: Coming Soon (`COMING_SOON_ONLY = true`)
- `/brands/hardy` and `/customise` respond
- Hardy / Falcon / IBI / HST / Grayboe / ARC houses are the selling-page cut from PR #33
- Short aliases work: `/brands/falcon`, `/brands/ibi`, `/brands/hst`, `/brands/arc`

## GitHub

Repo: `zenascapetown-code/custom-nation-preview`  
Deploy branch: `recover/launch-now-20260915-evening`

Merged:
- PR #32 — houses + honest configurator visual
- PR #33 — cut houses to selling pages (Hardy, ARC, Falcon, HST, VOERE, Grayboe, IBI) @ `8e71eb00`

Closed, not merged:
- PR #16 QBO — branch `grok/qbo-estimate-invoice-20260921` deleted
- PR #15 status notes
- PR #14 quote-audit notes
- PR #9 MDT photo-drop
- PR #31 duplicate of #32

No open PRs at handoff.

## House shape that is live

One hero, short story, one photo + name + line per model, one CTA.  
No printed Books codes, no factory / Class Hardy dump, no SKU tile on those cut pages.

## Honest leftovers

- VOERE `models: []` in `src/lib/brand-sales.ts` — page can render with no rifle rows
- Repo tests may still assert `BrandProductLine` on houses that no longer use it
- Many leftover `cursor/` and `codex/` branches still exist; the Grok GitHub connector cannot delete refs
- First wrangler upload (`0374bb34`) was not the cut. Second upload (`748a55a2`) is the cut
- GitHub ≠ live unless someone runs wrangler on `ammodev`
- Grok chat cannot wrangler. Deploy is only from that box

## Standing rules

- Coming Soon stays on
- Do not open this to customers
- Do not deploy unless Jonathan says deploy
- Do not treat old Hardy as the quality bar
- Do not touch QBO again
- Do not put card charges or secrets in chat
- Do not use Tervory `HERMES_BRIDGE_TOKEN` on this job

## Deploy (only if he says so)

From System32:

```powershell
ssh ammodev
```

Then:

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
git fetch origin
git checkout recover/launch-now-20260915-evening
git pull
git log -1 --oneline
npm run build
npm run deploy
```

`npm run deploy` = `wrangler deploy --config .output/server/wrangler.json --keep-vars`

Confirm live pages after deploy. Do not report a ship from the wrangler receipt alone.
