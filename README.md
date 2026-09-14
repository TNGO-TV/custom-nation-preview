# Custom Nation — selected preview frontend

**Deployment destination:** the owner selected the existing Cloudflare Worker on 15 September. Read [the release report](docs/CLOUDFLARE-RELEASE-20260915.md) for current status; earlier App Builder deployment blockers are superseded.

**15 September repair:** the complete application and site-ready media are now restored. Read [the repair report](docs/REPAIR-20260915.md) before using the historical instructions below.

Use `npm ci --ignore-scripts`, then `npm run dev`. Local preview binds `127.0.0.1:8080`. Use `npm run dev:sandbox` only inside the managed sandbox that requires all-interface binding. `startup.sh` resolves the actual checkout directory.

Validation: `npm run typecheck`, `npm run build`, `npm test`. Build does not run database migrations.

Staff sign-in is `/auth/staff`. Set `CUSTOM_NATION_PUBLIC_ORIGIN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET` (at least 32 characters) and `CUSTOM_NATION_ADMIN_EMAILS` in the host's private environment. Cloudflare preserves its existing `/auth/callback` via `CUSTOM_NATION_GOOGLE_CALLBACK_PATH`; other hosts default to `/auth/google/callback`. Missing settings keep Operations and private APIs closed.

Private records live in `.local-data/` or `CUSTOM_NATION_DATA_DIR`, never in browser-served source or Git. New clones start with empty customer records. Original private records remain preserved in the original archive and repair checkout. `npm run setup:data` creates missing files without replacing existing records.

The recovered CMS is a secured **development editor**, not a connected production data service. The serverless production API fails explicitly until that backend is connected. Keep Coming Soon on until production persistence and real Google sign-in have been tested.

## Historical introduction

South African storefront for exclusive precision-rifle partners. Public site is on **Coming Soon** until copy and photography are finished in Operations.

Full handoff: [HANDOFF.md](./HANDOFF.md)

```bash
npm install
npm run dev
```

Open the full site by setting `COMING_SOON_ONLY` to `false` in `src/lib/coming-soon-gate.ts`.
