import type { IndianCard } from '../data/types'
import { simulateCardRewards, GST_RATE, roundINR, type MonthlyCategorySpend } from './calculators'

export interface RealValueInput {
  monthlySpend: MonthlyCategorySpend
  annualForeignSpendInr: number
  pointValueInrOverride?: number | null
  personalPerkValueInr?: number
  expectedRedemptionsPerYear?: number
  redemptionFeePerRequestInr?: number
}

export interface RealValueBreakdown {
  cardId: string
  cardName: string
  grossAnnualRewardsInr: number
  welcomeValueInr: number
  renewalValueInr: number
  firstYearFeesWithGstInr: number
  subsequentYearFeesWithGstInr: number
  subsequentYearFeeWaived: boolean
  forexCostWithGstInr: number
  redemptionCostWithGstInr: number
  firstYearNetValueInr: number
  subsequentYearNetValueInr: number
  effectiveRewardRatePct: number
  capUtilizationNotes: string[]
  exclusionsApplied: readonly string[]
  assumptions: string[]
  incompleteDataWarning: string | null
  stepByStepLines: string[]
}

export function computeRealValue(card: IndianCard, input: RealValueInput): RealValueBreakdown {
  const sim = simulateCardRewards(card, input.monthlySpend, input.pointValueInrOverride)
  const annualSpend =
    (input.monthlySpend.onlineShopping +
      input.monthlySpend.diningGroceries +
      input.monthlySpend.utilitiesBills +
      input.monthlySpend.upiMerchants +
      input.monthlySpend.fuel +
      input.monthlySpend.travelPortal +
      input.monthlySpend.generalOffline +
      input.monthlySpend.excludedSpend) *
    12

  const gstMult = card.gstApplicable ? 1 + GST_RATE : 1
  const joining = card.joiningFee ?? 0
  const annual = card.annualFee ?? 0

  const firstYearFeesWithGstInr = roundINR(joining * gstMult)
  const subsequentYearFeeWaived =
    card.annualFee === 0 ||
    (card.annualFeeWaiverSpend !== null && annualSpend >= card.annualFeeWaiverSpend)
  const subsequentYearFeesWithGstInr = subsequentYearFeeWaived ? 0 : roundINR(annual * gstMult)

  const forexPct = card.foreignTransactionFee ?? 0
  const forexCostWithGstInr = roundINR(Math.max(0, input.annualForeignSpendInr) * (forexPct / 100) * (1 + GST_RATE))

  const redemptionFee = Math.max(0, input.redemptionFeePerRequestInr ?? 0)
  const redemptions = Math.max(0, input.expectedRedemptionsPerYear ?? (redemptionFee > 0 ? 2 : 0))
  const redemptionCostWithGstInr = roundINR(redemptionFee * redemptions * (1 + GST_RATE))

  const welcomeValueInr = roundINR(Math.max(0, input.personalPerkValueInr ?? 0))
  const renewalValueInr = 0

  const totalGrossFirstYear = roundINR(sim.annualRewards + welcomeValueInr)
  const firstYearNetValueInr = roundINR(
    totalGrossFirstYear - firstYearFeesWithGstInr - forexCostWithGstInr - redemptionCostWithGstInr,
  )
  const subsequentYearNetValueInr = roundINR(
    sim.annualRewards + renewalValueInr - subsequentYearFeesWithGstInr - forexCostWithGstInr - redemptionCostWithGstInr,
  )

  const totalOutflowSpend = annualSpend + Math.max(0, input.annualForeignSpendInr)
  const effectiveRewardRatePct =
    totalOutflowSpend > 0 ? roundINR((subsequentYearNetValueInr / totalOutflowSpend) * 100) : 0

  let incompleteDataWarning: string | null = null
  if (card.joiningFee === null || card.annualFee === null) {
    incompleteDataWarning = 'Joining or annual fee is not publicly disclosed by the issuer; estimate treats undisclosed fees cautiously.'
  } else if (card.verificationStatus === 'partially-verified') {
    incompleteDataWarning = `Some MITC documents on ${card.issuer} require manual portal verification; confirm active caps before relying on this estimate.`
  }

  const stepByStepLines = [
    `Annual gross simulated rewards across eligible categories: ₹${sim.annualRewards.toLocaleString('en-IN')}/yr.`,
    `Year 1 fee impact: ₹${firstYearFeesWithGstInr.toLocaleString('en-IN')} (${card.gstApplicable ? 'incl. 18% GST' : 'tax-inclusive'}).`,
    subsequentYearFeeWaived
      ? `Year 2+ renewal fee: ₹0 (${card.annualFee === 0 ? 'Lifetime Free' : `waived at ₹${card.annualFeeWaiverSpend?.toLocaleString('en-IN')}/yr spend`}).`
      : `Year 2+ renewal fee: ₹${subsequentYearFeesWithGstInr.toLocaleString('en-IN')} (waiver threshold not met).`,
    forexCostWithGstInr > 0
      ? `Foreign markup (${forexPct}% + 18% GST on ₹${input.annualForeignSpendInr.toLocaleString('en-IN')}): -₹${forexCostWithGstInr.toLocaleString('en-IN')}.`
      : `Foreign transaction cost modeled: ₹0.`,
  ]

  return {
    cardId: card.id,
    cardName: card.name,
    grossAnnualRewardsInr: sim.annualRewards,
    welcomeValueInr,
    renewalValueInr,
    firstYearFeesWithGstInr,
    subsequentYearFeesWithGstInr,
    subsequentYearFeeWaived,
    forexCostWithGstInr,
    redemptionCostWithGstInr,
    firstYearNetValueInr,
    subsequentYearNetValueInr,
    effectiveRewardRatePct,
    capUtilizationNotes: sim.capAppliedNotes,
    exclusionsApplied: card.excludedCategories,
    assumptions: sim.assumptions,
    incompleteDataWarning,
    stepByStepLines,
  }
}
