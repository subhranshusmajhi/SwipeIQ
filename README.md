# SwipeIQ — Every swipe. Smarter.

Independent Indian payment card comparison, 3D hardware exploration, and INR financial calculator platform.

## Architecture Overview

- **Target market & currency:** India (`en-IN`), Indian Rupee (`₹`) with Indian numbering (`en-IN`), `Asia/Kolkata` (IST) dates, and 18% GST transparency on card fees, finance charges, forex markup, and EMI interest.
- **Original 3D Experience:** Three.js / WebGL2 Hero Studio (`RuPay`, `Visa`, `Mastercard`, `American Express`), Iridescent Ribbon Shader showcase, 8-finish Holographic 3D Showroom, Conceptual India & Global Payments Globe, and interactive Authorization Flow — with full adaptive quality controls (`Auto`, `Performance`, `Balanced`, `High`) and accessible static/no-JS fallbacks.
- **Verified Indian Card Catalog & Separation Policy:** Strictly separates `credit`, `debit`, `prepaid-forex`, and `charge` card products (`src/data/cards.ts`) across a 22-issuer research registry (`src/data/issuers.ts`), with Zod schema validation, official product/MITC URLs, visible `What's the catch?` traps, and `Last Verified` dates.
- **9 Deterministic Financial Calculators (`src/lib/calculators.ts`):** Cashback Simulator (with 2026 monthly caps), Annual Net Value (+18% GST & sensitivity), Fee Waiver Tracker, Repayment & Minimum-Due Trap Calculator, EMI & No-Cost EMI Calculator, Foreign Exchange & DCC Cost, Reward Point Converter, Fuel Surcharge Savings, and Multi-Card Spend Optimizer.
- **Interactive Discovery Hub & Education:** Card Battle, Category Reward Map, Policy Change Tracker (`src/data/changes.ts`), 5 Guided Discovery Journeys, client-local Wallet & Saved Comparisons Workspace (`localStorage`), Source-Grounded Offline Assistant (`src/lib/assistant.ts`), 21 Educational Guides, and a 5-question Interactive Financial Quiz (`src/data/education.ts`).

## Scripts

- `npm run dev` — Start local Vite development server.
- `npm run typecheck` — Run `tsc --noEmit`.
- `npm run build` — Typecheck, build client + SSR bundles, and prerender static HTML into `dist/index.html`.
- `npm run verify:sources` — Run polite HTTP/hash freshness verification against official card issuer URLs and write `outputs/data-freshness-report.json`.
- `npm test` — Run all unit tests (`tests/calculators.test.ts`), end-to-end/WCAG/responsive Playwright tests (`tests/production.test.mjs`), and WebGL2/fallback suite (`tests/studio.test.mjs`).

## Known Operational Boundaries

- **Data Freshness Worker:** `scripts/verify-sources.mjs` runs on demand via CLI or scheduled CI and is not a continuous background daemon; the UI surfaces `cli-on-demand` status honestly.
- **WAF / Bot-Protected Portals:** Some bank domains (e.g., AU Small Finance Bank HTTP 403, YES BANK / HSBC automated fetch timeouts) block automated bots and are marked `partially-verified` / flagged for manual MITC verification without bypassing security controls.
- **Catalog Coverage:** 196 Indian payment card products are tracked across 22 issuers; 35 flagship products (29 credit, 4 debit, 1 forex, 1 charge) are verified/partially-verified in the active catalog, and remaining products await itemized MITC extraction.
- **No Paid APIs / No Affiliate Integration:** No commercial ads, paid AI APIs, bank feeds, or bureau integrations are connected. All card artwork is illustrative.
