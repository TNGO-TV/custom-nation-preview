# Task 2 — content and media review

Reviewed 15 September 2026. Owner review is still required. This is an informational presentation pass, not a service launch or confirmation of commercial terms.

## Sources and editorial decisions

Earlier evidence was read from the separate, unchanged source checkout: `docs/BRAND-CONTENT-GAPS-20260910.md`, `docs/brand-inventory.md`, and the restored editorial data in this worktree. Current checks used the primary sources below. Search/extraction failures are not treated as confirmation.

| Exclusive partner | Evidence checked | Result in the public draft |
| --- | --- | --- |
| American Rifle Company | [Custom Nation introduction](https://customnation.co.za/Custom-Nation-Precision-Rifle-Works/) retrieved | Restore engineering philosophy, local relationship ambition and **Coup de Grâce-only** warranty attribution. Omit manufacturing opening date, delivery dates, stock and prices. Full warranty terms and local process remain unknown. |
| Hardy Rifle | [Manufacturer background](https://www.hardyrifle.com/about-us) retrieved; earlier Custom Nation Hardy review; current local source page returned verification challenge | Retain Dan Hardy, the manufacturer's 2008 date, Palmerston North/Manawatu, team/craftsmanship, and the historical Hunting Experience. Do not imply current experience dates, bookings or accommodation availability. |
| Grayboe | [Company history](https://www.grayboe.com/pages/the-company), [About](https://www.grayboe.com/pages/about-us) retrieved; current Custom Nation Grayboe timed out | Restore family/manufacturing story, distinguish 2014 development from 2016 public launch. Remove blanket compatibility, material and availability assertions. Retain IBI collaboration only as an unconfirmed historical proposal. |
| IBI Precision Systems | [Current manufacturer site](https://ibiprecision.com/) retrieved (internationalbarrels.com redirects there); earlier Custom Nation IBI review, current local source unavailable | Retain Canadian workshop and Custom Nation's attributed SHOT Show 2026 meeting story. Workmanship coverage is attributed to the earlier centrefire introduction, with terms/duration/local process unconfirmed. Workshop pictures are not finished-product depictions. |
| VOERE | [Current manufacturer website](https://voere.com/) retrieved; history page had no usable history text; earlier Custom Nation presentation | Retain Kufstein/Austrian heritage and wider precision engineering. Remove the unverified 1965 move date and dated availability language. Preserve existing named range photographs. |
| HST Mechanik | [Manufacturer team](https://www.hst-systeme.com/en/hst-das-team) retrieved | Restore Hahn family / Hahn Mechanik connection and Wolfgang Hahn's sporting interest. Keep owner-selected HST Mechanik label. Do not infer product availability or service promises. |
| Falcon Optical Systems | [Custom Nation optics page](https://customnation.co.za/Optics/) retrieved; manufacturer homepage unavailable | Restore selection story. UK testing and warranty attribution remain specific to S40i+ and Endura S10i+, never silently extended to T50i+. Remove unverified founder/date and blanket UK QC claims. |

Exclusivity and ordering are **owner-specified**, recorded in START-HERE and the earlier inventory, not independently verified contracts. Homepage order remains ARC, Hardy, Grayboe, IBI, VOERE, HST, Falcon. All nine associated entries retain their slugs, descriptions, original marks and shared-page anchors: Borden, CRB, Faxon, Lone Peak, Lothar Walther, PROOF, Terminus, TriggerTech and Warrior. Their historical source inventory is in the earlier `docs/brand-inventory.md`; this pass does not certify current stock or contractual relationships.

## Copy and service decisions

- Homepage and SA–USA news no longer assert live ordering, 30% savings, 30/14-day delivery, permit counts, FFL types, first-ever APIs, included paperwork or production account security. Those claims were not established by the handoff.
- Homepage client-experience text describes the owner's **planned** staff-confirmed checkpoints. It does not say notifications or online account services are operational.
- SA–USA has a substantive background/status/contact page. No empty product slots, fake process, landed-cost examples or editor instructions appear publicly. The existing page data shape and optional steps/quotes rendering are preserved. Empty product-slot scaffolding is removed from presentation.
- About uses only the supplied Custom Nation / international portfolio brief. Contact uses the email and phone present in the handoff and current original-site extraction. Street address/postcode and visiting hours remain unpublished pending confirmation.
- News copy is aligned with the same decisions. Historical article slugs/dates are retained; dates are seed editorial dates, not an independent launch record.
- Brand background, relationship and support caveats are stored in the existing editable `story[]` field; no new API/schema contract is introduced. Static data and both seed stages match. Existing seed record status/revision metadata is retained; `published` in the seed is a technical stage, not a claim of owner approval or live deployment.

## Media decisions

`src/components/brand-media-data.json` records presentation classification, source, alt text and dimensions by existing asset path. The CMS photo contract remains `{src, caption}`. An unknown staff-uploaded image uses contain sizing, rather than assuming it is a lifestyle photograph.

- Homepage: only seven actual exclusive marks. Brand headers use an actual logo when no suitable hero photograph is available, rather than an empty photography slot.
- Hardy/Grayboe: restored existing hero/field/studio images and eight optional film links. Captions describe actual subjects; Hardy's `hybrid-action.jpg` shows the full rifle by a rock face, while `hybrid-studio.jpg` is an action/optic detail. Despite their filenames, `hybrid-ferns.jpg` shows a presentation case, `hybrid-detail.jpg` and `hybrid-forest.jpg` are studio side views, and `phoenix-field.jpg` shows a shooter. All captions/classifications follow visual inspection.
- IBI: three workshop images explicitly labelled as workshop context, with square display geometry.
- ARC/HST/VOERE/Falcon: product imagery shown with contain sizing, preserving the complete composition. The gallery heading is neutral (“A closer look”), rather than labelling product images as field photography.
- Hardy/Grayboe collection: reuse existing reduced photographs. Hardy’s 11.7 MB studio original is replaced in display by its 144 KB derivative. Grayboe’s three original stock images use existing display JPGs. Originals remain untouched.
- Falcon: use existing display PNGs in `/images/configurator/` in the informational gallery and collection, replacing 1.5–3.4 MB originals. The path name is an asset folder only; no configurator behavior is changed. Originals remain untouched.
- Films: click to load YouTube embeds, no autoplay; visible external fallback link; native controls and `preload="none"` for an optional local MP4. Existing optional film URLs are preserved. External provider playback and publication rights still need owner review; local UI checks do not prove global playback availability. Historical “arriving” film is not a current stock announcement.
- Seven inherited Hardy suppressor collection rows used a logo in the seed but product imagery in static data. Their media now matches; unverified performance/dimension claims in the static descriptions are replaced by neutral range introductions.
- Existing image dimensions are checked against browser natural dimensions during final validation. All media originals remain untouched; no new generated artwork or logos.

## Owner decisions / release dependencies

| Affected page | Still needed |
| --- | --- |
| ARC | Full Coup de Grâce warranty terms/local service process; any future manufacturing announcement. |
| Hardy | Current Hunting Experience scope/dates and approved film/media rights. |
| Grayboe / IBI | Whether the proposed collaboration launched; avoid treating historical plans as current commitments. |
| IBI | Workmanship-guarantee terms, duration and South African support procedure. |
| HST | Confirm preferred public label if it differs from owner-selected HST Mechanik. |
| Falcon | Full model-specific warranty/service terms, local process; T50i+ coverage not established. |
| Contact | Approved visiting address, postal code and hours (earlier sources disagree on 0002/0084). |
| Homepage / SA–USA / news | Approved service launch scope, legal entity/licence claims, delivery statements and any savings calculation. Current copy withholds them. |
| All brands/media | Owner sign-off on relationships, copy and use rights; manufacturer background does not establish local availability. |
| Homepage / navigation / footer | Inherited builder still advertises “Order your dream rifle” and links to `/customise`; account links and newsletter forms also remain. **Task 3 must assess/gate unfinished actions with their implementation owners before informational launch.** This task does not modify their behavior or claim they work. |
| Public content editing | Task 1 must integrate/persist the matching seed data and verify actual publication. No route loaders, APIs, authentication, migrations or editor contracts were changed here. |

Coming Soon must stay committed as enabled. Task 3 alone owns integration, the production gate, deployment and final release acceptance.
