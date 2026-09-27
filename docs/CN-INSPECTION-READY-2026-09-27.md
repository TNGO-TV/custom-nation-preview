# Inspection-ready behind Coming Soon — 2026-09-27

Coming Soon stays on. This note is the walk for Jonathan. Nothing here flips the gate, names `/usa` products, or puts Mission First Tactical on the site.

## Live for inspection

| Surface | What you should see |
| --- | --- |
| Anonymous `/` | Coming Soon splash. Title `Coming soon \| Custom Nation`. |
| `/sale` | Shared builder (`CpqShell`). House photo, options, rand price or **Price when live**. |
| `/customise` | Same builder fields and the same quote rule. Stock is required. Action, barrel, trigger, and glass can be skipped. Button label is **SUBMIT QUOTE**. |
| Ops → Configurator | Same `CpqShell` as `/sale`. Banner: a staff sign-in does not send a shopper quote. |
| `/usa` | Four empty product shells. No brand names, no SKUs, no stocked products. |
| Price | Company 2 list price only. Unmapped lines hold the whole build (**Price when live**). No duty, VAT, or margin on shopper pages. |

### Request quote

The button enables only when all three are true:

1. A **client** is signed in (verified client session, not the staff cookie).
2. Terms are accepted.
3. A stock is chosen (Grayboe model and colour, a Hardy model, or ARC Xylo). Action, barrel, trigger, and glass may stay open.

Otherwise it stays disabled and states the missing piece: sign in, choose a stock, accept the terms, or both stock and terms.

Staff Ops smoke on 2026-09-27 left Request quote disabled because the staff Google session is not a client login. That is intentional. Do not submit a shopper quote from the staff cookie. Sign in at Client login (`/account`) on the same browser if you want to see the button enable after a stock and the terms.

## Held for Jonathan — final-changes pass

The 27 September company-2 inspection audit mapped **0** new codes. **32** codes were already mapped. `builder-books-matrix` is unchanged in this PR. Every remaining selectable builder line below is **HOLD**: Books has candidates, and none is one unique `default_code` for that builder id.

| Decision | State |
| --- | --- |
| Coming Soon flip | `COMING_SOON_ONLY` remains `true`. Full home and public `/news` stay covered. |
| Mission First Tactical on the site | Not on the splash, exclusive list, or house pages. Books rows were skipped. Site surface waits for you. |
| `/usa` brands | Empty shells only until you name products. |
| Matrix additions | None. Do not map the HOLD lines until you name a single code per builder id. |

### Already mapped (32) — leave as they are

Flagstaff colours (5), Halo colours (4, no pine chip), Core colours (6), Phoenix 2 length × colour (10), Xylo hand × length (4), Falcon S40i+ / T50i+ / Endura (`S40iB`, `T50iB`, `S1003`). Phoenix without a length still holds.

### HOLD — your final-changes list

**Hardy stocks.** Books stocks are platform SKUs (Rem, Tikka, Sako, Howa, Browning × Hunter / Tactical / Competition), not the builder models.

- `hybrid`
- `project-x`
- `project-x-hunter`
- `project-x-carbon-hunter` (`HARDY-SS-CARBON-BLANK` is a barrel blank, not this stock)

**hardy-can.** Four or more suppressor SKUs (`HARDY-SUP-COMPACT`, `COVERT`, `MAGNUM`, `STEALTH`, plus others). Not one builder id. Free-text glass is never mapped.

**ARC Coup de Grâce (`cdg`).** Many length × bolt-face × rail codes. No single code for the model.

**IBI HMB (`hmb-tactical`).** Dozens of finish and calibre variants. Builder bolt faces are not 1:1 with those SKUs.

**HST A30 (`a30`).** Books is A30s (receiver, bolt-face, barreled-action codes), not one code for the builder’s A30 line.

**Barrels.** A family blank is not a configured barrel. Hold Hardy stainless / carbon / fluted blanks, Hardy contour × length × calibre × thread, and IBI stainless, carbon, and rimfire lines (including “all available” prefits).

**Triggers.** Hold TriggerTech Diamond flat and round (single-stage vs two-stage, Pro vs plain). Hold free-text “other” triggers.

**Do not add these near-misses.** They are not builder option ids: Halo pine (`HALO1-UMC-PIN`), extra Phoenix suffixes and Tikka `PHXT3-*`, Falcon `X40iA` / `S30iB` / `X60iA`.

Wrong live rand is worse than **Price when live**. Those lines stay on hold.
