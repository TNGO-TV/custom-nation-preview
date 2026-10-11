# Custom Nation — brand pages after evening save

Working branch: `recover/launch-now-20260915-evening`
Base save: `18b4aa0` (USA launch page, builder, quotes, QBO, handover)

## Public rule

The site stays behind Coming Soon on purpose.

Public now:
- `/` Coming Soon
- `/customise` Build Your Rifle
- `/usa` SA–USA pipeline (source reads `usa-data.json`)
- `/operations` staff, after Google sign-in
- `/privacy`, `/auth/*`, `/api/*`

Not public, even though the pages exist in source:
- `/brands`
- `/brands/associated`
- `/brands/american-rifle-company`
- `/brands/hardy`
- `/brands/grayboe`
- `/brands/international-barrels`
- `/brands/voere`
- `/brands/hst-mechanik`
- `/brands/falcon-optics`

Do not add those paths to `coming-soon-gate.ts` until the owner opens the brand site.

## What is ready in source

- `/usa` uses `usaCopy()` / `src/lib/usa-data.json`. `requireCopy` is gone.
- Brand routes and copy are in place.
- While Coming Soon is on, a static catalogue fallback exists so a local preview does not call D1.
- No cropped catalogue cutouts as exclusive heroes.

## Exclusive pages (gated)

1. `/brands/american-rifle-company` — logo hero
2. `/brands/hardy` — carbon-hunter photograph
3. `/brands/grayboe` — halo-field photograph
4. `/brands/international-barrels` — workshop photograph
5. `/brands/voere` — logo hero
6. `/brands/hst-mechanik` — logo hero
7. `/brands/falcon-optics` — logo hero

Associated brands stay on `/brands/associated` only.

## Still later

- Open the brand gate when the owner says so
- Hardy-locked builder on `/brands/hardy`
- WhatsApp OTP
- Live USA distributor feed and calculator
- New photography for ARC, VOERE, HST, Falcon heroes
- Do not put secrets or D1 dumps in GitHub
