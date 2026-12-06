# SwipeIQ — Know the value of every swipe.

Independent Indian payment card intelligence platform built with an 80% light-first financial research interface and 20% selective interactive 3D architecture.

## Core Architecture & Features

- **Brand & Visual System:** Warm ivory light-first financial canvas (`#FAF8F5`) paired with focused dark 3D hardware pedestals (`#0F172A`), `Fraunces` editorial display typography, and tabular `Inter` numbers for INR (`₹`), `en-IN` numbering, and `Asia/Kolkata` (IST) dates.
- **Verified Indian Card Catalog (`37` Active Products across `22` Regulated Issuers):** Strictly separates `credit`, `debit`, `charge`, `prepaid-forex`, `secured-fd`, `business`, and `rupay-upi` instruments (`src/data/cards.ts`) with Zod validation, official `.bank.in` / `.co.in` links, `"Important Restrictions & Catches"` callouts, product-specific original SVG artwork (`src/data/cardVisuals.ts` + `src/components/cardArt.ts`), and `Last Verified` dates.
- **Multi-Route Architecture + SSR Prerendering:** Dedicated SEO-friendly pages for `/`, `/cards`, all 37 `/cards/:id` product specifications (10 structured sections + optional WebGL2 3D toggle), `/swipe` (**What Should I Swipe?**), `/merchants` (**Direct vs UPI vs Bank Portal vs Gift Voucher**), `/wallet`, `/compare` (4-card side-by-side arena with shareable `?cmp=` URLs), `/calculators` (11 GST-transparent INR calculators), `/xray` (**8-Layer Conceptual Card X-Ray** in WebGL2 3D + full HTML alternative), `/lounges`, `/points`, `/changes`, `/issuers`, `/learn`, legal pages (`/privacy`, `/terms`, `/disclaimer`, `/methodology`, `/editorial-policy`, `/data-correction`, `/contact`), `sitemap.xml`, and `404.html`.
- **Real Value Engine (`src/lib/realValueEngine.ts`):** Computes Year-1 vs Year-2+ net INR returns, 18% GST on joining/renewal/redemption/forex fees, monthly cap saturation, and excluded spend categories.

## Scripts

- `npm run dev` — Start local Vite development server.
- `npm run typecheck` — Run `tsc --noEmit`.
- `npm run build` — Typecheck, build client + SSR bundles, and prerender 57 routes, `404.html`, and `sitemap.xml` into `dist/`.
- `npm run verify:sources` — Run polite HTTP/hash freshness verification against official card issuer URLs and write `outputs/data-freshness-report.json`.
- `npm test` — Run all unit tests (`tests/calculators.test.ts`), multi-route Chromium/WCAG 2.2 AA Playwright tests (`tests/production.test.mjs`), and 3D WebGL2/fallback suite (`tests/studio.test.mjs`).

## Known Operational Boundaries

- **Data Freshness Verification:** `scripts/verify-sources.mjs` runs on demand (`cli-on-demand`) rather than as an undisclosed continuous background daemon.
- **WAF / Bot-Protected Portals:** Some bank portals return HTTP 403 or timeout to automated headless/CLI fetches and are flagged honestly as `partially-verified` until manually checked.
- **Catalog Scope:** 196 products are identified across 22 issuers; 37 flagship cards (31 credit incl. 2 business cards `hdfc-bizfirst` and `hdfc-bizpower`, 4 debit, 1 charge, 1 forex) are catalogued with itemized rules.
- **No Paid APIs / Zero PII Collection:** Never requests PAN, Aadhaar, card numbers, CVVs, or OTPs; wallet selections persist locally in browser `localStorage`. All card visuals are original illustrative representations.
