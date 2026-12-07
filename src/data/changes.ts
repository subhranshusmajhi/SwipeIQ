import type { PolicyChangeRecord } from './types'

export const policyChanges: readonly PolicyChangeRecord[] = [
  {
    id: 'sbi-cashback-cap-apr-2026',
    date: '2026-04-01',
    effectiveDate: '2026-04-01',
    issuer: 'SBI Card',
    cardIds: ['sbi-cashback'],
    category: 'Rewards',
    title: 'Cashback SBI Card monthly cashback cap revised to ₹4,000',
    summary:
      'SBI Card updated the Cashback SBI Card statement-cycle cap to ₹4,000 total (split as ₹2,000 max on online spends and ₹2,000 max on offline spends), down from the earlier ₹5,000 online cap. Utility, insurance, fuel, rent, wallet, education, jewellery, railway, and EMI spends remain excluded.',
    impact: 'negative',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/cashback-sbi-card.html',
    sourceLabel: 'SBI Card Official Product Terms',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'federal-scapia-lounge-20k',
    date: '2025-11-01',
    effectiveDate: '2025-11-01',
    issuer: 'Federal Bank (Scapia)',
    cardIds: ['federal-scapia'],
    category: 'Lounge Rules',
    title: 'Scapia Federal lounge unlock spend raised to ₹20,000/month',
    summary:
      'Unlimited domestic airport lounge privileges on the Scapia Federal Credit Card require ₹20,000 in eligible retail spend during the preceding billing/calendar cycle (increased from earlier ₹5,000 and ₹10,000 thresholds).',
    impact: 'negative',
    sourceUrl: 'https://www.federalbank.co.in/scapia-credit-card',
    sourceLabel: 'Federal Bank Scapia Portal',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'idfc-zero-forex-policy',
    date: '2026-02-01',
    effectiveDate: '2026-02-01',
    issuer: 'IDFC FIRST Bank',
    cardIds: ['idfc-first-wealth', 'idfc-first-wow'],
    category: 'Fees',
    title: 'IDFC FIRST Bank extends 0% forex markup across portfolio',
    summary:
      'IDFC FIRST Bank updated its foreign currency markup policy to 0% on consumer credit cards including FIRST Wealth (previously 1.5%) alongside the FD-backed FIRST WOW! card.',
    impact: 'positive',
    sourceUrl: 'https://www.idfcfirst.bank.in/credit-card/wealth',
    sourceLabel: 'IDFC FIRST Wealth Official Page',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'hsbc-live-plus-cap-1200',
    date: '2025-09-01',
    effectiveDate: '2025-09-01',
    issuer: 'HSBC India',
    cardIds: ['hsbc-live-plus'],
    category: 'Rewards',
    title: 'HSBC Live+ 10% accelerated cashback monthly cap raised to ₹1,200',
    summary:
      'Following its Visa Infinite variant upgrade, HSBC Live+ increased its 10% dining, food delivery, and grocery cashback cap from ₹1,000 to ₹1,200 per billing cycle while retaining 1.5% uncapped base cashback.',
    impact: 'positive',
    sourceUrl: 'https://www.hsbc.bank.in/credit-cards/products/live-plus/',
    sourceLabel: 'HSBC India Live+ Official Page',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'icici-lounge-75k-quarterly',
    date: '2024-11-15',
    effectiveDate: '2024-11-15',
    issuer: 'ICICI Bank',
    cardIds: ['icici-coral-rupay', 'icici-sapphiro'],
    category: 'Lounge Rules',
    title: 'ICICI Bank enforces ₹75,000 quarterly spend gate for domestic lounges',
    summary:
      'Complimentary domestic airport lounge visits on ICICI Coral and Sapphiro require ₹75,000 eligible retail spend in the preceding calendar quarter; rent, government, education, fuel, and EMI transactions are excluded.',
    impact: 'negative',
    sourceUrl: 'https://www.icici.bank.in/personal-banking/cards/credit-card/coral-credit-card',
    sourceLabel: 'ICICI Bank Official Card Terms',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'axis-flipkart-lounge-removed',
    date: '2024-04-20',
    effectiveDate: '2024-04-20',
    issuer: 'Axis Bank',
    cardIds: ['axis-flipkart'],
    category: 'Rewards',
    title: 'Flipkart Axis sets 7.5% Myntra / 5% Flipkart & Cleartrip quarterly caps & discontinues lounges',
    summary:
      'Axis Bank offers 7.5% on Myntra and 5% each on Flipkart (excl. Flipkart Health) and Cleartrip with independent ₹4,000 per statement quarter caps per merchant, withdrew complimentary domestic lounges, and revised the ₹500 fee waiver threshold to ₹3,50,000 (product page specifies "greater than ₹3,50,000" while MITC states "INR 3,50,000").',
    impact: 'negative',
    sourceUrl: 'https://www.axis.bank.in/docs/default-source/default-document-library/cashback-tncs---final.pdf',
    sourceLabel: 'Axis Bank Flipkart Cashback T&Cs',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'icici-amazon-pay-forex-199',
    date: '2025-10-01',
    effectiveDate: '2025-10-01',
    issuer: 'ICICI Bank',
    cardIds: ['icici-amazon-pay'],
    category: 'Fees',
    title: 'Amazon Pay ICICI reduces forex markup to 1.99% and excludes international/education rewards',
    summary:
      'ICICI Bank MITC lowered Amazon Pay ICICI foreign currency markup from 3.50% to 1.99% (+18% GST separately = 2.35% eff.) w.e.f. 1 Oct 2025, while Card T&Cs (updated 12 Oct 2026) excluded international, education, and off-Amazon utility transactions from earning reward points w.e.f. 11 Oct 2025.',
    impact: 'positive',
    sourceUrl: 'https://www.icici.bank.in/content/dam/icicibank/india/managed-assets/revamp-page-images/docs/pdf/mitc-cc-gk-t.pdf',
    sourceLabel: 'ICICI Bank Official MITC PDF',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'tata-neu-infinity-upi-split-aug-2024',
    date: '2024-08-01',
    effectiveDate: '2024-08-01',
    issuer: 'HDFC Bank',
    cardIds: ['hdfc-tata-neu-infinity'],
    category: 'UPI Conditions',
    title: 'Tata Neu Infinity UPI rewards split into 0.5% third-party vs 1.5% Tata Neu UPI ID (500/mo cap)',
    summary:
      'Effective 1 Aug 2024, eligible RuPay UPI transactions earn 0.50% NeuCoins via any UPI ID plus an additional 1% only via the Tata Neu UPI ID (1.5% total), sharing a single 500 NeuCoins/calendar month cap; third-party education (1 Sep 2024) and MCC-5816 skill gaming (1 Jul 2025) are excluded.',
    impact: 'negative',
    sourceUrl: 'https://www.hdfc.bank.in/content/dam/hdfcbankpws/in/en/personal-banking/discover-products/cards/credit-cards/tata-neu-infinity-credit-card/pdf/tata_neu_infinity_card_tnc.pdf',
    sourceLabel: 'HDFC Tata Neu Infinity T&Cs PDF',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'axis-ace-lounge-50k',
    date: '2024-04-20',
    effectiveDate: '2024-04-20',
    issuer: 'Axis Bank',
    cardIds: ['axis-ace'],
    category: 'Lounge Rules',
    title: 'Axis ACE domestic lounge access requires ₹50,000 spend in previous 3 months',
    summary:
      'Axis Bank linked complimentary domestic airport lounge visits on Axis ACE (4/year) to ₹50,000 eligible retail spend in the preceding 3 calendar months, and set base cashback to 1.5%.',
    impact: 'negative',
    sourceUrl: 'https://www.axis.bank.in/cards/credit-card/axis-bank-ace-credit-card',
    sourceLabel: 'Axis Bank ACE Official Page',
    verifiedDate: '2026-12-06',
  },
  {
    id: 'rbi-closure-dark-patterns',
    date: '2025-12-01',
    effectiveDate: '2024-03-07',
    issuer: 'Reserve Bank of India (RBI)',
    cardIds: [],
    category: 'Regulatory',
    title: 'RBI Master Directions: 7-day card closure, billing clarity & ban on dark patterns',
    summary:
      'Under RBI Credit Card & Debit Card Master Directions and Responsible Business Conduct updates, card issuers must close zero-due accounts within 7 working days (with ₹500/day penalty on delay), prohibit unsolicited cards, and avoid dark patterns in bundling or opt-ins.',
    impact: 'positive',
    sourceUrl: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
    sourceLabel: 'RBI Official Notification',
    verifiedDate: '2026-12-06',
  },
] as const

