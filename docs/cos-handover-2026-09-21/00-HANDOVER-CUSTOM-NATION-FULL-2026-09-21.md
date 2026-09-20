# HANDOVER — CUSTOM NATION — FULL — 2026-09-21 01:13 SAST

**Company:** Custom Nation (Pty) Ltd  
**Public site:** https://customnation.co.za  
**Owner:** Jonathan  
**Coming Soon:** ON. Do not flip until Jonathan types `RELEASE`.  
**This file is the resume.** Do not hunt the 2026-09-20 pack first.

---

## 1. What is live right now

| Item | Value |
|------|--------|
| Host | Cloudflare Worker |
| Worker name | `custom-nation` |
| Cloudflare account id | `d7000a5708fdeb67be6e21ee40e9105e` |
| Public origin | https://customnation.co.za |
| workers.dev | https://custom-nation.zenas-capetown.workers.dev |
| D1 | `custom-nation-d1` · id `479d4c1b-432b-4491-ac74-c78428e83401` |
| Live Worker version | `1e98c88d-8e41-42d4-aa03-5cdf4bb02551` (deployed 2026-09-21 ~01:10 SAST) |
| Previous Worker version | `d589a7cb-b386-4155-aa0f-fab661465c75` |
| Homepage | Coming soon |
| Associated / Warrior / Lone Peak houses | 404 |

Gate: `src/lib/coming-soon-gate.ts` → `COMING_SOON_ONLY = true`

---

## 2. GitHub

Repo: https://github.com/zenascapetown-code/custom-nation-preview

| Ref | SHA |
|-----|-----|
| `recover/launch-now-20260915-evening` | `20251abeca8da8ceb7d0f5d7071e56caa06ba3b4` |
| `cursor/cn-live-houses-config-20260921` | `d9e929a7e58e4802382447ce770a86f884fed792` |
| PR 10 draft | https://github.com/zenascapetown-code/custom-nation-preview/pull/10 |

This file: `docs/cos-handover-2026-09-21/00-HANDOVER-CUSTOM-NATION-FULL-2026-09-21.md`

---

## 3. VPS

Grok.com cannot SSH. Keys stay on ZA.

| Item | Value |
|------|--------|
| Host | `41.222.36.225` |
| User | `ammosync` |
| App | `/srv/ammosync/workspaces/custom-nation/work/launch-now` |
| hermes-cn | `/srv/ammosync/workspaces/custom-nation/hermes-cn` |
| Token file | `/srv/tervory/secrets/cloudflare_api_token` |

Wake:
```powershell
ssh ammosync@41.222.36.225
```

Deploy:
```bash
cd /srv/ammosync/workspaces/custom-nation/work/launch-now && export CLOUDFLARE_API_TOKEN="$(cat /srv/tervory/secrets/cloudflare_api_token)" && npm run build && npm run deploy
```

hermes-cn :8647 zero Telegram.
```bash
docker exec -it hermes-cn hermes -z "hello from Custom Nation"
```

---

## 4. Live exclusive houses

ARC, Hardy, Grayboe, IBI, VOERE, HST, Falcon, MDT.

Forget associated. No Warrior / Lone Peak house pages.

## 5. Honest after Worker 1e98c88d

Done: Coming Soon ON. IBI lathe dests off IBI house. Customise stock tiles Grayboe / Hardy / ARC Xylo.

Not done: HST hero still MDT field shot (`brand-sales.ts` wins). ARC CdG 3D render still on ARC house. VOERE crop cards still on. `Warrior G7` still in customise JS once.

Fail-closed: empty slot > bad still. No invent. IBI BLACKBG stays quarantined. No public formula.

## 6. Source map

- `src/lib/coming-soon-gate.ts`
- `src/lib/brand-house.ts`
- `src/lib/brand-sales.ts` ← next cut
- `src/lib/ibi-house.ts`
- `src/lib/rifle-builder.ts`
- `src/components/rifle-configurator.tsx`
- `wrangler.jsonc`

## 7. Held until he types it

RELEASE · QBO · Specials · merge 10 · go (brand-sales stills)

Do not rebuild Tervory. Do not wire CN into Tervory puller. USA VPS = presence not a second brain.

## 8. Resume line

Resume Custom Nation from `00-HANDOVER-CUSTOM-NATION-FULL-2026-09-21.md`. Live Worker `1e98c88d` on Cloudflare `custom-nation` / customnation.co.za. Coming Soon ON. VPS `ammosync@41.222.36.225` tree `/srv/ammosync/workspaces/custom-nation/work/launch-now` on `cursor/cn-live-houses-config-20260921` @ `d9e929a`. PR 10 draft. hermes-cn :8647 zero Telegram. Next: brand-sales HST/ARC/VOERE stills. No invent. No RELEASE.
