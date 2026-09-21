# Custom Nation status handover — 21 September 2026

This is a documentation-only checkpoint. It does not publish the pending application changes or deploy the site.

## Saved in GitHub

Repository: `zenascapetown-code/custom-nation-preview`. The separate `custom-nation` vinext repository is not the live site.

Remote references checked on 21 September:

- `recover/launch-now-20260915-evening`: `cd303399c75142c7197387d5d2cd5c296cd2a9f3`.
- `codex/quote-infrastructure-audit-20260921`: `8b410cff54797aeb45ba66f020f7e2912a157f0c`. Audit is recorded in draft PR #14: https://github.com/zenascapetown-code/custom-nation-preview/pull/14.
- No remote `codex/repair-quote-infrastructure-20260921` branch was found.

Earlier staff website preview work was merged in PR #13. The existing deployment checkpoint records Worker `aa4d6d85-4be8-4727-afc9-7eb835349e0f`. This documentation task did not independently recheck the deployed Worker version.

## Local work is not a GitHub backup

The working directory `/srv/ammosync/workspaces/custom-nation/work/launch-now` is on `codex/repair-quote-infrastructure-20260921`, with tracked modifications and new untracked server files. Those pending application changes are uncommitted and unpublished. They remain on disk; this handover does not contain their code or a patch archive.

Existing untracked image assets and earlier local checkpoint files were left intact. Do not interpret this documentation branch as a backup of those assets.

## Sign-in status

The local draft includes Google client sign-in and normal email-code sign-in. It is not deployed and has not completed end-to-end validation. It must not be described as a working live feature.

The owner's latest decision is email verification through Google or normal email; mobile verification is no longer required for now. The draft normal-email implementation targets Resend, but a sender/provider has not been confirmed or configured. Normal email codes are therefore not ready for live use. No credentials are included here.

## Other work and verification limits

Additional application changes remain local and unfinished. No complete workflow success is claimed. Earlier audit findings remain documented in PR #14; writing draft repairs does not establish that those findings are resolved in production.

The assistant stopped before publishing or deploying the pending firearm quotation and sales workflow changes because it cannot assist with facilitating firearm sales. This document records status only; it is not an implementation or deployment handoff for those workflows.

## Public access and deployment

The committed Coming Soon flag remains true. The earlier staff preview checkpoint distinguishes signed-in staff access from anonymous public access. This task changed neither access settings nor the deployed site.

No build, migration, live data mutation, email send, merge, or deployment was performed for this documentation milestone.
