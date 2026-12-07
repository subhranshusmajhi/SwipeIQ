import test from 'node:test'
import assert from 'node:assert/strict'
import { cards, catalogStats, validateCards, formatINR, formatFeeWithGst, formatForeignFeeWithGst, getVerificationBadge } from '../src/data/cards'
import { CARD_BRAND_ASSET_REGISTRY, NETWORK_BRAND_REGISTRY } from '../src/data/brandRegistry'
import { getCardVisualProfile } from '../src/data/cardVisuals'
import { productCardSvg } from '../src/components/cardArt'
import { issuers } from '../src/data/issuers'
import {
  GST_RATE,
  calculateAnnualNetValue,
  calculateCreditCardRepayment,
  calculateEmiCost,
  calculateFeeBreakEven,
  calculateFeeWaiverProgress,
  calculateForeignTransactionCost,
  calculateFuelSurchargeSavings,
  convertRewardPoints,
  optimizeMultiCardSpend,
  simulateCardRewards,
  simulateFlipkartAxisQuarterlyRewards,
  simulateTataNeuUpiRewards,
} from '../src/lib/calculators'
import { computeRealValue } from '../src/lib/realValueEngine'
import { searchCardsWithTolerance } from '../src/lib/search'
import { evaluateSwipeOptions } from '../src/lib/swipeOptimizer'
import { findCards } from '../src/data/recommendations'
import { answerSwipeQuery } from '../src/lib/assistant'

const byId = (id: string) => {
  const card = cards.find((c) => c.id === id)
  assert.ok(card, `Expected card "${id}" in catalog`)
  return card
}

test('Catalog schema validation & separate category hygiene', () => {
  assert.doesNotThrow(() => validateCards(cards))
  assert.equal(catalogStats.issuersResearched, 22)
  assert.equal(
    catalogStats.productsVerified + catalogStats.productsPartiallyVerified,
    cards.length,
  )
  assert.ok(issuers.length >= 22, 'Expected 22+ researched Indian issuers')

  const categories = new Set(cards.map((c) => c.productCategory))
  assert.ok(categories.has('credit'))
  assert.ok(categories.has('debit'))
  assert.ok(categories.has('prepaid-forex'))
  assert.ok(categories.has('charge'))

  for (const card of cards) {
    assert.equal(card.country, 'India')
    assert.equal(card.currency, 'INR')
    assert.match(card.lastVerified, /^\d{4}-\d{2}-\d{2}$/)
    assert.ok(card.officialProductUrl.startsWith('https://'))
    assert.ok(card.applicationUrl.startsWith('https://'))
    if (card.mitcUrl) assert.ok(card.mitcUrl.startsWith('https://'))
  }
})

test('INR and GST formatting helpers', () => {
  assert.equal(GST_RATE, 0.18)
  assert.equal(formatINR(100000), '₹1,00,000')
  assert.equal(formatFeeWithGst(500, true), '₹500 + 18% GST (₹590)')
  assert.equal(formatFeeWithGst(0, true), '₹0 (Nil)')
})

test('1. Cashback Simulator enforces Apr 2026 SBI Cashback ₹2,000 online cap, HDFC Swiggy ₹1,500 cap, Axis ACE ₹500 combined cap', () => {
  const sbiCashback = byId('sbi-cashback')
  const sbiRes = simulateCardRewards(sbiCashback, {
    onlineShopping: 100000, // 5% = 5,000 -> capped at 2,000
    diningGroceries: 0,
    utilitiesBills: 0,
    upiMerchants: 0,
    fuel: 0,
    travelPortal: 0,
    generalOffline: 10000, // 1% = 100
    excludedSpend: 25000, // 0
  })
  assert.equal(sbiRes.monthlyRewards, 2100)
  assert.equal(sbiRes.excludedAmount, 25000)
  assert.ok(sbiRes.capAppliedNotes.some((n) => n.includes('₹2,000')))

  const swiggy = byId('hdfc-swiggy')
  const swiggyRes = simulateCardRewards(swiggy, {
    onlineShopping: 30000, // 5% = 1,500 (cap 1,500)
    diningGroceries: 30000, // 60% * 10% = 1,800 (capped at 1,500) + 40% * 1% = 120
    utilitiesBills: 0,
    upiMerchants: 0,
    fuel: 0,
    travelPortal: 0,
    generalOffline: 0,
    excludedSpend: 0,
  })
  assert.equal(swiggyRes.monthlyRewards, 3120)
  assert.ok(swiggyRes.capAppliedNotes.some((n) => n.includes('10% Swiggy cashback capped at ₹1,500')))

  const ace = byId('axis-ace')
  const aceRes = simulateCardRewards(ace, {
    onlineShopping: 0,
    diningGroceries: 10000, // 50% at 4% (200) + 50% at 1.5% (75)
    utilitiesBills: 10000, // 5% (500) -> 200+500 capped at 500
    upiMerchants: 0,
    fuel: 0,
    travelPortal: 0,
    generalOffline: 10000, // 1.5% = 150
    excludedSpend: 0,
  })
  assert.equal(aceRes.monthlyRewards, 725)
  assert.ok(aceRes.capAppliedNotes.some((n) => n.includes('₹500/month combined')))
})

