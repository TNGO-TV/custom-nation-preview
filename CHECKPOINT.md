# Newsletter consent checkpoint

Shipping base #182. CN-01 and CN-08 preserve suppression and store separate transport outcomes. Only the dedicated Custom Nation newsletter binding is accepted. A changed destination, withdrawal, ambiguous timeout or missing configuration holds delivery. A repeated local request permits one bounded retry after HTTP 503 with the same idempotency key. No historical backfill or scheduled replay.

Before release, verify server-side idempotency and tenant binding in Tank, D1 batch semantics, and the independent confirmation authority. No public renewal route, deployment, activation or sends. All operating holds remain.

# Checkpoint — Staff alerts that can't go missing — 23 December 2026

- **Branch:** `fix/staff-alerts` (#173) and `fix/staff-alert-backoff`. Asked for by Jonathan, 22 Dec 2026, after sales@ refused the alert about a new quote on 19 December.
- **Who gets what:** new and accepted quotes go to sales@ and info@, as separate emails. Other staff alerts still go to sales@, sign-ups to members@. `CN_STAFF_NOTIFY_TO` overrides both lists.
- **Refused alerts:** every staff alert is kept in `cn_staff_alerts` (schema version 3, additive) for 30 days. When Cloudflare reports a refusal, the alert goes out again at once: through the Hostinger mailbox with a line saying why, or through Cloudflare if Hostinger is down. After a second refusal the Cron Trigger waits longer each time, eight tries in all.
- **Where staff see it:** Operations → Settings → health checks, "Staff Alert Emails" and "Backup Email (Hostinger)".
- **Cloudflare account setup (not in wrangler.jsonc):** queue `custom-nation-mail-events`, Email Sending subscription for bounced, failed and rejected mail, and the Worker `custom-nation` as consumer.
- **Open:** on 22 December Hostinger refused the saved backup key (401), so there is no independent backup until a new key is saved on the Worker.
- **Limits:** client emails are not sent again. A refusal of the Hostinger copy is not reported back to the site.
