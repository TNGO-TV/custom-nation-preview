# Custom Nation Hermes — stand-up (isolated, terminal only)

**Date:** 2026-09-20 · **Owner:** Custom Nation Day · **Order:** Jonathan — escape Day-bot lie/burn circle  
**Filed ~13:19 PT**

---

## Result

| Item | Value |
|------|--------|
| Home path | `/srv/ammosync/workspaces/custom-nation/hermes-cn/` |
| Container | `hermes-cn` |
| Host port | `127.0.0.1:8647` → container `8642` |
| Image | `nousresearch/hermes-agent:latest` (v0.21.3) |
| Memory volume | `./data` → `/opt/data` (**own disk only**) |
| Telegram | **NONE** — zero `TELEGRAM_*` keys; BotFather parked |
| Compose project | `hermes-cn` (no collision with ML/Base/Tiger/Infra/Site) |

**Path choice:** `…/custom-nation/hermes-cn` (not under `work/launch-now/`) so Docker home stays out of the live Worker/app tree while still inside the Custom Nation workspace.

---

## Isolation (verified)

| Sibling | Port | Data path |
|---------|------|-----------|
| hermes-market-lab | 8642 | `/srv/tervory/hermes/market-lab/data` |
| hermes-base | 8643 | `/srv/ammosync/workspaces/tervory-engine/hermes/data` |
| hermes-tiger | 8644 | `/srv/tervory/workspaces/tervory-tiger/hermes/data` |
| hermes-infra | 8645 | `/srv/tervory/workspaces/tervory-infra/hermes/data` |
| hermes-site | 8646 | `/srv/tervory/workspaces/tervory-site/hermes/data` |
| **hermes-cn** | **8647** | `/srv/ammosync/workspaces/custom-nation/hermes-cn/data` |

No shared volumes. Unique `API_SERVER_KEY`. Model keys duplicated from Site `compose.env` (XAI / GEMINI / OPENAI). **Never** copy Market Lab Telegram token.

---

## Seeded memory (`data/memories/`)

- `USER.md` — Jonathan / CN cog; live = preview recover branch; Coming Soon ON; terminal only  
- `MEMORY.md` — hard rules: Coming Soon ON, fail-closed gate, no public formula, preview recover live path, AmmoSync≠Tervory, Day bots coordinate only, no Telegram, no Worker/PR/AmmoSync touch without named go  

---

## Smoke

| Check | Result |
|-------|--------|
| `docker ps` hermes-cn Up on `127.0.0.1:8647` | **OK** |
| `hermes gateway status` → Gateway running | **OK** |
| `gateway_state.json` → `running` + `api_server.connected` | **OK** |
| CLI `hermes -z "Reply exactly: HERMES_CN_OK" -m grok-4.6 --provider xai` | **FAIL** — xAI billing/credits exhausted (shared key) |
| CLI openai / gemini alternates | **FAIL** — OpenAI credits exhausted; Gemini key/permission blocked |

Infra stand-up is green. Model round-trip needs Jonathan to top up / fix provider billing (same keys as other Tervory cogs). Container stays usable once credits return — no redeploy required for that.

---

## How Jonathan opens from laptop

### 1) SSH tunnel (own terminal tab — leave running)

```bash
ssh -i <your-key> -N -L 8647:127.0.0.1:8647 ammosync@41.222.36.225
```

Use **8647 only** for Custom Nation (not 8642–8646).

### 2) Talk on the VPS (terminal centre until BotFather)

```bash
ssh -i <your-key> ammosync@41.222.36.225
docker exec -it hermes-cn hermes -z "hello from Custom Nation" -m grok-4.6 --provider xai
```

Smoke when credits are back:

```bash
docker exec hermes-cn hermes -z "Reply exactly: HERMES_CN_OK" -m grok-4.6 --provider xai
```

### 3) Recreate / restart (this cog only)

```bash
cd /srv/ammosync/workspaces/custom-nation/hermes-cn
docker compose -p hermes-cn up -d
```

---

## DO NOT (this stand-up honored)

- Flip Coming Soon / release wall  
- Deploy Worker  
- BotFather / Telegram wiring  
- Touch AmmoSync product  
- Merge PRs  
- Print secrets / share ML Telegram token  

---

## Related

- Pattern: Site Hermes `SITE-HERMES-LAPTOP-TERMINAL-2026-09-20.md`  
- Every-cog lock: `00-HERMES-EVERY-COG-2026-09-20.md`  
- Hard lock: `00-HARD-LOCK-HERMES-TERVORY-2026-09-20.md`  
- Live CN tree: `/srv/ammosync/workspaces/custom-nation/work/launch-now`  

**SUCCESS (infra):** hermes-cn Up on :8647, isolated, checkpoint filed, tunnel one-liner ready.  
**OPEN:** model CLI smoke blocked on provider billing — not a container failure.
