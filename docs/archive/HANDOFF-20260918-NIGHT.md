# Custom Nation continue from 18 Sep 2026 night

Worker: custom-nation  
Origin: https://customnation.co.za  
GitHub: zenascapetown-code/custom-nation-preview  
Branch: recover/launch-now-20260915-evening  
Prior: `HANDOFF-20260918-EVENING.md`

Do **not** rebuild from a starter. Do **not** put secrets or D1 in GitHub. Do **not** run `npx wrangler deploy`.

Coming Soon is **ON**. `COMING_SOON_ONLY = true`.

---

## This session

1. **Eagle** house card uses Drive field still `0G7A2880` from GRAYBOE / Eagle lifestyle photos. Dest: `public/images/brand-photography/grayboe/grayboe-eagle-field-custom-nation.jpg`.
2. **Associated:** Faxon FX7 and Warrior G7 Comp now have product stills (committed collection files). Lone Peak, Terminus, TriggerTech dests pulled with `confirm=t`.
3. **Builder colour chips** refreshed from official Grayboe white-background Drive PNGs: Flagstaff (five), Halo (four), Core (gap, orange, kodiak, ranger, gunner).
4. **HST Mechanik** (not Technik) on the builder action card.
5. Dest JPEGs from `photo-drop.json` pulled locally. They stay **off GitHub**.

---

## Still open

- **Trekker** still uses Flagstaff black. No Trekker still in the Drive drop.
- **Borden, CRB, Proof, Lothar** still logo-only on `/brands/associated`. No product shots in the drop.
- Alignment pass once the gate is off.
- WhatsApp OTP and live USA feed: later.

---

## Deploy

```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now
git pull origin recover/launch-now-20260915-evening
node scripts/pull-photos.mjs
npm run build && npm run deploy
```

`pull-photos.mjs` uses `confirm=t`. Dest JPEGs are gitignored; a GitHub-only clone 404s them until that pull.
