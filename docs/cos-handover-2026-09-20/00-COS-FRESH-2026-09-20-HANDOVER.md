# CoS Fresh handover — 2026-09-20 ~07:45 PT

Jonathan: this chat got slow. **New CoS thread resumes from this file.** Prior changeover: `00-COS-FRESH-2026-09-19-CHANGEOVER.md`. Agent Day pack: `00-AGENT-DAY-HANDOVER-2026-09-20.md`.

Plain language. Milestone → stop. Cogs independent. Never block one on another.

---

## Mind map (now)

```
Jonathan
├── Notion Command Brain (live)
├── @TervoryBot Telegram = Hermes Market Lab control panel (LIVE)
│   ├── Default model: xAI grok-4.6 (WORKS)
│   ├── Gemini: KEY works on AI Studio; Hermes was hitting Vertex — FIX IN FLIGHT / unfinished
│   ├── ChatGPT Pro ≠ OpenAI API credits (API key has $0) — Codex OAuth optional later
│   └── Pairing: The Tactical Nation (7676543692) approved sole user
├── Hermes ZA /srv/tervory/hermes/market-lab/ (docker hermes-market-lab)
├── Base school: WY+NV unsure first (completed packs only) — PAUSED until Gemini/Telegram solid
├── Engine scrapes: /srv/ammosync/workspaces/tervory-engine (owns state scrapes)
└── Companies: Tervory AI · AmmoSync · CN · TNGo (Notion pages)
```

---

## LIVE / do not break

| Piece | Status |
|---|---|
| `@TervoryBot` / Tervory Hermes | LIVE polling; Jonathan approved |
| Hermes container | `hermes-market-lab` on ZA |
| Model default | `xai` / `grok-4.6` |
| Secrets on VPS | `/srv/tervory/hermes/secrets/` + `compose.env` (telegram, xai, openai, gemini) |
| TELEGRAM_ALLOWED_USERS | `7676543692` |
| Engine owned-first | Running states under tervory-engine |
| Remainder board | 19 completed states; school candidates **WY+NV** (unsure first) |
| CN | Coming Soon ON · BKFC fail-closed gate |
| Notion | Command Brain + Agent Day Handover page |

SSH: `ammosync@41.222.36.225` key `/home/box/.ssh/ammosync_vps_box_ed25519`

---

## Models truth (Jonathan learning)

| Plan / key | Hermes reality |
|---|---|
| xAI API key | ✅ Works — Telegram default |
| Gemini AI Studio key | ⚠️ Key lists/models OK on `generativelanguage.googleapis.com`; Hermes routed to **Vertex aiplatform** → 403 blocked. **Fix: force `GEMINI_BASE_URL=https://generativelanguage.googleapis.com/v1beta` + use `gemini-2.5-flash` / `gemini-2.5-pro` (not retired 2.0-flash). Interrupted mid-fix.** |
| OpenAI API key | ❌ No API credits (ChatGPT Pro app ≠ API billing) |
| ChatGPT Pro 20X | Needs `openai-codex` OAuth or API credits to feed Hermes |

Telegram switch: `/model … --provider xai` (working). Gemini/OpenAI after fixes.

**Security:** Telegram bot token + xAI key were pasted in chat earlier → advise BotFather regenerate + rotate xAI when convenient.

---

## Locked rules (carry forward)

### Base tier learning
1. Smallest **completed** states only (board)
2. Undecided/unsure before rejects
3. Teachers inside **two** school states (Browserbase, Context, Browserless, OCR) then owned
4. School pair: **WY + NV** — owned-first done; ladder/teachers **not** started
5. Hermes for Base → **inside** `/srv/ammosync/workspaces/tervory-engine` (not empty hermes/base stub)
6. Market Lab Hermes stays **closed** inside Market Lab

### CN / AmmoSync
- Coming Soon ON until Jonathan go
- No public formula · BKFC craft · house photos
- AmmoSync catchphrase ≠ Tervory; colour + homepage what/why held

