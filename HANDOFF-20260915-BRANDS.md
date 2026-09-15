# Custom Nation — brand pages after evening save

Working branch: `recover/launch-now-20260915-evening`
Base save: `18b4aa0` (USA launch page, builder, quotes, QBO, handover)

## What this follow-up does

- `/usa` reads `src/lib/usa-data.json` through `usaCopy()`. `requireCopy` is gone.
- Coming Soon stays on the homepage.
- Public now (once this commit is deployed): `/customise`, `/usa`, `/brands`, `/brands/associated`, and the seven exclusive pages.
- Brand pages use static `catalogue-data.json` while Coming Soon is on. They do not call D1.
- No cropped catalogue cutouts as exclusive heroes.

## Exclusive pages

1. `/brands/american-rifle-company` — logo hero
2. `/brands/hardy` — carbon-hunter photograph
3. `/brands/grayboe` — halo-field photograph
4. `/brands/international-barrels` — workshop photograph
5. `/brands/voere` — logo hero
6. `/brands/hst-mechanik` — logo hero
7. `/brands/falcon-optics` — logo hero

Associated brands stay on `/brands/associated` only.

## Still later

- Hardy-locked builder on `/brands/hardy`
- WhatsApp OTP
- Live USA distributor feed and calculator
- New photography for ARC, VOERE, HST, Falcon heroes
- Do not put secrets or D1 dumps in GitHub
