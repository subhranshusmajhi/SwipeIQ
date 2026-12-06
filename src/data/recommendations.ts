import { cards, formatINR } from './cards'
import type { IndianCard, SpendingCategory } from './types'
import { simulateCardRewards, type MonthlyCategorySpend } from '../lib/calculators'

export type TravelFrequency = 'rarely' | 'sometimes' | 'often'
export type AnnualFeePreference = 'none' | 'up-to-1500' | 'perks'
export type RewardGoal = 'cashback' | 'travel' | 'upi'
export type RepaymentHabit = 'full' | 'carry'

export interface FinderAnswers {
  monthlySpendInr: number
  spending: SpendingCategory
  rewardGoal: RewardGoal
  upiUsage: boolean
  travel: TravelFrequency
  loungeNeeded: boolean
  fee: AnnualFeePreference
  repaymentHabit: RepaymentHabit
}

export interface CardMatch {
  card: IndianCard
  reasons: string[]
  estimatedAnnualNetRewards: number
  annualFeeWithGst: number
  keyWatchout: string
}

const feeLimits: Record<AnnualFeePreference, number> = {
  none: 0,
  'up-to-1500': 1500,
  perks: Number.POSITIVE_INFINITY,
}

const spendingReasons: Record<SpendingCategory, string> = {
  'online-shopping': 'Strong fit for online shopping spend',
  'groceries-dining': 'Suited to dining and grocery spending',
  'travel-dining': 'Suited to travel and dining rewards',
  'utilities-bills': 'Supports utility and bill payment rewards',
  fuel: 'Built for fuel surcharge savings & rewards',
  'upi-merchants': 'Supports RuPay Credit Card on UPI',
  international: 'Low or zero foreign currency markup',
  everyday: 'Balanced everyday retail earn rate',
}

function buildScenario(monthlySpendInr: number, primary: SpendingCategory, upiUsage: boolean): MonthlyCategorySpend {
  const m = Math.max(0, monthlySpendInr)
  const base: MonthlyCategorySpend = {
    onlineShopping: m * 0.25,
    diningGroceries: m * 0.25,
    utilitiesBills: m * 0.1,
    upiMerchants: upiUsage ? m * 0.2 : 0,
    fuel: m * 0.05,
    travelPortal: m * 0.05,
    generalOffline: m * (upiUsage ? 0.1 : 0.3),
    excludedSpend: 0,
  }
  if (primary === 'online-shopping') base.onlineShopping += m * 0.25
  if (primary === 'groceries-dining') base.diningGroceries += m * 0.25
  if (primary === 'travel-dining') base.travelPortal += m * 0.25
  if (primary === 'utilities-bills') base.utilitiesBills += m * 0.25
  if (primary === 'fuel') base.fuel += m * 0.25
  if (primary === 'upi-merchants') base.upiMerchants += m * 0.25
  return base
}

export function findCards(answers: FinderAnswers, catalog: readonly IndianCard[] = cards): CardMatch[] {
  const maxFee = feeLimits[answers.fee]
  const scenario = buildScenario(answers.monthlySpendInr, answers.spending, answers.upiUsage)

  return catalog
    .flatMap((card) => {
      if (
        card.country !== 'India' ||
        card.productCategory === 'debit' ||
        card.productCategory === 'prepaid-forex' ||
        card.annualFee === null ||
        card.annualFee > maxFee
      ) {
        return []
      }
      // If user carries a balance, exclude charge cards (full balance due monthly)
      if (answers.repaymentHabit === 'carry' && card.productCategory === 'charge') {
        return []
      }

      const sim = simulateCardRewards(card, scenario)
      const feeWithGst = card.gstApplicable ? Math.round(card.annualFee * 1.18) : card.annualFee
      const waived = card.annualFeeWaiverSpend !== null && answers.monthlySpendInr * 12 >= card.annualFeeWaiverSpend
      const effectiveFee = waived ? 0 : feeWithGst
      const net = Math.round(sim.annualRewards - effectiveFee)

      const reasons: string[] = []
      let score = 0

      if (card.spendingCategories.includes(answers.spending)) {
        score += 4
        reasons.push(spendingReasons[answers.spending])
      }

      if (answers.upiUsage && card.rupayUpiSupport) {
        score += 4
        reasons.push('Verified RuPay Credit Card on UPI')
      } else if (answers.rewardGoal === 'upi' && card.rupayUpiSupport) {
        score += 5
        reasons.push('Supports RuPay UPI merchant Scan & Pay')
      }

      if (answers.rewardGoal === 'cashback' && card.subCategories.includes('cashback')) {
        score += 3
        reasons.push('Direct cashback / statement credit structure')
      }
      if (answers.rewardGoal === 'travel' && card.subCategories.includes('travel')) {
        score += 3
        reasons.push('Travel miles, hotel transfers, or 0% forex')
      }

      if (answers.travel === 'often' && card.foreignTransactionFee === 0) {
        score += 5
        reasons.push('0% foreign currency markup')
      } else if (answers.travel !== 'rarely' && card.travelSuitability === 'frequent') {
        score += 2
        reasons.push('Suited to frequent travel')
      }

      if (answers.loungeNeeded && (card.domesticAirportLounge.visitsPerYear === null || (card.domesticAirportLounge.visitsPerYear ?? 0) > 0)) {
        score += 2
        reasons.push(`Domestic lounge benefit (${card.domesticAirportLounge.spendCondition.slice(0, 56)}...)`)
      }

      if (card.annualFee === 0) {
        reasons.push('Lifetime Free (₹0 annual fee)')
      } else if (waived) {
        reasons.push(`Spend meets ${formatINR(card.annualFeeWaiverSpend)} annual fee waiver`)
      } else if (!reasons.length) {
        reasons.push('Within your selected annual fee comfort range')
      }

      // Tie-break gently by estimated net value
      score += Math.max(-2, Math.min(4, net / 5000))

      return [{
        card,
        reasons: reasons.slice(0, 4),
        estimatedAnnualNetRewards: net,
        annualFeeWithGst: effectiveFee,
        keyWatchout: card.keyCatches[0] ?? card.disadvantages[0] ?? 'Check MITC before applying.',
        score,
        annualFee: card.annualFee,
      }]
    })
    .sort((a, b) =>
      b.score - a.score ||
      b.estimatedAnnualNetRewards - a.estimatedAnnualNetRewards ||
      a.annualFee - b.annualFee ||
      a.card.name.localeCompare(b.card.name, 'en-IN'),
    )
    .slice(0, 4)
    .map(({ card, reasons, estimatedAnnualNetRewards, annualFeeWithGst, keyWatchout }) => ({
      card,
      reasons,
      estimatedAnnualNetRewards,
      annualFeeWithGst,
      keyWatchout,
    }))
}
