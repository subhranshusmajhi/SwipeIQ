export const networks = ['Visa', 'Mastercard', 'American Express'] as const

export type Network = (typeof networks)[number]
export type SpendingCategory = 'everyday' | 'groceries-fuel' | 'travel-dining'
export type TravelSuitability = 'occasional' | 'frequent'
type VerificationStatus = 'verified' | 'partially-verified'

interface CardSource {
  label: string
  url: string
}

export interface Card {
  id: string
  name: string
  network: Network
  issuer: string
  country: 'United Kingdom'
  annualFee: number | null
  currency: 'GBP'
  representativeApr: number | null
  foreignTransactionFee: number | null
  rewards: string
  rewardStyle: string
  benefits: readonly string[]
  comparisonPerk: string
  spendingCategories: readonly SpendingCategory[]
  travelSuitability: TravelSuitability
  applicationUrl: string
  sourceUrl: string
  additionalSources?: readonly CardSource[]
  lastVerified: string
  eligibilityDisclosures: string
  verificationStatus: VerificationStatus
  feeNote?: string
  aprNote?: string
}

const verifiedDate = '2026-12-05'

const samples: readonly Card[] = [
  {
    id: 'barclaycard-rewards',
    name: 'Barclaycard Rewards',
    network: 'Visa',
    issuer: 'Barclays Bank UK PLC',
    country: 'United Kingdom',
    annualFee: 0,
    currency: 'GBP',
    representativeApr: 28.9,
    foreignTransactionFee: 0,
    rewards: '0.25% cashback on eligible purchases, excluding cash and similar transactions.',
    rewardStyle: 'Flat cashback',
    benefits: ['No issuer fee on non-sterling purchases.', 'Access to selected entertainment offers, subject to terms.'],
    comparisonPerk: 'Selected entertainment offers',
    spendingCategories: ['everyday', 'groceries-fuel', 'travel-dining'],
    travelSuitability: 'frequent',
    applicationUrl: 'https://www.barclaycard.co.uk/personal/credit-cards/barclaycard-rewards',
    sourceUrl: 'https://www.barclaycard.co.uk/personal/credit-cards/barclaycard-rewards',
    additionalSources: [{
      label: 'Barclaycard annual fee example',
      url: 'https://www.barclaycard.co.uk/personal/money-matters/how-do-credit-cards-work/what-is-cashback',
    }],
    lastVerified: verifiedDate,
    eligibilityDisclosures: 'Age 18 or over. Barclaycard assesses your circumstances and borrowing history. The rate offered can differ.',
    verificationStatus: 'verified',
  },
  {
    id: 'nationwide-member',
    name: 'Nationwide Member Credit Card',
    network: 'Visa',
    issuer: 'Nationwide Building Society',
    country: 'United Kingdom',
    annualFee: 0,
    currency: 'GBP',
    representativeApr: 24.9,
    foreignTransactionFee: 0,
    rewards: 'This sample uses the purchase and balance transfer offer. The issuer does not advertise points or cashback for it.',
    rewardStyle: 'No advertised purchase rewards',
    benefits: ['No issuer fee on non-sterling purchases.', 'Introductory purchase and balance transfer terms are available to eligible applicants.'],
    comparisonPerk: 'Introductory purchase terms',
    spendingCategories: ['travel-dining'],
    travelSuitability: 'frequent',
    applicationUrl: 'https://www.nationwide.co.uk/credit-cards/purchase-credit-card',
    sourceUrl: 'https://www.nationwide.co.uk/credit-cards/credit-card-rates-and-details',
    additionalSources: [{
      label: 'Nationwide offer and eligibility',
      url: 'https://www.nationwide.co.uk/credit-cards/purchase-credit-card',
    }],
    lastVerified: verifiedDate,
    eligibilityDisclosures: 'UK residents aged 18 or over with at least £5,000 annual income before tax and a Nationwide current account, savings account or mortgage. Introductory offers have extra conditions.',
    verificationStatus: 'verified',
  },
  {
    id: 'john-lewis-partnership',
    name: 'John Lewis Partnership Credit Card',
    network: 'Mastercard',
    issuer: 'NewDay Ltd',
    country: 'United Kingdom',
    annualFee: 0,
    currency: 'GBP',
    representativeApr: 29.9,
    foreignTransactionFee: 2.95,
    rewards: 'The standard rate is 5 points per £4 at John Lewis and Waitrose, and 1 point per £10 on eligible purchases elsewhere.',
    rewardStyle: 'Retailer points',
    benefits: ['500 points convert to a £5 John Lewis and Waitrose voucher.', 'Track points and manage the account in the issuer’s card app.'],
    comparisonPerk: 'John Lewis and Waitrose vouchers',
    spendingCategories: ['everyday', 'groceries-fuel'],
    travelSuitability: 'occasional',
    applicationUrl: 'https://www.johnlewismoney.com/partnership-credit-card',
    sourceUrl: 'https://apply.newdaycards.com/api/summary-box/johnlewis',
    additionalSources: [{ label: 'John Lewis product and application', url: 'https://www.johnlewismoney.com/partnership-credit-card' }],
    lastVerified: verifiedDate,
    eligibilityDisclosures: 'UK residents aged 18 or over with 12 months of UK address history, a UK mobile number and an email address. New applicants must not have held the card in the last 12 months. Credit is subject to status.',
    verificationStatus: 'verified',
  },
  {
    id: 'lloyds-world-elite',
    name: 'Lloyds World Elite Mastercard',
    network: 'Mastercard',
    issuer: 'Lloyds Bank plc',
    country: 'United Kingdom',
    annualFee: 180,
    currency: 'GBP',
    representativeApr: 55,
    foreignTransactionFee: 0,
    rewards: '0.5% cashback on eligible purchases up to £15,000 per card year, then 1% on eligible spending above that threshold.',
    rewardStyle: 'Tiered cashback',
    benefits: ['No issuer fee on non-sterling purchases.', 'Priority Pass lounge access and airport security fast track at participating airports. Terms and guest fees apply.'],
    comparisonPerk: 'Airport lounges and security fast track',
    spendingCategories: ['everyday', 'travel-dining'],
    travelSuitability: 'frequent',
    applicationUrl: 'https://www.lloydsbank.com/credit-cards/mastercard-world-elite.html',
    sourceUrl: 'https://www.lloydsbank.com/credit-cards/mastercard-world-elite.html',
    lastVerified: verifiedDate,
    eligibilityDisclosures: 'UK residents aged 18 or over with regular income. Lloyds sets criteria for credit history and recent declined applications. Credit is subject to status.',
    verificationStatus: 'verified',
    feeNote: 'Billed at £15 per month.',
    aprNote: 'Representative APR includes the account fee.',
  },
  {
    id: 'amex-cashback-everyday',
    name: 'Amex Cashback Everyday Credit Card',
    network: 'American Express',
    issuer: 'American Express Services Europe Limited',
    country: 'United Kingdom',
    annualFee: 0,
    currency: 'GBP',
    representativeApr: 29.1,
    foreignTransactionFee: 2.99,
    rewards: 'Standard cashback is 0.5% on the first £10,000 of eligible purchases per membership year and 1% above it. A minimum £3,000 annual spend applies.',
    rewardStyle: 'Tiered cashback',
    benefits: ['Eligible card purchases can qualify for purchase protection.', 'Available American Express Offers depend on the merchant and offer terms.'],
    comparisonPerk: 'Eligible purchase protection',
    spendingCategories: ['everyday', 'groceries-fuel'],
    travelSuitability: 'occasional',
    applicationUrl: 'https://www.americanexpress.com/en-gb/credit-cards/platinum-cashback-everyday-credit-card/',
    sourceUrl: 'https://www.americanexpress.com/en-gb/credit-cards/platinum-cashback-everyday-credit-card/',
    additionalSources: [{
      label: 'American Express rates and fees',
      url: 'https://icm.aexp-static.com/Internet/internationalcardshop/en_gb/pdf/platinum-cashback-everyday-credit-card/Plat-CB-everyday-SB.pdf',
    }],
    lastVerified: verifiedDate,
    eligibilityDisclosures: 'Age 18 or over, permanent UK address, UK bank or building society account, no history of bad debt and at least £15,000 annual income.',
    verificationStatus: 'verified',
  },
  {
    id: 'amex-marriott-bonvoy',
    name: 'Marriott Bonvoy American Express Card',
    network: 'American Express',
    issuer: 'American Express Services Europe Limited',
    country: 'United Kingdom',
    annualFee: 95,
    currency: 'GBP',
    representativeApr: 52.5,
    foreignTransactionFee: 2.99,
    rewards: 'Earn 2 Marriott Bonvoy points per eligible £1 and 6 points per eligible £1 at qualifying Marriott properties.',
    rewardStyle: 'Hotel loyalty points',
    benefits: ['Automatic Marriott Bonvoy Silver Elite status while eligible.', '15 Elite Night Credits on approval for new cardmembers and each calendar year thereafter, subject to terms.'],
    comparisonPerk: 'Marriott status and night credits',
    spendingCategories: ['travel-dining'],
    travelSuitability: 'occasional',
    applicationUrl: 'https://www.americanexpress.com/en-gb/credit-cards/marriott-bonvoy-credit-card/',
    sourceUrl: 'https://www.americanexpress.com/en-gb/credit-cards/marriott-bonvoy-credit-card/',
    additionalSources: [{
      label: 'American Express rates and fees',
      url: 'https://icm.aexp-static.com/Internet/internationalcardshop/en_gb/pdf/marriott-credit-card/Marriott-SummaryBox.pdf',
    }],
    lastVerified: verifiedDate,
    eligibilityDisclosures: 'Age 18 or over, permanent UK address, UK bank or building society account, no history of bad debt, at least £20,000 annual income and a Marriott Bonvoy membership number.',
    verificationStatus: 'verified',
    aprNote: 'Representative APR includes the annual fee.',
  },
]