test('2. Annual Net Value includes 18% GST on fees, forex & redemption fee plus +/-20% sensitivity', () => {
  const res = calculateAnnualNetValue({
    annualRewardsInr: 18000,
    annualFeeInr: 1000,
    gstApplicable: true,
    feeWaived: false,
    annualForeignSpendInr: 50000,
    foreignMarkupPct: 3.5,
    redemptionFeeInr: 99,
    personalPerkValueInr: 1000,
  })
  assert.equal(res.effectiveAnnualFeeWithGst, 1180)
  assert.equal(res.forexCostWithGst, 2065)
  assert.equal(res.redemptionCostWithGst, 116.82)
  assert.equal(res.grossBenefit, 19000)
  assert.equal(res.netAnnualValue, 15638.18)
  assert.ok(res.spendPlus20NetValue > res.netAnnualValue)
  assert.ok(res.spendMinus20NetValue < res.netAnnualValue)
})

test('3. Fee Waiver Tracker calculates remaining spend, monthly pace and advisory note', () => {
  const progress = calculateFeeWaiverProgress({
    waiverThresholdInr: 200000,
    eligibleSpendSoFarInr: 110000,
    monthsElapsed: 6,
    annualFeeWithGstInr: 1180,
  })
  assert.equal(progress.remainingSpendInr, 90000)
  assert.equal(progress.progressPct, 55)
  assert.equal(progress.monthsRemaining, 6)
  assert.equal(progress.requiredMonthlyPaceInr, 15000)
  assert.equal(progress.waiverAchieved, false)

  const done = calculateFeeWaiverProgress({
    waiverThresholdInr: 100000,
    eligibleSpendSoFarInr: 120000,
    monthsElapsed: 4,
    annualFeeWithGstInr: 590,
  })
  assert.equal(done.waiverAchieved, true)
  assert.equal(done.remainingSpendInr, 0)
})

test('4. Credit Card Repayment flags MAD trap when payment <= interest + 18% GST and amortizes when viable', () => {
  const trap = calculateCreditCardRepayment({
    outstandingBalanceInr: 50000,
    monthlyInterestRatePct: 3.5,
    monthlyPaymentInr: 2000,
    includeGstOnInterest: true,
  })
  assert.equal(trap.viable, false)
  assert.equal(trap.firstMonthInterestPlusGst, 2065)
  assert.ok(trap.warning?.includes('never decrease'))

  const viable = calculateCreditCardRepayment({
    outstandingBalanceInr: 50000,
    monthlyInterestRatePct: 3.5,
    monthlyPaymentInr: 8000,
    includeGstOnInterest: true,
  })
  assert.equal(viable.viable, true)
  assert.equal(viable.warning, null)
  assert.ok((viable.monthsToPayoff ?? 0) > 6 && (viable.monthsToPayoff ?? 0) < 12)
  assert.ok((viable.totalInterestAndGstInr ?? 0) > 0)
})

test('5. EMI Cost Calculator adds 18% GST on interest & processing fee and warns on No-Cost EMI', () => {
  const emi = calculateEmiCost({
    principalInr: 60000,
    annualInterestRatePct: 16,
    tenureMonths: 6,
    processingFeeInr: 299,
    isNoCostEmi: true,
    foregoneInstantDiscountInr: 2000,
  })
  assert.equal(emi.processingFeeWithGstInr, 352.82)
  assert.ok(emi.totalInterestInr > 2700)
  assert.ok(emi.gstOnInterestInr > 480)
  assert.ok(emi.noCostNotice?.includes('18% GST'))
  assert.ok(emi.effectiveExtraCostInr > emi.totalInterestInr + 2000)
})

