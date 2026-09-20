# NEXT MODEL HANDOVER — 2026-09-20 ~13:21 PT
**Give this file to the next model.** Also load MASTER + company handovers.
Do **not** re-ask Jonathan for locks already here.

## Canonical files
| File | What |
|------|------|
| `00-HARD-LOCK-MASTER-2026-09-20.md` | Absolute locks |
| `00-PROPER-HANDOVER-INSTRUCTIONS-2026-09-20.md` | Yesterday’s full plan |
| `00-HANDOVER-TERVORY-2026-09-20.md` + `00-WEEK-WRITEUP-TERVORY-2026-09-20.md` | Tervory |
| `00-HANDOVER-AMMOSYNC-2026-09-20.md` + `00-WEEK-WRITEUP-AMMOSYNC-2026-09-20.md` | AmmoSync |
| `00-HANDOVER-CUSTOM-NATION-2026-09-20.md` | CN |
| `00-HERMES-CUSTOM-NATION-2026-09-20.md` | **hermes-cn** stand-up |
| VPS copies | `~/` and `/srv/ammosync/checkpoints/cos-hard-save-2026-09-20/new-chats/` |

SSH: `ammosync@41.222.36.225` · key on box `/home/box/.ssh/ammosync_vps_box_ed25519`

---

## Who Jonathan is / how to talk
- Gives commands **once**. No echo, no re-ask, no status spam.
- **Questions only** when you need a click only he can do (billing, merge, 2FA, live proof, RELEASE).
- Do **not** invent deploys or wake Day bots unless he typed it in **that** thread.
- Trust is damaged: AmmoSync shipped Tervory voice/demo as live; Day bots burned Super Grok usage. Own mistakes; don’t soft-pedal.

---

## Surfaces (never confuse)
| Surface | Role |
|---------|------|
| Tervory `https://tervory.com/app` | Mission Control / product brain |
| Laptop terminal | Hermes workspace — one pane per cog |
| Telegram | Phone docs/reading **only** — not HQ |
| Notion | Notes only — not MC / not build |
| Obsidian | Agent vault skeleton — **app not installed** |
| Day Grok bots | Coordinate / STOP only |
| **Hermes on ZA** | Does the work |

**Fuck BotFather** for standing up more bots. Tervory + terminal = control route.

---

## Hermes map (LIVE)
| Cog | Port | Home |
|-----|------|------|
| Market Lab | :8642 | `/srv/tervory/hermes/market-lab` — **closed box**; fuck-all Day-bot usage |
| Base | :8643 | Engine `…/tervory-engine/hermes` — scrapes = Hermes only, not Day bots |
| Tiger | :8644 | soft series on Day bot **PARKED**; ZA-owned path; no US browser |
| Infra | :8645 | health / pulse |
| Site | :8646 | MC / tervory-site |
| **Custom Nation** | **:8647** | `/srv/ammosync/workspaces/custom-nation/hermes-cn/` — **NEW** |

**NO CROSSOVER** — own container, memory, keys. Never share ML `@TervoryBot` token.

### hermes-cn (next model focus if CN work)
```bash
# laptop tunnel
ssh -i <key> -N -L 8647:127.0.0.1:8647 ammosync@41.222.36.225

# talk on VPS
docker exec -it hermes-cn hermes -z "…" -m grok-4.6 --provider xai
```
- Zero TELEGRAM_* in compose.env
- Model smoke may FAIL if xAI/OpenAI credits empty — container still Up
- CN rules in its MEMORY: Coming Soon ON, fail-closed, no public formula, AmmoSync≠Tervory

---

## Company truths

### Tervory
- MC + second brain on tervory.com
- Publish site from VPS: `cd /srv/tervory/workspaces/tervory-site` · config `wrangler.jsonc` ·  
  `export CLOUDFLARE_API_TOKEN="$(cat /srv/tervory/secrets/cloudflare_api_token)"` · `npx wrangler deploy`  
  **Never paste the token into chat.**
- Current WIP branch seen: `mc-command-desk-2026-09-20` (may have dirty html.ts/index.ts)

### AmmoSync (**≠ Tervory**)
- Catchphrase: **Buy Ammo Smarter. Trade It Easier.** Never Tervory’s “If it exists we will find it.”
- No fake live U.S. prices / FFL counts; demo/seeded when unsure
- Stripe **TEST**; production capture **OFF**; unsigned money fail-closed 401/403
- Hermes **not attached** to AmmoSync Worker — never imply it is
- HOLD merges were Jonathan-only; do not re-ask
- No hermes-ammosync yet (isolate on same ZA box later if he goes)

### Custom Nation
- Live: `custom-nation-preview` · `recover/launch-now-20260915-evening`
- VPS worktree: `/srv/ammosync/workspaces/custom-nation/work/launch-now`
- **`COMING_SOON_ONLY = true`** — do not flip
- Tip includes house photos M18–M32 + associated brands removed M33 + docs
- IBI carbon **BLACKBG quarantined**
- Held: QBO Connect · Specials · Coming Soon RELEASE
- Prefer **hermes-cn** for CN workhorses — not Day bots

---

## Hard DO / DON’T for next model

**DO**
- Read MASTER every wake
- Default heavy work to Hermes (esp. hermes-cn for CN)
- Keep Coming Soon ON
- Fail-closed / honesty if unsure
- Quiet STOPs; questions only for real clicks

**DON’T**
- Invent deploys or wake Day bots without his typed order
- Re-ask locks / dump status
- US browser / Browserbase / BotFather spam
- Day-bot scrapes or Tiger soft series
- Ship Tervory voice as AmmoSync
- Print secrets / API tokens
- Flip Coming Soon or Stripe production capture

---

## Resume one-liner (paste to next model)
> Resume from `00-NEXT-MODEL-HANDOVER-2026-09-20.md` + MASTER. Hermes = worker (CN = :8647 hermes-cn). Day bots idle unless Jonathan types in that thread. AmmoSync ≠ Tervory. Coming Soon ON. No invent deploys. Questions only for real clicks.

*AmmoSync CoS Fresh · next-model handover*
## Terminal desk build (Heavies)
- Brief: `00-BUILD-TERMINAL-DESK-HEAVY-2026-09-20.md`
- CoS checkpoint: `00-COS-CHECKPOINT-NEW-THREAD-2026-09-20-1430.md`