export interface FreshnessConfig {
  dailyCriticalWindowDays: number
  weeklyActiveReviewDays: number
  monthlyCatalogReviewDays: number
  automatedWorkersDeployed: boolean
  referenceTodayIso: string
}

export const freshnessConfig: FreshnessConfig = {
  dailyCriticalWindowDays: 1,
  weeklyActiveReviewDays: 7,
  monthlyCatalogReviewDays: 30,
  automatedWorkersDeployed: false,
  referenceTodayIso: '2026-12-06',
}

export function daysSinceVerified(lastVerified: string, todayIso = freshnessConfig.referenceTodayIso): number {
  const verifiedMs = Date.parse(lastVerified + 'T00:00:00Z')
  const todayMs = Date.parse(todayIso + 'T00:00:00Z')
  if (!Number.isFinite(verifiedMs) || !Number.isFinite(todayMs)) return 999
  return Math.max(0, Math.round((todayMs - verifiedMs) / 86_400_000))
}

export function freshnessStatus(lastVerified: string, todayIso = freshnessConfig.referenceTodayIso): 'fresh' | 'review-due' | 'stale' {
  const age = daysSinceVerified(lastVerified, todayIso)
  if (age <= freshnessConfig.weeklyActiveReviewDays) return 'fresh'
  if (age <= freshnessConfig.monthlyCatalogReviewDays) return 'review-due'
  return 'stale'
}