test('6. Foreign Transaction Cost computes issuer markup + 18% GST and DCC comparison', () => {
  const fx = calculateForeignTransactionCost({
    inrEquivalentSpend: 100000,
    issuerMarkupPct: 3.5,
    dccMarkupPct: 4.5,
  })
  assert.equal(fx.baseMarkupFeeInr, 3500)
  assert.equal(fx.gstOnMarkupInr, 630)
  assert.equal(fx.totalIssuerForexCostInr, 4130)
  assert.equal(fx.effectiveMarkupWithGstPct, 4.13)
  assert.equal(fx.dccCostInr, 4500)
})

test('7. Reward Point Converter deducts redemption fee + 18% GST', () => {
  const conv = convertRewardPoints(10000, 0.25, 99)
  assert.equal(conv.grossValueInr, 2500)
  assert.equal(conv.redemptionFeeWithGstInr, 116.82)
  assert.equal(conv.netValueInr, 2383.18)
  assert.ok(conv.effectiveValuePerPointInr < 0.25)
})

test('8. Fuel Surcharge Savings enforces txn window & notes 18% GST non-refundability', () => {
  const valid = calculateFuelSurchargeSavings({
    monthlyFuelSpendInr: 6000,
    avgTransactionInr: 1500,
    minEligibleTxnInr: 500,
    maxEligibleTxnInr: 4000,
    monthlyWaiverCapInr: 100,
  })
  assert.equal(valid.txnEligible, true)
  assert.equal(valid.grossSurchargeInr, 60)
  assert.equal(valid.gstOnSurchargeInr, 10.8)
  assert.equal(valid.waiverCreditedInr, 60)
  assert.equal(valid.netOutOfPocketSurchargeInr, 10.8)

  const tooLow = calculateFuelSurchargeSavings({
    monthlyFuelSpendInr: 3000,
    avgTransactionInr: 300,
    minEligibleTxnInr: 500,
    maxEligibleTxnInr: 4000,
    monthlyWaiverCapInr: 100,
  })
  assert.equal(tooLow.txnEligible, false)
  assert.equal(tooLow.waiverCreditedInr, 0)
})

test('9. Multi-Card Optimizer assigns best card per spend bucket and compares vs single best card', () => {
  const portfolio = [byId('sbi-cashback'), byId('hdfc-swiggy'), byId('hdfc-tata-neu-infinity')]
  const opt = optimizeMultiCardSpend(portfolio, {
    onlineShopping: 20000,
    diningGroceries: 10000,
    utilitiesBills: 5000,
    upiMerchants: 10000,
    fuel: 0,
    travelPortal: 0,
    generalOffline: 5000,
    excludedSpend: 0,
  })
  assert.equal(opt.allocations.length, 5)
  assert.ok(opt.totalAnnualReward >= opt.singleBestCardAnnualReward)
})

test('Smart Card Finder respects fee limits, excludes charge cards on carry-balance, and ranks RuPay UPI cards', () => {
  const freeUpiMatches = findCards({
    monthlySpendInr: 25000,
    spending: 'upi-daily',
    rewardGoal: 'upi',
    upiUsage: true,
    travel: 'rarely',
    loungeNeeded: false,
    fee: 'none',
    repaymentHabit: 'full',
  })
  assert.ok(freeUpiMatches.length > 0)
  for (const m of freeUpiMatches) {
    assert.equal(m.card.annualFee, 0)
  }

  const carryMatches = findCards({
    monthlySpendInr: 40000,
    spending: 'groceries-dining',
    rewardGoal: 'cashback',
    upiUsage: false,
    travel: 'sometimes',
    loungeNeeded: false,
    fee: 'perks',
    repaymentHabit: 'carry',
  })
  assert.ok(carryMatches.every((m) => m.card.productCategory === 'credit'))
  assert.ok((carryMatches[0]?.keyWatchout.length ?? 0) > 10)
})

test('Source-grounded Assistant refuses PII and answers verified card & policy questions with citations', () => {
  const piiReply = answerSwipeQuery('My PAN is ABCDE1234F, what card will I get approved for?')
  assert.ok(piiReply.answer.includes('never accepts PAN'))
  assert.ok(piiReply.citations.some((c) => c.url.includes('rbi.org.in')))

  const sbiReply = answerSwipeQuery('What changed in SBI Cashback Card in April 2026?')
  assert.ok(sbiReply.citations.length > 0)
  assert.ok(sbiReply.answer.includes('₹2,000') || sbiReply.bullets.some((b) => b.includes('SBI')))

  const fxReply = answerSwipeQuery('Best zero forex cards?')
  assert.ok(fxReply.answer.includes('0% foreign currency markup'))
  assert.ok(fxReply.bullets.some((b) => b.includes('Scapia')))
})

