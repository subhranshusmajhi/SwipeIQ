import { cards, type Card, type SpendingCategory } from './cards'

export type TravelFrequency = 'rarely' | 'sometimes' | 'often'
export type AnnualFeePreference = 'none' | 'up-to-100' | 'perks'

export interface FinderAnswers {
  spending: SpendingCategory
  travel: TravelFrequency
  fee: AnnualFeePreference
}

export interface CardMatch {
  card: Card
  reasons: string[]
}

const feeLimits: Record<AnnualFeePreference, number> = {
  none: 0,
  'up-to-100': 100,
  perks: Number.POSITIVE_INFINITY,
}

const spendingReasons: Record<SpendingCategory, string> = {
  'groceries-fuel': 'Suited to grocery and fuel spending',
  'travel-dining': 'Suited to travel and dining spending',
  everyday: 'Suited to a mix of everyday spending',
}

const travelPoints = {
  rarely: { noForeignFee: 0, suitability: 0 },
  sometimes: { noForeignFee: 3, suitability: 1 },
  often: { noForeignFee: 5, suitability: 2 },
}

export function findCards(answers: FinderAnswers, catalog: readonly Card[] = cards): CardMatch[] {
  const maxFee = feeLimits[answers.fee]
  const points = travelPoints[answers.travel]

  return catalog
    .flatMap((card) => {
      if (
        card.country !== 'United Kingdom' ||
        card.verificationStatus !== 'verified' ||
        card.annualFee === null ||
        card.annualFee > maxFee
      ) {
        return []
      }

      const reasons: string[] = []
      let score = 0

      if (card.spendingCategories.includes(answers.spending)) {
        score += 4
        reasons.push(spendingReasons[answers.spending])
      }

      if (points.noForeignFee && card.foreignTransactionFee === 0) {
        score += points.noForeignFee
        reasons.push('No foreign purchase fee')
      }

      if (points.suitability && card.travelSuitability === 'frequent') {
        score += points.suitability
        reasons.push('Suited to frequent travel')
      }

      if (card.annualFee === 0) {
        reasons.push('No annual fee')
      } else if (answers.fee === 'up-to-100') {
        reasons.push('Annual fee within your £100 limit')
      } else if (!reasons.length) {
        reasons.push('Within the annual fee range you selected')
      }

      return [{ card, reasons, score, annualFee: card.annualFee }]
    })
    .sort((first, second) =>
      second.score - first.score ||
      first.annualFee - second.annualFee ||
      first.card.name.localeCompare(second.card.name, 'en-GB'),
    )
    .slice(0, 3)
    .map(({ card, reasons }) => ({ card, reasons }))
}
