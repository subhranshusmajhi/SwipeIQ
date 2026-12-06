import type { IndianCard } from '../data/types'

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (Math.abs(m - n) > 2) return 3
  const dp = Array.from({ length: n + 1 }, (_, i) => i)
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]
    dp[0] = i
    for (let j = 1; j <= n; j++) {
      const temp = dp[j]
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1])
      prev = temp
    }
  }
  return dp[n]
}

const synonyms: Record<string, readonly string[]> = {
  ltf: ['lifetime-free', 'lifetime free', 'zero annual fee'],
  upi: ['rupay', 'rupay-upi', 'qr', 'scan'],
  fd: ['secured-fd', 'fixed deposit', 'secured'],
  fx: ['forex', 'zero forex', '0%'],
  zero: ['0%', 'lifetime-free'],
  biz: ['business'],
}

export interface SearchHit {
  card: IndianCard
  score: number
}

export function searchCardsWithTolerance(catalog: readonly IndianCard[], rawQuery: string): SearchHit[] {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return catalog.map((card, idx) => ({ card, score: catalog.length - idx }))

  const rawTokens = q.split(/\s+/).filter(Boolean)
  const expandedTokens = rawTokens.map((t) => [t, ...(synonyms[t] ?? [])])

  const hits: SearchHit[] = []
  for (const card of catalog) {
    const haystack = [
      card.name,
      card.issuer,
      card.coBrandPartner ?? '',
      card.network,
      card.productCategory,
      card.comparisonPerk,
      card.rewardsSummary,
      ...card.subCategories,
      ...card.spendingCategories,
    ]
      .join(' ')
      .toLowerCase()

    const words = haystack.split(/[^a-z0-9₹%]+/).filter(Boolean)
    let matchedCount = 0
    let score = 0

    for (const tokenGroup of expandedTokens) {
      let tokenMatched = false
      for (const variant of tokenGroup) {
        if (card.name.toLowerCase().includes(variant)) {
          score += 12
          tokenMatched = true
          break
        }
        if (haystack.includes(variant)) {
          score += 7
          tokenMatched = true
          break
        }
        if (variant.length >= 4 && words.some((w) => levenshtein(variant, w) <= (variant.length >= 7 ? 2 : 1))) {
          score += 3
          tokenMatched = true
          break
        }
      }
      if (tokenMatched) matchedCount++
    }

    if (matchedCount === expandedTokens.length) {
      if (card.verificationStatus === 'verified') score += 2
      hits.push({ card, score })
    }
  }

  return hits.sort((a, b) => b.score - a.score || a.card.name.localeCompare(b.card.name, 'en-IN'))
}