test('Real Value Engine computes Year-1 vs Year-2+ net value with GST and waiver threshold', () => {
  const sbi = byId('sbi-cashback')
  const lowSpend = computeRealValue(sbi, {
    monthlySpend: {
      onlineShopping: 5000,
      diningGroceries: 1000,
      utilitiesBills: 0,
      upiMerchants: 0,
      fuel: 0,
      travelPortal: 0,
      generalOffline: 1000,
      excludedSpend: 0,
    },
    annualForeignSpendInr: 0,
  })
  assert.equal(lowSpend.firstYearFeesWithGstInr, 1178.82)
  assert.equal(lowSpend.subsequentYearFeeWaived, false)
  assert.equal(lowSpend.subsequentYearFeesWithGstInr, 1178.82)

  const highSpend = computeRealValue(sbi, {
    monthlySpend: {
      onlineShopping: 20000,
      diningGroceries: 0,
      utilitiesBills: 0,
      upiMerchants: 0,
      fuel: 0,
      travelPortal: 0,
      generalOffline: 0,
      excludedSpend: 0,
    },
    annualForeignSpendInr: 0,
  })
  assert.equal(highSpend.subsequentYearFeeWaived, true)
  assert.ok(highSpend.subsequentYearNetValueInr > highSpend.firstYearNetValueInr)
})

test('Fee break-even, typo-tolerant search & What Should I Swipe decision rules', () => {
  const be = calculateFeeBreakEven(999, true, 2.5, 200000)
  assert.equal(be.feeWithGst, 1178.82)
  assert.ok((be.annualSpendToBreakEven ?? 0) > 45000)

  const hits = searchCardsWithTolerance(cards, 'swigy')
  assert.ok(hits.some((h) => h.card.id === 'hdfc-swiggy'))
  assert.equal(cards.length, 37)
  assert.ok(cards.some((c) => c.id === 'hdfc-bizfirst' && c.subCategories.includes('business')))

  const upiRanked = evaluateSwipeOptions({
    amountInr: 2000,
    merchantId: 'upi-merchant',
    channel: 'upi',
    redemptionMode: 'cash',
    monthlyCapUsedPct: 0,
    selectedCards: [byId('sbi-cashback'), byId('hdfc-tata-neu-infinity')],
  })
  const visaResult = upiRanked.find((r) => r.card.id === 'sbi-cashback')
  const rupayResult = upiRanked.find((r) => r.card.id === 'hdfc-tata-neu-infinity')
  assert.equal(visaResult?.isEligible, false)
  assert.equal(rupayResult?.isEligible, true)
  assert.ok((rupayResult?.netRewardInr ?? 0) > 0)
})

