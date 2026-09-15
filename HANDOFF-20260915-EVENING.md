# Custom Nation handover — 15 September 2026 evening

Do not treat this file as a completed restoration. It is the live state after the recover thread.

## What to open

- Public homepage (Coming Soon): https://customnation.co.za/
- Build Your Rifle: https://customnation.co.za/customise
- SA–USA launch: https://customnation.co.za/usa
- Staff: https://customnation.co.za/auth/staff then /operations
- Worker alias: https://custom-nation.zenas-capetown.workers.dev

## Git and VPS

- Repo: zenascapetown-code/custom-nation-preview (private)
- Branch: recover/original-plus-latest-20260915
- Live checkout: /srv/ammosync/workspaces/custom-nation/work/launch-now
- Leave launch-release and preview-repair-20260915 untouched
- Worker name: custom-nation
- D1: custom-nation-d1

## Last known deploys

- Builder + quote buttons: e565a636-d74e-4268-ba74-b08c786ea131
- Builder funnel / four barrel brands: 5dd8d4b6-1051-4149-892b-2dbccaa26456
- USA files uploaded: fbb98329-6972-49e2-b08f-f48710818f27
- USA page must use src/lib/usa-data.json directly. If /usa still says Published website content is unavailable, that patch was not deployed.

## Live and working

- Homepage Coming Soon stays on
- /customise Build Your Rifle, seven steps, required name/email/phone/city + terms
- Quote requests in Operations with person details
- Deny / Send quotation / Accept and open journey / Send to QuickBooks
- QuickBooks connected (qbo=connected). Send to QuickBooks creates customer + estimate
- Delivery updates / journey API on the Worker
- CMS Website content tab
- Google staff sign-in

## Intentionally not live

- Full public catalogue / brand directory (Coming Soon)
- Seven exclusive brand pages + associated page (next job)
- Hardy-locked builder on /brands/hardy
- WhatsApp OTP
- Live 19-distributor USA feed and landed-cost calculator
- Client portal notify / email after Send quotation
- New photography (do not use cut-out catalogue snapshots as heroes)

## Product rules the next thread must keep

- Do not launch the homepage
- Do not rebuild from a starter
- Do not discard launch-now or newer work
- Do not put secrets or production SQL in GitHub
- Journey checkpoints are for ALL orders in Operations
- /usa is the SA–USA supply-line launch (18-month wait, 25–40% when live, Opening Soon feed)
- Do not publish 3 FFLs / 6 stores
- Public line allowed: licensed US FFL Types 01, 07, 08, 10 to a licensed SA entity; first integrated pipeline; consumers and dealers cut middlemen
- Exclusive brands: ARC, Hardy, Grayboe, IBI, VOERE, HST Mechanik, Falcon
- Associated brands share one page
- Barrel brands on the builder: IBI, Hardy, Lothar Walther, PROOF Research only, specs required

## Secrets on the Worker (names only)

AUTH_SECRET, CUSTOM_NATION_ADMIN_EMAILS, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, QBO_CLIENT_ID, QBO_CLIENT_SECRET, QBO_ENVIRONMENT

Origin var is https://customnation.co.za

## Next work, in order

1. Confirm /usa launch page renders (not CMS error)
2. Ship seven exclusive brand pages + /brands/associated, no cropped cutouts
3. Hardy-locked builder on /brands/hardy
4. WhatsApp Business OTP when they have the token
5. USA live feed + calculator only when a real distributor account exists
