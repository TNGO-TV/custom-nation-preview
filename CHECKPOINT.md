# Checkpoint — Staff alerts that can't go missing — 23 December 2026

- **Branch:** `fix/staff-alerts`, on top of store fixes (#172). Asked for by Jonathan, 22 Dec 2026, after sales@ refused the alert about a new quote on 19 December.
- **Who gets what:** new and accepted quotes go to sales@ and info@, as separate emails. Other staff alerts still go to sales@, sign-ups to members@. `CN_STAFF_NOTIFY_TO` overrides both lists.
- **Refused alerts:** every staff alert is kept in `cn_staff_alerts` (schema version 3, additive) for 30 days. When Cloudflare reports a refusal, the alert goes out again through the Hostinger mailbox with a line saying why. If both routes fail, the Cron Trigger keeps trying, eight tries in all.
- **Where staff see it:** Operations → Settings → health checks, "Staff Alert Emails".
- **Cloudflare account setup (not in wrangler.jsonc):** queue `custom-nation-mail-events`, Email Sending subscription for bounced, failed and rejected mail, and the Worker `custom-nation` as consumer.
- **Limits:** client emails are not sent again. A refusal of the Hostinger copy is not reported back to the site.