test('Centralized brand registry covers all 37 products, 5 networks & generates clean XML SVGs', () => {
  assert.equal(CARD_BRAND_ASSET_REGISTRY.length, cards.length)
  assert.ok(NETWORK_BRAND_REGISTRY['Diners Club'])
  assert.ok(NETWORK_BRAND_REGISTRY.Visa)
  assert.ok(NETWORK_BRAND_REGISTRY.Mastercard)
  assert.ok(NETWORK_BRAND_REGISTRY.RuPay)
  assert.ok(NETWORK_BRAND_REGISTRY['American Express'])

  for (const card of cards) {
    const profile = getCardVisualProfile(card)
    for (const back of [false, true]) {
      const svg = productCardSvg(card, profile, back)
      assert.ok(svg.startsWith('<svg '))
      // Verify no unescaped ampersands break XML parsing
      assert.equal(svg.replace(/&amp;|&lt;|&gt;|&quot;|&#\d+;/g, '').includes('&'), false, `Unescaped & in ${card.id}`)
    }
  }
})

test('P0-1 Regression: Amazon Pay ICICI uses verified 1.99% forex markup with 18% GST handled separately', () => {
  const amazon = byId('icici-amazon-pay')
  assert.equal(amazon.foreignTransactionFee, 1.99)
  assert.equal(formatForeignFeeWithGst(amazon.foreignTransactionFee), '1.99% + 18% GST (2.35% eff.)')
  assert.equal(getVerificationBadge(amazon).label, 'MITC Verified')

  const fxCost = calculateForeignTransactionCost({
    inrEquivalentSpend: 100000,
    issuerMarkupPct: amazon.foreignTransactionFee ?? 0,
    dccMarkupPct: 5,
  })
  assert.equal(fxCost.baseMarkupFeeInr, 1990)
  assert.equal(fxCost.gstOnMarkupInr, 358.2)
  assert.equal(fxCost.totalIssuerForexCostInr, 2348.2)
  assert.equal(fxCost.effectiveMarkupWithGstPct, 2.35)

  const rv = computeRealValue(amazon, {
    monthlySpend: {
      onlineShopping: 10000,
      diningGroceries: 0,
      utilitiesBills: 0,
      upiMerchants: 0,
      fuel: 0,
      travelPortal: 0,
      generalOffline: 0,
      excludedSpend: 0,
    },
    annualForeignSpendInr: 100000,
  })
  assert.equal(rv.forexCostWithGstInr, 2348.2)
  assert.ok(rv.stepByStepLines.some((l) => l.includes('1.99% base + 18% GST separately')))

  const [fxSwipe] = evaluateSwipeOptions({
    amountInr: 10000,
    merchantId: 'international-fx',
    channel: 'direct',
    redemptionMode: 'cash',
    monthlyCapUsedPct: 0,
    selectedCards: [amazon],
  })
  assert.equal(fxSwipe.grossRewardInr, 0)
  assert.equal(fxSwipe.feeOrForexDragInr, 234.82)
  assert.equal(fxSwipe.netRewardInr, -234.82)
})

test('P0-2 Regression: Flipkart, Cleartrip & Myntra earn independently per statement quarter with single-month concentration, boundary reset & fee-waiver conflict', () => {
  const flipkartAxis = byId('axis-flipkart')
  assert.equal(flipkartAxis.annualFeeWaiverRule, 'conflict')
  assert.ok(getVerificationBadge(flipkartAxis).label.includes('Field Review'))

  // Axis PDF illustration + quarter boundary reset:
  // Concentrated month 1 spend on Cleartrip (₹90,000 * 5% = ₹4,500 -> ₹4,000 cap hit in 1 month, NOT monthly proration),
  // additional Q1 Cleartrip spend earns ₹0, Flipkart & Myntra keep their own independent ₹4,000 caps,
  // and Q2 resets all three merchant caps!
  const qSim = simulateFlipkartAxisQuarterlyRewards([
    { statementQuarter: 'Q1', flipkartInr: 20000, cleartripInr: 90000, myntraInr: 30000, preferredInr: 5000, otherEligibleInr: 10000 },
    { statementQuarter: 'Q1', flipkartInr: 70000, cleartripInr: 10000, myntraInr: 30000 },
    { statementQuarter: 'Q2', flipkartInr: 20000, cleartripInr: 20000, myntraInr: 20000 },
  ])
  assert.equal(qSim.cycles[0].flipkartEarnedInr, 1000)
  assert.equal(qSim.cycles[0].cleartripEarnedInr, 4000)
  assert.equal(qSim.cycles[0].myntraEarnedInr, 2250)
  assert.equal(qSim.cycles[0].preferredEarnedInr, 200)
  assert.equal(qSim.cycles[0].otherEarnedInr, 100)

  // Q1 Cycle 2: Flipkart hits remaining ₹3,000 room (1k+3k=4k), Cleartrip gets 0, Myntra hits remaining ₹1,750 room (2250+1750=4k)
  assert.equal(qSim.cycles[1].flipkartEarnedInr, 3000)
  assert.equal(qSim.cycles[1].cleartripEarnedInr, 0)
  assert.equal(qSim.cycles[1].myntraEarnedInr, 1750)

  // Q2 Cycle 3: statement quarter reset restores full ₹4,000 headroom per merchant
  assert.equal(qSim.cycles[2].flipkartEarnedInr, 1000)
  assert.equal(qSim.cycles[2].cleartripEarnedInr, 1000)
  assert.equal(qSim.cycles[2].myntraEarnedInr, 1500)

  // Exact ₹3,50,000 boundary is withheld from automatic waiver due to official source wording conflict (> vs of)
  const exactTie = computeRealValue(flipkartAxis, {
    monthlySpend: {
      onlineShopping: 25000,
      diningGroceries: 0,
      utilitiesBills: 0,
      upiMerchants: 0,
      fuel: 0,
      travelPortal: 0,
      generalOffline: 4166.6666667, // 29166.6666667 * 12 = 350,000
      excludedSpend: 0,
    },
    annualForeignSpendInr: 0,
  })
  assert.equal(exactTie.subsequentYearFeeWaived, false)
  assert.ok(exactTie.incompleteDataWarning?.includes('₹3,50,000'))

  const strictlyAbove = computeRealValue(flipkartAxis, {
    monthlySpend: {
      onlineShopping: 30000,
      diningGroceries: 0,
      utilitiesBills: 0,
      upiMerchants: 0,
      fuel: 0,
      travelPortal: 0,
      generalOffline: 0,
      excludedSpend: 0,
    },
    annualForeignSpendInr: 0,
  })
  assert.equal(strictlyAbove.subsequentYearFeeWaived, true)

  const waiverCheck = calculateFeeWaiverProgress({
    waiverThresholdInr: 350000,
    eligibleSpendSoFarInr: 350000,
    monthsElapsed: 11,
    annualFeeWithGstInr: 590,
    strictGreaterThan: true,
    conflictNote: flipkartAxis.annualFeeWaiverConflictNote,
  })
  assert.equal(waiverCheck.waiverAchieved, false)

  // Merchant-level swipe consistency: 7.5% Myntra vs 5% Flipkart & Cleartrip
  const [myRes] = evaluateSwipeOptions({
    amountInr: 4000,
    merchantId: 'myntra',
    channel: 'direct',
    redemptionMode: 'cash',
    monthlyCapUsedPct: 0,
    selectedCards: [flipkartAxis],
  })
  assert.equal(myRes.netRewardInr, 300)
})

test('P0-3 Regression: Tata Neu Infinity UPI earns 0.5% third-party vs 1.5% Tata Neu UPI ID sharing 500-NeuCoin cap', () => {
  const tataNeu = byId('hdfc-tata-neu-infinity')
  assert.equal(getVerificationBadge(tataNeu).label, 'Terms & Page Verified')

  // Pure third-party UPI (0.5%)
  const thirdParty = simulateTataNeuUpiRewards({
    tataNeuUpiSpendInr: 0,
    thirdPartyUpiSpendInr: 20000,
  })
  assert.equal(thirdParty.totalNeuCoins, 100)
  assert.equal(thirdParty.capHit, false)

  // Pure Tata Neu UPI ID (1.5%)
  const tataDirect = simulateTataNeuUpiRewards({
    tataNeuUpiSpendInr: 20000,
    thirdPartyUpiSpendInr: 0,
  })
  assert.equal(tataDirect.totalNeuCoins, 300)
  assert.equal(tataDirect.capHit, false)

  // Mixed-channel hitting single combined 500 NeuCoins/month cap:
  // ₹30,000 Tata Neu UPI (450) + ₹20,000 third-party UPI (100) = 550 -> capped at 500
  const mixedCap = simulateTataNeuUpiRewards({
    tataNeuUpiSpendInr: 30000,
    thirdPartyUpiSpendInr: 20000,
  })
  assert.equal(mixedCap.tataNeuUpiCoinsBeforeCap, 450)
  assert.equal(mixedCap.thirdPartyUpiCoinsBeforeCap, 100)
  assert.equal(mixedCap.totalNeuCoins, 500)
  assert.equal(mixedCap.capHit, true)

  // Agreement between simulateCardRewards & What Should I Swipe? across channels + unknown disclosure
  const simUnknown = simulateCardRewards(tataNeu, {
    onlineShopping: 0,
    diningGroceries: 0,
    utilitiesBills: 0,
    upiMerchants: 20000,
    fuel: 0,
    travelPortal: 0,
    generalOffline: 0,
    excludedSpend: 0,
  })
  assert.equal(simUnknown.monthlyRewards, 100)
  assert.ok(simUnknown.assumptions.some((a) => a.includes('UPI channel') && a.includes('0.5%')))

  const [swipeTata] = evaluateSwipeOptions({
    amountInr: 10000,
    merchantId: 'upi-merchant',
    channel: 'upi',
    redemptionMode: 'cash',
    monthlyCapUsedPct: 0,
    selectedCards: [tataNeu],
    upiChannel: 'tata-neu-upi',
  })
  const [swipeGpay] = evaluateSwipeOptions({
    amountInr: 10000,
    merchantId: 'upi-merchant',
    channel: 'upi',
    redemptionMode: 'cash',
    monthlyCapUsedPct: 0,
    selectedCards: [tataNeu],
    upiChannel: 'third-party-upi',
  })
  assert.equal(swipeTata.netRewardInr, 150)
  assert.equal(swipeGpay.netRewardInr, 50)
})