const officialHosts = new Set([
  'www.barclaycard.co.uk',
  'www.nationwide.co.uk',
  'www.johnlewismoney.com',
  'apply.newdaycards.com',
  'www.lloydsbank.com',
  'www.americanexpress.com',
  'icm.aexp-static.com',
])

function isOfficialHttpsUrl(value: string): boolean {
  const url = new URL(value)
  return url.protocol === 'https:' && officialHosts.has(url.hostname) && !url.username && !url.password
}

export function validateCards(records: readonly Card[]): void {
  const ids = new Set<string>()

  for (const card of records) {
    const amounts = [card.annualFee, card.representativeApr, card.foreignTransactionFee]
    const sourceUrls = [card.applicationUrl, card.sourceUrl, ...(card.additionalSources ?? []).map((source) => source.url)]
    const date = new Date(card.lastVerified)
    const hasInvalidAmount = amounts.some((amount) => amount !== null && (!Number.isFinite(amount) || amount < 0))
    const hasMissingAmount = card.verificationStatus === 'verified' && amounts.includes(null)
    const details = [card.name, card.issuer, card.rewards, card.rewardStyle, card.comparisonPerk, card.eligibilityDisclosures, ...card.benefits]

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(card.id) || ids.has(card.id)) {
      throw new Error(`Invalid or duplicate card ID: ${card.id}`)
    }
    if (!networks.includes(card.network) || card.country !== 'United Kingdom' || card.currency !== 'GBP') {
      throw new Error(`Invalid network, country or currency for ${card.id}`)
    }
    if (hasInvalidAmount || hasMissingAmount || !sourceUrls.every(isOfficialHttpsUrl)) {
      throw new Error(`Invalid or unsourced financial terms for ${card.id}`)
    }
    if (!details.every((detail) => detail.trim()) || !card.benefits.length || !card.spendingCategories.length) {
      throw new Error(`Incomplete card details for ${card.id}`)
    }
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== card.lastVerified) {
      throw new Error(`Invalid verification date for ${card.id}`)
    }

    ids.add(card.id)
  }
}

validateCards(samples)

export const cards = samples

const sterling = new Intl.NumberFormat('en-GB', {
  style: 'currency',
  currency: 'GBP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatGBP(amount: number | null): string {
  return amount === null ? 'Unavailable' : sterling.format(amount)
}

export function formatForeignFee(amount: number | null): string {
  return amount === null ? 'Unavailable' : `${amount}%`
}
