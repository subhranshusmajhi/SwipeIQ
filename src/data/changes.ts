import type { PolicyChangeRecord } from './types'

export const policyChanges: readonly PolicyChangeRecord[] = [
  {
    id: 'sbi-cashback-cap-apr-2026',
    date: '2026-04-01',
    effectiveDate: '2026-04-01',
    issuer: 'SBI Card',
    cardIds: ['cashback-sbi-card'],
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
    category: 'Lounge Rules',
    title: 'Flipkart Axis Bank Credit Card discontinues complimentary lounge access',
    summary:
      'Axis Bank withdrew complimentary domestic airport lounge visits on the Flipkart Axis Bank Credit Card and raised the annual fee waiver spend threshold to ₹3,50,000.',
    impact: 'negative',
    sourceUrl: 'https://www.axis.bank.in/cards/credit-card/flipkart-axisbank-credit-card',
    sourceLabel: 'Axis Bank Official Card Page',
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
