# Real staff acceptance — Coming Soon deployment

The owner directed publication with everything kept behind Coming Soon. The integrated CMS and inbox are deployed; the public site and enquiry form remain closed. Local synthetic acceptance passed. A real account owner must perform the Google check; do not share credentials, cookies, tokens, codes or customer-message contents in chat.

1. Open https://custom-nation.zenas-capetown.workers.dev/auth/staff and sign in using an allowlisted Google account. Complete Google/2FA directly.
2. In Operations, verify the actual staff identity and open Website content. Confirm it loads entries without 503. Open General enquiries and confirm the protected inbox loads. Do not submit a live test enquiry; the public form is deliberately closed.
3. For full editor acceptance, create a clearly labelled temporary news article with only neutral synthetic editorial text (no customer details, product transaction, availability or financial claims). Save a draft, reload and reopen it. Check retained content, revision and staff attribution.
4. Publish the saved article. In the same signed-in browser, open `/api/public/content`; verify the publication. An incognito request must return 503 while Coming Soon is on. Public news pages remain redirected, deliberately.
5. Save a newer draft and verify the signed-in publication still contains the previous published text. Open the entry in two tabs; save one and verify the older tab reports a revision conflict instead of overwriting it.
6. Unpublish the acceptance article. Verify it disappears from the signed-in publication projection but remains a draft in the editor. Do not delete database rows for cleanup; this editor has no delete action.
7. Sign out. Verify `/api/content` returns 401 and Operations redirects to sign-in. A non-allowlisted real Google account must be denied. Do not change the allowlist for this test.
8. Report pass/fail and the affected step, without private content or authentication material.

No real Google account session was fabricated or used by Task 3. The public launch gate must not be removed without a new owner instruction.
