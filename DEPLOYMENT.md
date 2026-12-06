# SwipeIQ Deployment & Operations Guide

## 1. Environment Variables

- `VITE_SITE_URL` *(optional during static build)* — Canonical HTTPS origin used in meta/OG/JSON-LD generation and sitemap links (defaults safely if omitted for local/preview builds).

No private API keys, database secrets, or server-side credentials are required; SwipeIQ executes purely client-side + static prerendered HTML/assets.

## 2. Build & Prerender

```bash
npm ci --prefer-offline
npm run build
```

Outputs are generated under `dist/`:
- `dist/index.html` (prerendered SwipeIQ HTML with Schema.org JSON-LD, accessible skip links, comparison table, card directory, calculators, and education guides)
- `dist/_headers` (strict Content-Security-Policy & security headers for Cloudflare Pages / Netlify / static CDN hosts)
- `dist/brand/` and `dist/images/` (SwipeIQ SVG/PNG brand assets and WebP night-earth plates)

## 3. Data Freshness Monitoring Schedule

Run source link & content-hash checks before releases or on a scheduled GitHub Action / cron runner:

```bash
npm run verify:sources
```

Inspect `outputs/data-freshness-report.json`. Any `bot-protected-manual-review` or `network-error` URLs should be manually verified in a standard browser session and committed with updated `lastVerified` (`YYYY-MM-DD`) and `src/data/changes.ts` changelog entries.

## 4. Verification Before Release

```bash
npm test
```

## 5. Rollback to Triptych Baseline

If needed, the original UK Triptych repository state is preserved cleanly on git tag `triptych-baseline`:

```bash
git checkout triptych-baseline
```
