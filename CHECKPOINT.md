# Checkpoint — Customer journey: portal, stage emails and staff feedback — 23 December 2026

- **Branch:** `fix/customer-journey` from `24d75b3`.
- **Fault:** the client portal translated the 8 Operations stages into labels its old 10-stage tracker did not know, so every client stayed on step 1 ("Booking Confirmed"). The date, note and ticks were never sent to it.
- **Fix:** `src/lib/order-journey.ts` holds the stages in the client's words for the portal, emails and Operations. `src/components/order-journey-card.tsx` shows them.
- **Emails:** `src/lib/journey-mail.ts` (branded, HTML + text). Operations now reports whether the email was sent, lists every update, and warns when a chosen stage is not saved.
- **Also:** staff replies from Operations show in the client's Messages; uploaded ID/competency clears the "we still need" notice; a tracking read failure is shown, not hidden.
- **Verification:** `scripts/order-journey.test.mjs` covers all 8 stages; full test suite, typecheck, lint and build pass; all 8 stages walked in a browser as staff and as a made-up client.
