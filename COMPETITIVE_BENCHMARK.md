# SwipeIQ Competitive Benchmark Report

**Evaluated:** `2026-12-06` (`Asia/Kolkata`)  
**Methodology:** Inspected public HTTP responses, navigation, disclosure hygiene, calculation depth, search/filter mechanics, and community usability evidence across seven active Indian card comparison platforms without claiming unverified metrics or automated superiority.

---

## 1. Live URL & Response Observation (`2026-12-06`)

| Platform | URL Probed | HTTP Status | TTFB / Fetch (ms) | HTML Payload | Public Positioning & Observed Title |
|---|---|---:|---:|---:|---|
| **Card Maven** | `https://cardmaven.in` | 200 OK | 1,662 ms | 465 KB | *Card Maven: Credit Card Reviews, Comparisons & Offers in India* |
| **Card Insider** | `https://cardinsider.com` | 200 OK | 2,276 ms | 158 KB | *Compare Credit Cards & Apply Online - Card Insider* |
| **Paisabazaar** | `https://www.paisabazaar.com/credit-card/` | 200 OK | 665 ms | 2,294 KB | *Credit Card - Apply Credit Card Online & Get Instant Approval* |
| **BankBazaar** | `https://www.bankbazaar.com/credit-card.html` | 200 OK | 284 ms | 350 KB | *Compare & Apply Best Credit Cards In India \| Instant Approval* |
| **CardPicker** | `https://cardpicker.in` | 200 OK | 1,289 ms | 85 KB | *Compare Credit Cards in India (2026) – Fees, Rewards & Benefits* |
| **CardSaathi** | `https://cardsaathi.in` | 200 OK | 1,511 ms | 459 KB | *CardSaathi — Best Credit Card Rewards Optimizer India 2026 \| Compare 98 Cards* |
| **CardMetric** | `https://cardmetric.in` | 200 OK | 2,879 ms | 481 KB | *Compare credit cards in India on verified facts \| CardMetric* |

---

## 2. Capability & UX Comparison Matrix

| Dimension | Card Maven | Card Insider | Paisabazaar / BankBazaar | CardPicker | CardSaathi | CardMetric | **SwipeIQ Target Design** |
|---|---|---|---|---|---|---|---|
| **Business Model / Incentives** | Independent editorial / affiliate disclosure | Affiliate comparison & apply routing | Lead-gen marketplace (credit score + loan cross-sell) | Independent browser tools | Independent optimizer | Enthusiast verification site | **Zero PII lead capture; ads/affiliates disabled by default** |
| **UI Density & Clarity** | Editorial blog + master table | Classic card-portal directory | Heavy banners, pre-approved tags, multi-step lead flows | Lightweight minimal calculators (85 KB shell) | High-density enthusiast optimizer | Fact-first tabular cards | **80% light-first financial UI + 20% selective hardware 3D** |
| **Catalog Scope** | ~100 reviews across major Indian banks | Broad credit card directory | Multi-bank marketplace | Flagship Indian cards | ~98 Indian credit cards | Active verified launches & devaluations | **37+ verified/partial across Credit, Debit, Secured, RuPay UPI, Business, Charge, Forex** |
| **Real Value Calculation** | Spend-based Card Finder net value | Headline perks & basic comparisons | Marketing rate listings | Fee break-even & forex calculators | Portfolio spend allocator & MCC guides | Net cashback & exclusion focus | **Deterministic INR + 18% GST engine with 1st-yr vs Year-2+ net value & caps** |
| **Purchase Routing (`What Should I Swipe?`)** | Not a dedicated checkout tool | Absent | Absent | Calculator-centric | Covered via category planner | MCC & card comparisons | **Dedicated instant purchase & merchant channel router** |
| **Merchant / MCC Coverage** | Discussed in reviews | Basic summary | Minimal fine print | Mentioned in guides | Dedicated MCC database | Granular MCC insights | **Merchant Intelligence comparing Direct vs UPI vs Portal vs Voucher** |
| **Devaluation / Change Tracking** | Blog posts for updates | News articles | Inconsistent | Changelog section | Highlighted in optimizer | Active updates | **Dedicated Change Radar showing Before -> After, Effective Date & Impact** |
| **Privacy / Approval Claims** | Clean editorial browse | Requires issuer redirect | Collects PAN/phone/score; "High Chance" tags risk hard-pull rejections | Sign-up-free calculators | Local browser inputs | No bureau PII gate | **DPDP-aligned: zero PAN/Aadhaar/OTP/CIBIL thresholds** |

---

## 3. Genuine Competitive Strengths to Respect (And Learn From)

1. **CardSaathi & CardMetric** lead among enthusiasts on **MCC exclusions, portfolio-level optimization across 98+ cards, and granular capping math**. Competitors rarely match CardSaathi's breadth of ~98 optimized card profiles out-of-the-box; SwipeIQ must **never** claim larger catalog breadth than what is genuinely verified in our codebase.
2. **CardPicker.in** sets a strong benchmark on **lightweight speed (85 KB initial HTML shell) and zero-signup calculators**—warning against heavy WebGL bloat blocking mobile first paint.
3. **Card Maven & Card Insider** offer deep long-form issuer reviews and practical Indian nuance (transfer ratios, SmartBuy ceilings, devaluation posts).

## 4. Target Improvements Applied in SwipeIQ

- **Light-First Speed Over Immersive 3D Overload:** Avoid forcing visitors through dark scroll-jacked WebGL sections before seeing numbers (`CardPicker` lesson). Load WebGL asynchronously on-demand while keeping DOM search, comparisons, and detail specs interactive immediately.
- **No Lead-Gen Traps (`Paisabazaar`/`BankBazaar` anti-pattern):** Never ask for phone numbers, PAN, Aadhaar, or CIBIL scores and never fabricate approval odds.
- **Strict Category & Channel Separation:** Never mix credit cards, debit cards, charge cards, and prepaid forex cards in undifferentiated rankings, and explicitly separate Direct Swipe vs RuPay UPI vs Issuer Portal vs Gift Voucher yield.
- **Field-Level Date & Source Discipline:** Separate *Last Checked*, *Last Verified*, and *Effective Date* directly on every card detail page alongside MITC/product/rewards links.