### Ops
- Parallel cogs
- Spend caps / kill switch before overnight Gemini grind (`hermes pause`)
- Teach-back every STOP

---

## Unfinished (new thread picks up)

1. **Finish Gemini AI Studio route** — set `GEMINI_BASE_URL`, recreate container, smoke `GEMINI_OK`, add to `/model`
2. Optional: OpenAI API credits or `openai-codex` for ChatGPT Pro path
3. Regenerate Telegram token (chat-exposed) + rotate xAI key
4. Base WY unsure school on Gemini (after Gemini works) — capped run
5. AmmoSync catchphrase + homepage
6. CN specials / craft before Coming Soon flip
7. SuperGrok “Heavy” pin if distinct model id beyond grok-4.6
8. Market Lab Telegram ingest (“ingest this” only) — later

---

## Notion

Command Brain: https://app.notion.com/p/3e1ba7f3966281d693fce59c782a8e9e?pvs=204  
Agent Day Handover: https://app.notion.com/p/3e1ba7f3966281cc8694c64064c3950e?pvs=204  

Update Notion with this file’s “Models truth” + Telegram LIVE when new CoS starts.

---

## New thread first message

> Resume from `/workspace/ammosync-checkpoints/new-chats/00-COS-FRESH-2026-09-20-HANDOVER.md`. Prior chat slow. Finish Gemini AI Studio fix first, then status.

---

*AmmoSync CoS Fresh · 2026-09-20*

## Jonathan hard locks (2026-09-20 afternoon)
- **Tervory website backend = his EVERYTHING** (Mission Control / ops hub on tervory.com Data centre + backend)
- **Telegram = phone only — NOT his workspace** (optional remote ping; never primary UI)
- **Terminal = real work surface** to explore/drive Hermes/VPS
- Obsidian agent brain still required (Notion = Jonathan only; Obsidian not shipped)
- Data centre must visualise enrichment for all uploaded states (not TX fixture feel)


## MISSING FROM FIRST HANDOVER — Jonathan 2026-09-20 08:32 PT (DO NOT DROP)

### Hermes skills base (add / develop)
Market Lab (closed): claim grounding · source→markdown+cite · schema extract · news→signal · Brave LLM Context→owned · early-warning · fail-class logger · teach-back · method promote. Teachers batch-only then owned.
Base (inside Engine): owned-first · remainder sorter · ladder climber · contact finder · dupe guard · scorecard writer · LEARNED · resume · state fleet boss · bucket runners.
Teachers for **two school states only** then owned: Browserbase · Context.dev · Browserless/owned Chromium · OCR.
Tier: smallest completed → unsure first → rejects. School: WY+NV.
Jonathan was researching OpenAI skills to add into Market Lab Hermes — wire chosen skills into skills/ folder, not chat.

### Custom Nation — still dog shit (NOT cleaned)
Fail-closed gate: house photos only · fixed frames · no dupes · photography first · sliding configurator · quiet YOUR BUILD · BKFC craft or DO NOT DEPLOY · one house colour · copy off page · Stainless Steel / Carbon Fiber full labels · no black-out BGs · photo scrollers not grids.
Coming Soon ON. LIVE = custom-nation-preview recover. Checkpoint: CN-QUALITY-GATE-FAIL-CLOSED-2026-09-19.md
Jonathan angry: configurator, brand pages, homepage, /usa copy, Pretoria voice. Day owners must finish rebuild to gate — not paper over.

### Tervory website (Jonathan yesterday + today)
Font/layout/copy still dog shit — does not match premium logo. Needs flare + hints of what Tervory does (video/story). Data centre must visualise ALL uploaded state enrichment (not TX fixture). Backend = his everything hub. Polish after board data solid — but font/layout/copy upgrade was ordered and not done.

### Independence measure
Success = Jonathan works when CoS + Cursor CA usage = zero. Hermes multi-model (Gemini+ChatGPT+xAI) + terminal + Tervory backend. Notion = notes only. Telegram = phone only.
