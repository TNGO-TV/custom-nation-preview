# Go live after photos

While photos arrive, this is already done:
- Full homepage exists (`FullHome`). Flip `COMING_SOON_ONLY` to `false` in `src/lib/coming-soon-gate.ts`.
- `PUBLIC_PORTAL_LINKS` stays `false`. Operations and Client portal stay off the header and footer. Staff still type `/operations` and `/account`.
- Every exclusive model has a name, buy-line and image slot.

## Drop files here (VPS checkout, not GitHub if they are huge)

```
public/images/brand-photography/hardy/project-x.jpg
public/images/brand-photography/hardy/project-x-hunter.jpg
public/images/brand-photography/international-barrels/rimfire.jpg
public/images/brand-photography/voere/lbw-hunter.jpg
public/images/brand-photography/voere/hunter-deluxe.jpg
public/images/brand-photography/voere/victor-3.jpg
public/images/brand-photography/voere/victor-3-rimfire.jpg
public/images/brand-photography/voere/x5.jpg
public/images/brand-photography/voere/x3.jpg
public/images/brand-photography/voere/m2.jpg
public/images/brand-photography/voere/alpha.jpg
public/images/brand-photography/american-rifle-company/coup-de-grace.jpg
public/images/brand-photography/american-rifle-company/xylo.jpg
public/images/brand-photography/hst-mechanik/a30.jpg
```

No Take 6. No wheel. No Custom Nation / Tactical Nation overlays. No catalogue cutouts. Vibrance, max edge 2400.

## Flip

1. Photos on disk in those names
2. Set `COMING_SOON_ONLY = false`
3. Allow `/brands` in `robots.txt`
4. Deploy

Do not put secrets or D1 in GitHub.
