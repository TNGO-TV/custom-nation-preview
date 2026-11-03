# Hostinger Agentic Mail — Custom Nation Worker

Do not deploy from this note. CN Ops Loop Fresh deploys only when Zenas says go.
Do not put the API token in git, logs, or this file.

## What is wired

- From mailbox: `jonathan@tervory.tech` (the only mailbox on this token; `GET /api/v1/me`).
- USA purchase-order mail To: `accounts@customnation.co.za` only.
- Other `email.*` jobs (client quotes, invoices, order-confirmed) stay blocked: "Email delivery is not connected yet."
- WhatsApp / SMS unchanged. Coming Soon unchanged. No card charges.
- Since 3 Nov 2026 Odoo is removed: every site email goes through this Hostinger mailbox only. Replies go to `sales@customnation.co.za`.

`ops/journey-usa-steps-20261003` records a purchase order and does **not** enqueue `email.usa-po` (it says record only). After that branch merges, enqueue `email.usa-po` with `{ to: "accounts@customnation.co.za", purchaseOrder, journey, client, email, phone, city, build }` and do not tell the client the mail was sent until `process-outbox` marks the job `done`. Local preview `send-purchase-order` already enqueues that job.

## API

- Docs: https://docs.hostinger.com/emails/agentic-mail
- Spec: https://github.com/hostinger/mail-api (`openapi.json`)
- Interactive: https://api.mail.hostinger.com
- Auth: `Authorization: Bearer <HOSTINGER_AGENTIC_EMAIL_API_KEY>`
- Discover mailbox: `GET https://api.mail.hostinger.com/api/v1/me` → `data.mailboxes[].resourceId` and `address`
- Send: `POST https://api.mail.hostinger.com/api/v1/mailboxes/{mailboxResourceId}/send`
- Body: `{ "to": ["accounts@customnation.co.za"], "subject": "...", "text": "...", "displayName": "Custom Nation" }`
- Success: **204** empty body, copy saved to `INBOX.Sent`
- Current mailbox resource id (not a secret): `AC5a6588342111f72295009e8609cc`

The domain `customnation.co.za` is **not** on this token. Mail will not come from `sales@` or `accounts@` until that mailbox exists in Hostinger and the token is scoped to it. DNS for customnation.co.za was not verified from this change.

## Ops: set secrets, then deploy with --keep-vars

From the repo root, worker name `custom-nation`. Do not echo the key.

```sh
printf '%s' "$HOSTINGER_AGENTIC_EMAIL_API_KEY" | npx wrangler secret put HOSTINGER_AGENTIC_EMAIL_API_KEY
printf '%s' 'AC5a6588342111f72295009e8609cc' | npx wrangler secret put HOSTINGER_MAILBOX_RESOURCE_ID
npm run deploy
```

`npm run deploy` is `wrangler deploy --config .output/server/wrangler.json --keep-vars`.
Build first (`npm run build`) so `.output/server/wrangler.json` exists. `--keep-vars` keeps the existing Coming Soon / public origin vars.

If the key is only in the shell that ran this task, paste it into `wrangler secret put` on the Ops machine. Never commit `.dev.vars`.

## Smoke test (after secrets are on the Worker)

1. Do not mail `accounts@` until this branch is reviewed.
2. Optional API check from a machine that has the key, to the owner mailbox only:

```sh
# prints status only — do not add -v, do not echo the key
node --input-type=module -e '
import { sendHostingerMailbox } from "./server/hostinger-mail.mjs";
const result = await sendHostingerMailbox({
  apiKey: process.env.HOSTINGER_AGENTIC_EMAIL_API_KEY,
  mailboxResourceId: process.env.HOSTINGER_MAILBOX_RESOURCE_ID,
  to: ["jonathan@tervory.tech"],
  subject: "Custom Nation Hostinger smoke",
  text: "Wire-up check. Not a purchase order.",
});
console.log(JSON.stringify({ ok: result.ok, status: result.status, error: result.error || "" }));
'
```

3. Staff path: queue one `email.usa-po` whose `to` is `accounts@customnation.co.za`, then Ops → process outbox. Job `done` means Hostinger returned 204. Confirm the copy in `jonathan@tervory.tech` Sent, then confirm `accounts@` received it.
4. A job whose `to` is anything else must stay `blocked` and must not call Hostinger.
5. 401: token missing or wrong. 403: token not allowed for that mailbox. 422: payload or Hostinger allow-list rejected the recipient.

## Blockers

- Token mailbox is `jonathan@tervory.tech` only. `customnation.co.za` is not a Hostinger mailbox on this token, so From cannot be `sales@customnation.co.za` yet.
- Hostinger allow-list (Agentic Mail → sending guardrails) may reject `accounts@` even when the API shape is correct. If smoke to `jonathan@` works and the PO send returns 422, check that allow-list.
- Journey branch does not enqueue mail until the merge note above is applied.
