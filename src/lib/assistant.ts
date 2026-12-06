import { cards, formatFeeWithGst, formatForeignFee, formatINR, formatISTDate } from '../data/cards'
import { policyChanges } from '../data/changes'
import { educationTopics } from '../data/education'
import type { IndianCard } from '../data/types'
import { simulateCardRewards, type MonthlyCategorySpend } from './calculators'

export interface AssistantCitation {
  label: string
  url: string
  lastVerified: string
}

export interface AssistantReply {
  answer: string
  bullets: string[]
  citations: AssistantCitation[]
  limitationNote?: string
}

const sampleSpend: MonthlyCategorySpend = {
  onlineShopping: 12000,
  diningGroceries: 8000,
  utilitiesBills: 4000,
  upiMerchants: 6000,
  fuel: 3000,
  travelPortal: 5000,
  generalOffline: 4000,
  excludedSpend: 0,
}

export function answerSwipeQuery(rawQuery: string, customSpend?: MonthlyCategorySpend): AssistantReply {
  // Sanitize input and guard against prompt-injection style instructions
  const q = rawQuery.trim().slice(0, 400).toLowerCase()
  if (!q) {
    return {
      answer: 'Ask about verified Indian cards, RuPay on UPI, annual fees, lounge spend rules, forex markup, or recent policy changes.',
      bullets: [],
      citations: [],
    }
  }

  // Never process sensitive PII or fabricate approvals
  if (/\b(pan|aadhaar|aadhar|cvv|otp|pin|card number|approval probability|cibil score needed)\b/i.test(q)) {
    return {
      answer: 'For your privacy and security, SwipeIQ never accepts PAN, Aadhaar, card numbers, CVVs, OTPs, or banking credentials, and never invents undisclosed credit score cut-offs or approval odds.',
      bullets: [
        'Use official bank portals for pre-qualified eligibility checks.',
        'If an issuer does not publish an income or bureau threshold, SwipeIQ marks it as Not disclosed.',
      ],
      citations: [
        { label: 'RBI Credit Card Issuance & Conduct Directions', url: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436', lastVerified: '2026-12-06' },
      ],
    }
  }

  // 1. RuPay Credit Card on UPI queries
  if (q.includes('upi') || q.includes('rupay')) {
    const upiCards = cards.filter((c) => c.rupayUpiSupport && c.productCategory === 'credit')
    return {
      answer: `SwipeIQ currently tracks ${upiCards.length} verified/partially-verified credit cards supporting RuPay Credit Card on UPI (P2M merchant QR payments only).`,
      bullets: upiCards.map(
        (c) => `${c.name} (${c.issuer}) — Annual fee: ${formatFeeWithGst(c.annualFee, c.gstApplicable)} · UPI rule: ${c.upiRewardRules} · Last verified ${formatISTDate(c.lastVerified)}`,
      ),
      citations: upiCards.map((c) => ({ label: `${c.name} Official Page`, url: c.officialProductUrl, lastVerified: c.lastVerified })),
      limitationNote: 'NPCI blocks P2P transfers and cash withdrawals on RuPay credit-on-UPI; check excluded MCCs and ₹5,000 first-24h limits.',
    }
  }

  // 2. Lifetime Free queries
  if (q.includes('lifetime free') || q.includes('ltf') || q.includes('free card') || q.includes('annual fee')) {
    const ltfCards = cards.filter((c) => c.feeStructure === 'lifetime-free')
    return {
      answer: `These ${ltfCards.length} credit cards in the verified SwipeIQ database have a ₹0 joining and ₹0 annual fee structure (distinct from spend-waived or first-year-free promos):`,
      bullets: ltfCards.map(
        (c) => `${c.name} (${c.network}) — ${c.rewardsSummary} · Catch: ${c.keyCatches[0]}`,
      ),
      citations: ltfCards.map((c) => ({ label: c.name, url: c.officialProductUrl, lastVerified: c.lastVerified })),
    }
  }

  // 3. Lounge / policy change queries
  if (q.includes('lounge') || q.includes('change') || q.includes('devaluation') || q.includes('sbi cashback') || q.includes('scapia')) {
    const relevant = policyChanges.filter((ch) =>
      q.includes('lounge') ? ch.category === 'Lounge Rules' : true,
    ).slice(0, 5)
    return {
      answer: 'Here are the verified policy and lounge rule changes tracked in SwipeIQ’s database:',
      bullets: relevant.map(
        (ch) => `[Effective ${formatISTDate(ch.effectiveDate)}] ${ch.title} — ${ch.summary}`,
      ),
      citations: relevant.map((ch) => ({ label: ch.sourceLabel, url: ch.sourceUrl, lastVerified: ch.verifiedDate })),
    }
  }

  // 3b. Zero Forex queries
  if (q.includes('zero forex') || q.includes('0% forex') || q.includes('forex')) {
    const zeroFx = cards.filter((c) => c.foreignTransactionFee === 0)
    return {
      answer: `SwipeIQ tracks ${zeroFx.length} verified cards offering 0% foreign currency markup (saving ~4.13% vs typical 3.5% + 18% GST cards):`,
      bullets: zeroFx.map(
        (c) =>
          `${c.name} (${c.issuer}, ${c.network}) — Fee: ${formatFeeWithGst(c.annualFee, c.gstApplicable)} · Lounge condition: ${c.domesticAirportLounge.spendCondition}`,
      ),
      citations: zeroFx.map((c) => ({ label: c.name, url: c.officialProductUrl, lastVerified: c.lastVerified })),
      limitationNote: 'Always pay in local foreign currency abroad and decline terminal Dynamic Currency Conversion (DCC).',
    }
  }

  // 4. Highest rewards / best card for spending
  if (q.includes('highest') || q.includes('best') || q.includes('net reward') || q.includes('cashback') || q.includes('forex') || q.includes('travel')) {
    const spend = customSpend ?? sampleSpend
    const ranked = cards
      .filter((c) => c.productCategory === 'credit')
      .map((c) => {
        const sim = simulateCardRewards(c, spend)
        const fee = c.gstApplicable ? Math.round((c.annualFee ?? 0) * 1.18) : (c.annualFee ?? 0)
        return { card: c, sim, net: Math.round(sim.annualRewards - fee) }
      })
      .sort((a, b) => b.net - a.net)
      .slice(0, 4)

    return {
      answer: `Based on deterministic simulation (no single universal winner — depends on your exact spend mix & point valuation), top net annual estimates on ₹${Math.round(Object.values(spend).reduce((a, b) => a + b, 0)).toLocaleString('en-IN')}/month are:`,
      bullets: ranked.map(
        ({ card, sim, net }) =>
          `${card.name}: Est. ${formatINR(sim.annualRewards)}/yr rewards − ${formatFeeWithGst(card.annualFee, card.gstApplicable)} fee = ${formatINR(net)} net · Forex: ${formatForeignFee(card.foreignTransactionFee)} · Catch: ${card.keyCatches[0]}`,
      ),
      citations: ranked.map(({ card }) => ({ label: card.name, url: card.officialProductUrl, lastVerified: card.lastVerified })),
      limitationNote: 'Open the Cashback Simulator or Card Finder to plug in your exact monthly INR numbers.',
    }
  }

  // 5. Repaying in full / interest / MAD / closure / RBI queries
  if (q.includes('interest') || q.includes('full') || q.includes('minimum') || q.includes('mad') || q.includes('emi') || q.includes('close') || q.includes('closure') || q.includes('rbi')) {
    const hits = educationTopics.filter((t) =>
      q.includes('close') || q.includes('closure')
        ? t.id === 'card-closure-rbi' || t.id === 'rbi-ombudsman'
        : t.id === 'credit-card-interest' || t.id === 'minimum-amount-due' || t.id === 'emi-costs-nocost',
    )
    return {
      answer: hits[0]?.summary ?? 'Carrying a credit card balance revokes your interest-free grace period on both unpaid and new transactions.',
      bullets: hits.flatMap((h) => [
        `${h.title}: ${h.summary}`,
        ...(h.workedExampleInr ? [`Example: ${h.workedExampleInr}`] : []),
      ]),
      citations: hits.map((h) => ({ label: h.sourceLabel, url: h.sourceUrl, lastVerified: '2026-12-06' })),
    }
  }

  // 6. Specific card lookup by name/issuer keywords
  const matchedCards = cards.filter((c: IndianCard) => {
    const tokens = q.split(/\s+/).filter((t) => t.length >= 3)
    const haystack = `${c.name} ${c.issuer} ${c.network} ${c.subCategories.join(' ')}`.toLowerCase()
    return tokens.some((t) => haystack.includes(t))
  }).slice(0, 4)

  if (matchedCards.length > 0) {
    return {
      answer: `Found ${matchedCards.length} matching product(s) in SwipeIQ’s verified Indian database:`,
      bullets: matchedCards.map(
        (c) =>
          `${c.name} (${c.productCategory.toUpperCase()} · ${c.network}) — Fee: ${formatFeeWithGst(c.annualFee, c.gstApplicable)} · Rewards: ${c.rewardsSummary} · Catch: ${c.keyCatches[0]} · Verified: ${formatISTDate(c.lastVerified)}`,
      ),
      citations: matchedCards.map((c) => ({
        label: `${c.name} (Official)`,
        url: c.officialProductUrl,
        lastVerified: c.lastVerified,
      })),
    }
  }

  return {
    answer: 'I could not match a specific verified card or rule to that query without guessing. Try asking about RuPay UPI cards, Lifetime Free cards, SBI Cashback, HDFC Millennia, Axis Atlas, lounge changes, or credit card interest.',
    bullets: [],
    citations: [],
    limitationNote: 'SwipeIQ’s local assistant only answers from verified database records and deterministic calculators.',
  }
}
