# Go live after photos

Flip `COMING_SOON_ONLY` to `false` in `src/lib/coming-soon-gate.ts` when the owner says go.
Client login stays in the header. Operations stays in the footer bar only.

Take 6 source files are allowed. Rename them on disk so the public URL is only the model name. No take-6, custom-nation, or tactical-nation in the path. Still skip wheel shots and any frame with a logo burned into the picture.

## Rename map — Drive source → VPS dest

Copy on the VPS. Do not commit 10MB+ binaries to GitHub.

### Hardy
- Project X Take 6 (`1tXLSZNVKgBHjt8rraLFB5B74E05SAzPD` project-x-take-6-custom-nation-tactical-nation.jpg) → `public/images/brand-photography/hardy/project-x.jpg`
- Project X Hunter (`1gTayQdmmCNd1tayJW4AvthDIg8Y9hq5O` hardy-rifle-project-x-hunter-custom-nation.jpg) → `public/images/brand-photography/hardy/project-x-hunter.jpg`
- Carbon Hunter Take 6 (`1E4K_l9kHPyCZ59C11bcU_fwSjg6o4MSe` project-x-carbon-hunter-take-6-custom-nation-tactical-nation-2026.jpg) → `public/images/brand-photography/hardy/carbon-hunter.jpg`
- Hybrid studio (`19_yozNCI8XJZM4TkgEj2cwXt3o6nV69X` 2Q7A9538.jpg) → `public/images/brand-photography/hardy/hybrid-action.jpg`

### IBI
- Rimfire Prefit (`1fiuhLVwo8M0StxYOfvvwWDYiFRMNx-Q7`) → `public/images/brand-photography/international-barrels/rimfire.jpg`
- HMB action (`1on6FvIPeGp0RGb_f6iMxYu0_bJcmJAPP`) → `public/images/brand-photography/international-barrels/workshop-detail.jpg`

### ARC
- Coup de Grâce (`176Tn7Al6J6HC0V7DFeIOA-mYoiUElHdL`) → `public/images/brand-photography/american-rifle-company/coup-de-grace.jpg`
- Xylo Rifle (`1wZoyw778SRUou6kl7vGN7Y22cbt4xVMl`) → `public/images/brand-photography/american-rifle-company/xylo.jpg`

### VOERE
- M2 (`1LnkkdsTG52oGPtLmdti4ob6rJqIWgc3R`) → `public/images/brand-photography/voere/m2.jpg`
- X5 (`1bD-XFjMhmkSYLt_xgGF4yQeohzapZpO2`) → `public/images/brand-photography/voere/x5.jpg`
- Still empty until dropped: lbw-hunter.jpg, hunter-deluxe.jpg, victor-3.jpg, victor-3-rimfire.jpg, x3.jpg, alpha.jpg

### HST
- Still empty: `public/images/brand-photography/hst-mechanik/a30.jpg`

Max edge 2400. Vibrance. No catalogue cutouts.

## Flip

1. Files on disk under those dest names
2. `COMING_SOON_ONLY = false`
3. Allow `/brands` in `robots.txt`
4. Deploy

## /news at launch

Operations → News already works while Coming Soon is on. Public `/news` and `/news/:slug` are **not** on the Coming Soon allow-list. They redirect to `/` until launch. That is intended.

When Jonathan says the house is open:

1. Flip `COMING_SOON_ONLY` to `false` in `src/lib/coming-soon-gate.ts`. That opens the full house **and** `/news`. Do not add `/news` to the allow-list as a half-open preview unless he asks for news only.
2. If he ever wants `/news` public while Coming Soon stays on: add `/news` to `ALLOWED_EXACT` and `/news` to `ALLOWED_PREFIXES` in the same file. Do not do that now.
3. After the gate is off, check a published article on `/news`, its detail route, and the homepage latest-three band (`NewsSidebar`). Footer and homepage already link to `/news` when the gate is off.
4. Leave Ops article CMS as-is. Do not seed or wipe brand houses to “fix” news.

Do not put secrets or D1 in GitHub.
