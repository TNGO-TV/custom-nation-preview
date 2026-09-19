# Checkpoint — CN M12: homepage / house launch-ready

Updated 19 September 2026.

## LIVE pointer

- Repo: `zenascapetown-code/custom-nation-preview`
- Branch for this work: `cursor/cn-m12-homepage-house-bb09` → `recover/launch-now-20260915-evening`
- VPS (CoS deploys later): `/srv/ammosync/workspaces/custom-nation/work/launch-now`
- Domain: customnation.co.za
- See **AGENTS.md** for locked rules.

## What we found

The house restructure is already on this tree. We adapted that work rather than rewriting the homepage.

- **44d1279** — Hero: “Custom Nation. Built on excellence.”
- **6231e32** — Homepage intro, stacked brand strips, SA–USA band
- **5bc270d** / **ab90a17** — Coming Soon homepage / gate back on
- **dc71d6f** / **41cd1fd** — Cream/ink/red house, photographs first

Paint matching studio is **not** in this repo’s history and is still gone. No `/studio`, no paint-matching route, no CTA.

M10 only deepened `/usa`. Coming Soon copy was still website-migration language (“The new Custom Nation site”, “while the public pages finish”). Nav labels were “Our Brands / Build Your Rifle / Client login” on the splash and missing Login on the inner-page header.

## This milestone (M12)

- Coming Soon homepage now reads as a precision rifle house, not a “new website” holding page. Headline from **44d1279** kept.
- Full-home file copy tightened for the later gate flip. Leftover “Why Choose Us / latest trends” stay gone. The 20–30% shelf line is off the homepage files.
- Top chrome is one header: **Brands / Customise / SA-USA / Login**. Same labels on `/`, `/brands`, `/customise`, `/usa`.
- `COMING_SOON_ONLY = true`. Gate not flipped.
- `/news` is still **not** allowlisted. Operations → News still saves and publishes. Launch flip steps are in `docs/GO-LIVE.md`.
- No public formula strip on the house. Brand houses not wiped.
- No deploy. Draft PR for CoS only.

## /news launch flip (short)

1. When Jonathan says open the house: set `COMING_SOON_ONLY` to `false`. That opens `/news` with the rest of the house.
2. Do **not** add `/news` to the Coming Soon allow-list unless he asks for news-only.
3. After the flip: check a published article on `/news`, its detail page, and the homepage latest-three band.

## STOP

One milestone done. Do not merge, deploy, or start the next milestone until Jonathan (or CoS) says so.
