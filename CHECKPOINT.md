## CN-17 account and staff page isolation

Private routes omit the public chat script. Navigation from a document with the widget starts a fresh document before private views mount. The browser fixture intercepts external requests locally and checks both cold loads and navigation. No changes to credentials or authorization.

# CN-11 account lifecycle

Claim each valid verification generation before changing the account. Fail closed if the email binding changed or a later write fails. Request a new code after an interrupted claim. Existing maintenance expires abandoned challenges. Sign-out requires a same-origin POST and a confirmed response before the UI redirects. Synthetic tests only. No new transport, schema, credentials or deployment.

# Local newsletter privacy checkpoint

Independent of #183. Shipping base 3968c82a. Public requests only create a local identity when absent. No existing row can be edited by a public request. A receipt is identical for first and repeat submissions. The public response omits the old membership hint. The site's client uses only ok.

## CN-02 role evidence

Only list staff returned by the existing settings endpoint. A missing role label is unassigned. Stored labels do not control access. The current server allowlist and the separate custodian rule remain in force. No role matrix or privilege change has been inferred.

## Newsletter release limits

No staff mail, CRM calls, retries, renewal, delivery tables, replay, or new credentials. No migration or historical changes. Keep downstream work held until tenant and destination binding, durable idempotency, withdrawal ordering and trusted confirmation are independently verified. Do not merge the older #183 branch over this change.

The CN-19 follow-up bounds the public newsletter body at 4,096 UTF-8 bytes before parsing and cancels unfinished reads at ten seconds or disconnect. A declared length can reject early. Failed reads never reach rate-limit or identity storage. This is independent of delivery, consent state and file uploads.

Includes the same offline CI, editor and browser regression corrections as #183, including the price-free contract from #143. Test data stays local to the runner. Release still requires independent approval.

## CN-05 article draft editing

Existing news drafts require the loaded revision on save. Revision zero is create-only. A single D1 batch writes the draft, history event and media index. On a conflict the editor retains local edits and offers the latest draft for manual comparison before resubmission. No publication, scheduling, import or rollback changes. Existing editor tabs should reload after copying unsaved work.

# Checkpoint — Staff alerts that can't go missing — 23 December 2026

- **Branch:** `fix/staff-alerts` (#173) and `fix/staff-alert-backoff`. Asked for by Jonathan, 22 Dec 2026, after sales@ refused the alert about a new quote on 19 December.
- **Who gets what:** new and accepted quotes go to sales@ and info@, as separate emails. Other staff alerts still go to sales@, sign-ups to members@. `CN_STAFF_NOTIFY_TO` overrides both lists.
- **Refused alerts:** every staff alert is kept in `cn_staff_alerts` (schema version 3, additive) for 30 days. When Cloudflare reports a refusal, the alert goes out again at once: through the Hostinger mailbox with a line saying why, or through Cloudflare if Hostinger is down. After a second refusal the Cron Trigger waits longer each time, eight tries in all.
- **Where staff see it:** Operations → Settings → health checks, "Staff Alert Emails" and "Backup Email (Hostinger)".
- **Cloudflare account setup (not in wrangler.jsonc):** queue `custom-nation-mail-events`, Email Sending subscription for bounced, failed and rejected mail, and the Worker `custom-nation` as consumer.
- **Open:** on 22 December Hostinger refused the saved backup key (401), so there is no independent backup until a new key is saved on the Worker.
- **Limits:** client emails are not sent again. A refusal of the Hostinger copy is not reported back to the site.

## CN-20 portal profile lookup

The session is checked before loading workspace data. Portal reads never provision or refresh profiles. Missing or conflicting identity bindings return the existing unavailable state. Existing profile sync remains responsible for provisioning. Paging and synchronization redesign remain separate.

## CN-17 legal notice rendering

The legal notice renderer permits Markdown formatting, root paths, fragments, HTTPS, mail and phone links. Embedded HTML and images are excluded. Unsupported link labels remain text. The browser test uses a synthetic privacy notice on loopback. No legal copy or published records changed. Separate third-party script and response policy work remains.

## CN-19 account request reading

Use the newsletter parser’s bounded stream reader for client authentication JSON. Count 16,384 UTF-8 bytes on account routes and 4,096 on newsletter requests. Both cancel stalled input at ten seconds. Oversized account bodies return 413, interrupted reads return 408, and invalid input never reaches challenge storage. No schema, permission, delivery or verification mechanism changes.

## CN-15, CN-21 and CN-22 operations evidence

The news health card now reads existing typed sync history. It distinguishes empty, delayed, unreadable, partial and failed runs without returning article titles or raw errors. It treats results older than the documented 30-minute timer interval as stale. No import or wake-up is initiated. The newsletter receipt uses a persistent status region. Local development inherits the documented loopback setting. Only dev:sandbox explicitly requests all interfaces. Offline CI checks the actual listener.

## CN-17 private response policy

Account and staff GET and HEAD responses, including redirects, use private no-store, same-origin referrers or stricter, no MIME sniffing and a same-origin document base. Preserve stricter policies and keep case variants out of shared edge caching. Public document behavior and access decisions remain unchanged.

## CN-19 staff media input

The existing 1,400,000-byte staff media limit applies during reads, including imported image responses. Each binary transfer has a 30-second deadline. Metadata JSON uses 16,384 bytes and ten seconds. Both staff upload controls encode the filename in a request header instead of the URL. Older tabs retain compatibility. No new storage, publication or access permissions.
