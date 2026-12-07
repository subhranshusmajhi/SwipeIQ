import { z } from 'zod'

export const networks = ['RuPay', 'Visa', 'Mastercard', 'American Express'] as const
export type Network = (typeof networks)[number]

export const productCategories = ['credit', 'debit', 'prepaid-forex', 'charge'] as const
export type ProductCategory = (typeof productCategories)[number]

export type CardSubCategory =
  | 'entry-level'
  | 'lifetime-free'
  | 'cashback'
  | 'shopping'
  | 'travel'
  | 'fuel'
  | 'dining'
  | 'lifestyle'
  | 'premium'
  | 'super-premium'
  | 'student-accessible'
  | 'secured-fd'
  | 'business'
  | 'co-branded'
  | 'rupay-upi'
  | 'standard-debit'
  | 'premium-debit'
  | 'international-debit'
  | 'forex-travel'
  | 'charge-card'

export type SpendingCategory =
  | 'everyday'
  | 'online-shopping'
  | 'groceries-dining'
  | 'travel-dining'
  | 'utilities-bills'
  | 'fuel'
  | 'upi-merchants'
  | 'international'

export type TravelSuitability = 'occasional' | 'frequent'
export type VerificationStatus = 'verified' | 'partially-verified' | 'awaiting-verification' | 'discontinued'
export type FeeStructure = 'lifetime-free' | 'first-year-free-promo' | 'paid-with-waiver' | 'paid-no-waiver' | 'account-linked'

export interface FieldProvenance {
  field: string
  sourceUrl: string
  section: string
  dateAccessed: string
  effectiveDate?: string
  status: 'verified' | 'partial' | 'not-disclosed' | 'conflict'
}

export interface RedemptionOption {
  option: string
  valuePerPointInr: number | null
  feeNote?: string
}

export interface AcceleratedRewardTier {
  category: string
  rateText: string
  effectiveRatePct?: number
  monthlyCapInr?: number | null
  quarterlyCapInr?: number | null
  notes?: string
}

export interface LoungeBenefit {
  visitsPerYear: number | null
  visitsPerQuarter?: number | null
  spendCondition: string
  programme: string
  guestAccess: string
  notes: string
}

export interface CardSource {
  label: string
  url: string
}

export interface IndianCard {
  id: string
  name: string
  issuer: string
  issuerId: string
  coBrandPartner?: string
  network: Network
  cardVariant: string
  productCategory: ProductCategory
  subCategories: readonly CardSubCategory[]
  spendingCategories: readonly SpendingCategory[]
  travelSuitability: TravelSuitability
  availabilityStatus: 'active' | 'invite-only' | 'discontinued' | 'revised'
  country: 'India'
  currency: 'INR'

  officialProductUrl: string
  applicationUrl: string
  mitcUrl: string | null
  feeScheduleUrl?: string | null
  rewardsTermsUrl?: string | null
  additionalSources?: readonly CardSource[]
  lastChecked?: string
  lastVerified: string
  effectiveDate?: string
  verificationStatus: VerificationStatus
  documentStatus: 'official-verified' | 'issuer-page-verified-mitc-protected' | 'partially-available'
  verificationNote?: string

  // Fees & Charges (INR)
  joiningFee: number | null
  annualFee: number | null
  gstApplicable: boolean
  feeStructure: FeeStructure
  annualFeeWaiver: string
  annualFeeWaiverSpend: number | null
  annualFeeWaiverRule?: 'gte' | 'gt' | 'conflict'
  annualFeeWaiverConflictNote?: string
  addOnCardFee: string
  monthlyFinanceCharge: number | null
  annualizedFinanceCharge: number | null
  interestFreePeriodDays: string
  latePaymentCharges: string
  cashAdvanceFee: string
  foreignTransactionFee: number | null
  overLimitFee: string
  emiProcessingFee: string
  replacementFee: string
  feeNote?: string

  // Debit / Prepaid / Forex specific fields
  accountRequirement?: string
  atmWithdrawalLimitDaily?: string
  posOnlineLimitDaily?: string
  atmCharges?: string
  reloadFee?: string

  // Rewards
  rewardStyle: string
  rewardsSummary: string
  baseRewardRatePct: number | null
  acceleratedRewards: readonly AcceleratedRewardTier[]
  rewardPointName?: string
  redemptionOptions: readonly RedemptionOption[]
  monthlyRewardCap: string
  annualRewardCap: string
  excludedCategories: readonly string[]
  minTransactionRequirement: string
  rewardExpiration: string
  milestoneRewards: string
  welcomeBenefits: string
  renewalBenefits: string
  transferPartners: readonly string[]

  // Travel & Lounge
  domesticAirportLounge: LoungeBenefit
  internationalAirportLounge: LoungeBenefit
  railwayLounge: string
  travelInsurance: string
  fuelSurchargeWaiver: string

  // UPI & RuPay
  rupayUpiSupport: boolean
  upiEligibleApps: string
  upiMerchantEligibility: string
  upiRewardRules: string
  upiExcludedCategories: readonly string[]
  upiLimitsAndFees: string

  // Eligibility
  minAge: string
  incomeRequirement: string
  employmentConditions: string
  fdRequirement: string
  bankingRelationship: string
  geographicRestrictions: string

  // Transparency & Analysis
  comparisonPerk: string
  keyCatches: readonly string[]
  advantages: readonly string[]
  disadvantages: readonly string[]
  benefits: readonly string[]
  fieldProvenance: readonly FieldProvenance[]
}

export interface IssuerRecord {
  id: string
  name: string
  shortCode: string
  accentColor: string
  category: 'Public Sector Bank' | 'Private Sector Bank' | 'Small Finance Bank' | 'Foreign Bank' | 'Card Subsidiary / NBFC'
  officialDomain: string
  cardsPortalUrl: string
  mitcPortalUrl: string
  researchStatus: 'verified-products' | 'researched-partial' | 'awaiting-detailed-mitc'
  productsIdentifiedCount: number
  productsVerifiedCount: number
  notes: string
}

export interface PolicyChangeRecord {
  id: string
  date: string
  effectiveDate: string
  issuer: string
  cardIds: readonly string[]
  category: 'Rewards' | 'Fees' | 'Lounge Rules' | 'Availability' | 'Eligibility' | 'UPI Conditions' | 'Regulatory'
  title: string
  summary: string
  impact: 'negative' | 'neutral' | 'positive'
  sourceUrl: string
  sourceLabel: string
  verifiedDate: string
}

const httpsUrlSchema = z.string().url().refine((value) => {
  const parsed = new URL(value)
  return parsed.protocol === 'https:' && !parsed.username && !parsed.password
}, 'Official source URL must use HTTPS without embedded credentials')

export const IndianCardSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().min(3),
  issuer: z.string().min(2),
  issuerId: z.string().min(2),
  network: z.enum(networks),
  productCategory: z.enum(productCategories),
  country: z.literal('India'),
  currency: z.literal('INR'),
  officialProductUrl: httpsUrlSchema,
  applicationUrl: httpsUrlSchema,
  mitcUrl: httpsUrlSchema.nullable(),
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  joiningFee: z.number().nonnegative().nullable(),
  annualFee: z.number().nonnegative().nullable(),
  monthlyFinanceCharge: z.number().nonnegative().nullable(),
  annualizedFinanceCharge: z.number().nonnegative().nullable(),
  foreignTransactionFee: z.number().nonnegative().nullable(),
  keyCatches: z.array(z.string().min(4)).min(1),
  advantages: z.array(z.string().min(4)).min(1),
  disadvantages: z.array(z.string().min(4)).min(1),
})
