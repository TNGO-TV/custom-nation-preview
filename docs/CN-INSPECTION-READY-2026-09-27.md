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

## Held for Jonathan

| Decision | State |
| --- | --- |
| Coming Soon flip | `COMING_SOON_ONLY` remains `true`. Full home and public `/news` stay covered. |
| Mission First Tactical on the site | Not on the splash, exclusive list, or house pages. Books already has it. Site surface waits for you. |
| `/usa` brands | Empty shells only until you name products. |
| Builder↔Books lines still on hold | hardy-can, Hardy Hybrid / Project X stocks, ARC Coup de Grâce, IBI HMB, HST A30, barrels and triggers without a unique code, Eagle, Falcon X40iA. Phoenix without a length stays on hold. |

### Matrix — no new codes this pass

Mapped and unchanged: Flagstaff, Halo, Core, Phoenix (length + colour), Xylo (hand + length), Falcon S40i+ / T50i+ / Endura.

Company-2 seeds that stay **off** the builder matrix because they do not match one builder line:

- `HARDY-SS-CARBON-BLANK` — a blank, not a Hybrid or Project X stock, and not one barrel specification.
- `CN-HST-HSTA30SRECEIVERSUITABLEFORALLBOLTFACESIZ` — A30s receiver, not the builder’s HST A30 line.
- `CN-IB-ULTIMATUMDEADLINEGEN2SHORTACTIONRIGHT223` — Ultimatum Deadline, not IBI HMB.
- `X40iA` — brand tile only. Explicitly held off the glass matrix.
- `115750-BLK` — MDT DRT tile. MDT is not a builder stock family.

Wrong live rand is worse than **Price when live**. Those lines stay on hold.
