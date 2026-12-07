import type { IndianCard } from '../data/types'

export const GST_RATE = 0.18

export function roundINR(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

// ---------------------------------------------------------------------------
// 1. CASHBACK SIMULATOR (Category Spend + Monthly/Annual Caps + Exclusions)
// ---------------------------------------------------------------------------
export type TataNeuUpiChannel = 'tata-neu-upi' | 'third-party-upi' | 'unknown'

export interface MonthlyCategorySpend {
  onlineShopping: number
  diningGroceries: number
  utilitiesBills: number
  upiMerchants: number
  fuel: number
  travelPortal: number
  generalOffline: number
  excludedSpend: number // rent, wallet loads, education, govt, etc.
  upiChannel?: TataNeuUpiChannel
  tataNeuUpiSpend?: number
  thirdPartyUpiSpend?: number
  flipkartSpend?: number
  cleartripSpend?: number
  myntraSpend?: number
}

export interface TataNeuUpiInput {
  tataNeuUpiSpendInr: number
  thirdPartyUpiSpendInr: number
  excludedUpiSpendInr?: number
  priorNeuCoinsUsedThisMonth?: number
}

export interface TataNeuUpiResult {
  totalNeuCoins: number
  tataNeuUpiCoinsBeforeCap: number
  thirdPartyUpiCoinsBeforeCap: number
  capHit: boolean
  remainingCapNeuCoins: number
  assumptions: string[]
}

export const TATA_NEU_UPI_MONTHLY_CAP = 500

export function simulateTataNeuUpiRewards(input: TataNeuUpiInput): TataNeuUpiResult {
  const tataSpend = Math.max(0, input.tataNeuUpiSpendInr)
  const thirdPartySpend = Math.max(0, input.thirdPartyUpiSpendInr)
  const priorUsed = Math.max(0, input.priorNeuCoinsUsedThisMonth ?? 0)
  const remainingCap = Math.max(0, TATA_NEU_UPI_MONTHLY_CAP - priorUsed)

  const tataNeuUpiCoinsBeforeCap = roundINR(tataSpend * 0.015)
  const thirdPartyUpiCoinsBeforeCap = roundINR(thirdPartySpend * 0.005)
  const uncappedTotal = tataNeuUpiCoinsBeforeCap + thirdPartyUpiCoinsBeforeCap
  const totalNeuCoins = roundINR(Math.min(uncappedTotal, remainingCap))
  const capHit = uncappedTotal > remainingCap

  const assumptions = [
    'Effective 1 Aug 2024: eligible UPI spends earn 0.5% via third-party UPI IDs and 1.5% (0.5% + 1%) via Tata Neu UPI ID under one shared 500 NeuCoins/calendar month cap.',
    'Excluded UPI spends (fuel, rent, wallet loads, gift cards, govt, 3rd-party education apps, MCC-5816 skill gaming) earn 0 NeuCoins.',
  ]

  return {
    totalNeuCoins,
    tataNeuUpiCoinsBeforeCap,
    thirdPartyUpiCoinsBeforeCap,
    capHit,
    remainingCapNeuCoins: roundINR(Math.max(0, remainingCap - totalNeuCoins)),
    assumptions,
  }
}

export interface FlipkartAxisCycleInput {
  statementQuarter: string
  flipkartInr?: number
  cleartripInr?: number
  myntraInr?: number
  preferredInr?: number
  otherEligibleInr?: number
  excludedInr?: number
  belowMinTxnInr?: number
}

export interface FlipkartAxisCycleResult {
  statementQuarter: string
  flipkartEarnedInr: number
  cleartripEarnedInr: number
  myntraEarnedInr: number
  preferredEarnedInr: number
  otherEarnedInr: number
  totalCycleCashbackInr: number
  capNotes: string[]
}

export interface FlipkartAxisSimulationResult {
  cycles: FlipkartAxisCycleResult[]
  totalCashbackInr: number
  capNotes: string[]
}

export const FLIPKART_AXIS_QUARTERLY_MERCHANT_CAP = 4000

export function simulateFlipkartAxisQuarterlyRewards(
  cycles: readonly FlipkartAxisCycleInput[],
): FlipkartAxisSimulationResult {
  const quarterUsed = new Map<string, { flipkart: number; cleartrip: number; myntra: number }>()
  const cycleResults: FlipkartAxisCycleResult[] = []
  const capNotesSet = new Set<string>()
  let totalCashbackInr = 0

  for (const cycle of cycles) {
    const qKey = cycle.statementQuarter
    if (!quarterUsed.has(qKey)) {
      quarterUsed.set(qKey, { flipkart: 0, cleartrip: 0, myntra: 0 })
    }
    const used = quarterUsed.get(qKey)!

    const rawFk = Math.max(0, cycle.flipkartInr ?? 0) * 0.05
    const fkRoom = Math.max(0, FLIPKART_AXIS_QUARTERLY_MERCHANT_CAP - used.flipkart)
    const flipkartEarnedInr = roundINR(Math.min(rawFk, fkRoom))
    used.flipkart = roundINR(used.flipkart + flipkartEarnedInr)
    if (rawFk > fkRoom) {
      capNotesSet.add(`Flipkart 5% cashback hit its independent ₹4,000 cap in statement quarter ${qKey}.`)
    }

    const rawCt = Math.max(0, cycle.cleartripInr ?? 0) * 0.05
    const ctRoom = Math.max(0, FLIPKART_AXIS_QUARTERLY_MERCHANT_CAP - used.cleartrip)
    const cleartripEarnedInr = roundINR(Math.min(rawCt, ctRoom))
    used.cleartrip = roundINR(used.cleartrip + cleartripEarnedInr)
    if (rawCt > ctRoom) {
      capNotesSet.add(`Cleartrip 5% cashback hit its independent ₹4,000 cap in statement quarter ${qKey}.`)
    }

    const rawMy = Math.max(0, cycle.myntraInr ?? 0) * 0.075
    const myRoom = Math.max(0, FLIPKART_AXIS_QUARTERLY_MERCHANT_CAP - used.myntra)
    const myntraEarnedInr = roundINR(Math.min(rawMy, myRoom))
    used.myntra = roundINR(used.myntra + myntraEarnedInr)
    if (rawMy > myRoom) {
      capNotesSet.add(`Myntra 7.5% cashback hit its independent ₹4,000 cap in statement quarter ${qKey}.`)
    }

    const preferredEarnedInr = roundINR(Math.max(0, cycle.preferredInr ?? 0) * 0.04)
    const otherEarnedInr = roundINR(Math.max(0, cycle.otherEligibleInr ?? 0) * 0.01)
    const totalCycleCashbackInr = roundINR(
      flipkartEarnedInr + cleartripEarnedInr + myntraEarnedInr + preferredEarnedInr + otherEarnedInr,
    )
    totalCashbackInr = roundINR(totalCashbackInr + totalCycleCashbackInr)

    cycleResults.push({
      statementQuarter: qKey,
      flipkartEarnedInr,
      cleartripEarnedInr,
      myntraEarnedInr,
      preferredEarnedInr,
      otherEarnedInr,
      totalCycleCashbackInr,
      capNotes: Array.from(capNotesSet),
    })
  }

  return {
    cycles: cycleResults,
    totalCashbackInr,
    capNotes: Array.from(capNotesSet),
  }
}

export interface CashbackSimulationResult {
  cardId: string
  cardName: string
  monthlyRewards: number
  annualRewards: number
  effectiveYieldPct: number
  capAppliedNotes: string[]
  excludedAmount: number
  assumptions: string[]
}

export function simulateCardRewards(
  card: IndianCard,
  monthlySpend: MonthlyCategorySpend,
  pointValueInrOverride?: number | null,
): CashbackSimulationResult {
  const s = {
    onlineShopping: Math.max(0, monthlySpend.onlineShopping),
    diningGroceries: Math.max(0, monthlySpend.diningGroceries),
    utilitiesBills: Math.max(0, monthlySpend.utilitiesBills),
    upiMerchants: Math.max(0, monthlySpend.upiMerchants),
    fuel: Math.max(0, monthlySpend.fuel),
    travelPortal: Math.max(0, monthlySpend.travelPortal),
    generalOffline: Math.max(0, monthlySpend.generalOffline),
    excludedSpend: Math.max(0, monthlySpend.excludedSpend),
  }
  const totalMonthly =
    s.onlineShopping +
    s.diningGroceries +
    s.utilitiesBills +
    s.upiMerchants +
    s.fuel +
    s.travelPortal +
    s.generalOffline +
    s.excludedSpend

  const notes: string[] = []
  const assumptions: string[] = [
    'Excluded categories (rent, wallet loads, tax, EMI) earn ₹0.',
  ]
  let monthly = 0

  switch (card.id) {
    case 'hdfc-millennia': {
      // 5% on partner online (assume 70% of online + 50% dining/delivery qualifies as 10-partner spend), capped 1000/mo; 1% rest capped 1000/mo
      const partnerEligible = s.onlineShopping * 0.7 + s.diningGroceries * 0.5
      const nonPartnerOnline = s.onlineShopping * 0.3 + s.diningGroceries * 0.5 + s.travelPortal + s.generalOffline
      const partnerReward = Math.min(partnerEligible * 0.05, 1000)
      const baseReward = Math.min(nonPartnerOnline * 0.01, 1000)
      if (partnerEligible * 0.05 > 1000) notes.push('5% partner CashPoints capped at ₹1,000/month.')
      if (nonPartnerOnline * 0.01 > 1000) notes.push('1% base CashPoints capped at ₹1,000/month.')
      assumptions.push('Assumes 70% of online & 50% of dining spend is at Millennia 5% partner merchants (1 CashPoint = ₹1).')
      monthly = partnerReward + baseReward
      break
    }
    case 'hdfc-swiggy': {
      const swiggy = Math.min(s.diningGroceries * 0.6 * 0.1, 1500)
      const online5 = Math.min(s.onlineShopping * 0.05, 1500)
      const other1 = Math.min((s.diningGroceries * 0.4 + s.travelPortal + s.generalOffline) * 0.01, 500)
      if (s.diningGroceries * 0.6 * 0.1 > 1500) notes.push('10% Swiggy cashback capped at ₹1,500/cycle.')
      if (s.onlineShopping * 0.05 > 1500) notes.push('5% online MCC cashback capped at ₹1,500/cycle.')
      assumptions.push('Assumes 60% of dining/groceries goes through Swiggy/Instamart and online spend matches eligible 5% MCCs.')
      monthly = swiggy + online5 + other1
      break
    }
    case 'hdfc-tata-neu-infinity': {
      const tataPart = (s.onlineShopping * 0.3 + s.travelPortal * 0.3) * 0.05
      const hasExplicitUpiSplit =
        monthlySpend.tataNeuUpiSpend !== undefined || monthlySpend.thirdPartyUpiSpend !== undefined
      const tataUpiSpend = hasExplicitUpiSplit
        ? Math.max(0, monthlySpend.tataNeuUpiSpend ?? 0)
        : monthlySpend.upiChannel === 'tata-neu-upi'
          ? s.upiMerchants
          : 0
      const thirdPartyUpiSpend = hasExplicitUpiSplit
        ? Math.max(0, monthlySpend.thirdPartyUpiSpend ?? 0)
        : monthlySpend.upiChannel === 'tata-neu-upi'
          ? 0
          : s.upiMerchants

      const upiRes = simulateTataNeuUpiRewards({
        tataNeuUpiSpendInr: tataUpiSpend,
        thirdPartyUpiSpendInr: thirdPartyUpiSpend,
      })
      const upiPart = upiRes.totalNeuCoins
      const nonUpiGrocery = Math.min(s.diningGroceries * 0.015, 2000)
      const nonUpiUtilities = Math.min(s.utilitiesBills * 0.015, 2000)
      const nonUpiOther = (s.onlineShopping * 0.7 + s.travelPortal * 0.7 + s.generalOffline) * 0.015
      if (upiRes.capHit) {
        notes.push('All UPI NeuCoins (0.5% third-party + 1.5% Tata Neu UPI) share one 500 NeuCoins/calendar month cap.')
      }
      if (s.diningGroceries * 0.015 > 2000) notes.push('Non-UPI grocery NeuCoins capped at 2,000/month.')
      if (s.utilitiesBills * 0.015 > 2000) notes.push('Non-UPI utility NeuCoins capped at 2,000/month.')
      if (!hasExplicitUpiSplit && (!monthlySpend.upiChannel || monthlySpend.upiChannel === 'unknown') && s.upiMerchants > 0) {
        assumptions.push('UPI channel (Tata Neu UPI ID 1.5% vs third-party UPI ID 0.5%) was not specified; modeled conservative 0.5% base UPI rate under the shared 500 NeuCoins/calendar month cap.')
      } else {
        assumptions.push(...upiRes.assumptions)
      }
      assumptions.push('Assumes 1 NeuCoin = ₹1 inside Tata Neu and 30% of online/travel is on non-UPI partner Tata brands.')
      monthly = tataPart + upiPart + nonUpiGrocery + nonUpiUtilities + nonUpiOther
      break
    }
    case 'hdfc-regalia-gold': {
      const ptVal = pointValueInrOverride ?? 0.5
      const eligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      const pts = Math.floor(eligible / 150) * 4 + Math.floor((s.onlineShopping * 0.25) / 150) * 16
      assumptions.push(`Uses ₹${ptVal.toFixed(2)}/point SmartBuy travel value (cash credit is ₹0.20/pt); assumes 25% online is 5X partners.`)
      monthly = pts * ptVal
      break
    }
    case 'hdfc-infinia-metal': {
      const ptVal = pointValueInrOverride ?? 1.0
      const baseEligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      const basePts = Math.floor(baseEligible / 150) * 5
      const smartBuyBonus = Math.min(Math.floor(s.travelPortal / 150) * 20, 15000)
      if (Math.floor(s.travelPortal / 150) * 20 >= 15000) notes.push('SmartBuy bonus capped at 15,000 points/month.')
      assumptions.push(`Uses ₹${ptVal.toFixed(2)}/point SmartBuy flight/airline value; assumes travel portal spend earns 5X bonus.`)
      monthly = (basePts + smartBuyBonus) * ptVal
      break
    }
    case 'sbi-cashback': {
      const onlineEligible = s.onlineShopping + s.diningGroceries * 0.5 + s.travelPortal
      const offlineEligible = s.diningGroceries * 0.5 + s.generalOffline
      const onlineCb = Math.min(onlineEligible * 0.05, 2000)
      const offlineCb = Math.min(offlineEligible * 0.01, 2000)
      if (onlineEligible * 0.05 > 2000) notes.push('5% online cashback capped at ₹2,000/cycle (effective Apr 1, 2026).')
      if (offlineEligible * 0.01 > 2000) notes.push('1% offline cashback capped at ₹2,000/cycle.')
      assumptions.push('Utilities, fuel, rent, insurance, education, jewellery & railways earn ₹0.')
      monthly = onlineCb + offlineCb
      break
    }
    case 'sbi-simplyclick': {
      const ptVal = pointValueInrOverride ?? 0.25
      const partnerPts = Math.floor((s.onlineShopping * 0.4) / 100) * 10
      const otherOnlinePts = Math.min(Math.floor((s.onlineShopping * 0.6 + s.travelPortal) / 100) * 5, 10000)
      const offlinePts = Math.floor((s.diningGroceries + s.generalOffline) / 100) * 1
      if (Math.floor((s.onlineShopping * 0.6 + s.travelPortal) / 100) * 5 > 10000) {
        notes.push('5X online bonus capped at 10,000 points/month.')
      }
      monthly = (partnerPts + otherOnlinePts + offlinePts) * ptVal
      assumptions.push(`Values 1 SBI Reward Point at ₹${ptVal.toFixed(2)} (excludes ₹99+GST per-redemption fee).`)
      break
    }
    case 'sbi-simplysave-rupay': {
      const ptVal = pointValueInrOverride ?? 0.25
      const accelPts = Math.floor(s.diningGroceries / 150) * 10
      const basePts = Math.floor((s.onlineShopping + s.upiMerchants + s.generalOffline + s.travelPortal) / 150) * 1
      monthly = (accelPts + basePts) * ptVal
      assumptions.push(`Values 1 SBI RP at ₹${ptVal.toFixed(2)}; UPI general P2M earns 1 RP per ₹150.`)
      break
    }
    case 'sbi-bpcl-octane': {
      const ptVal = pointValueInrOverride ?? 0.25
      const fuelPts = Math.min(Math.floor(s.fuel / 100) * 25, 2500)
      const diningPts = Math.min(Math.floor(s.diningGroceries / 100) * 10, 7500)
      const basePts = Math.floor((s.onlineShopping + s.upiMerchants + s.generalOffline) / 100)
      if (Math.floor(s.fuel / 100) * 25 > 2500) notes.push('25X BPCL fuel points capped at 2,500 RPs/cycle (₹10,000 fuel).')
      monthly = (fuelPts + diningPts + basePts) * ptVal
      assumptions.push('Assumes fuel spend is at BPCL stations (excluding 1% surcharge waiver shown in fuel calculator).')
      break
    }
    case 'icici-amazon-pay': {
      const amazon = s.onlineShopping * 0.6 * 0.05
      const billPart = s.utilitiesBills * 0.02
      const rest = (s.onlineShopping * 0.4 + s.diningGroceries + s.travelPortal + s.generalOffline) * 0.01
      assumptions.push('Assumes Prime membership (5% on 60% of online spend at Amazon.in, 2% via Amazon Pay bill pay, 1% domestic base; off-Amazon utilities, education & international txns earn 0% w.e.f. 11 Oct 2025).')
      monthly = amazon + billPart + rest
      break
    }
    case 'icici-coral-rupay': {
      const ptVal = pointValueInrOverride ?? 0.25
      const retailPts = Math.floor((s.onlineShopping + s.diningGroceries + s.upiMerchants + s.generalOffline) / 100) * 2
      const utilPts = Math.floor(s.utilitiesBills / 100) * 1
      monthly = (retailPts + utilPts) * ptVal
      assumptions.push(`Values 1 ICICI RP at ₹${ptVal.toFixed(2)}.`)
      break
    }
    case 'icici-sapphiro': {
      const ptVal = pointValueInrOverride ?? 0.25
      const domPts = Math.floor((s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline) / 100) * 2
      monthly = domPts * ptVal
      assumptions.push(`Values 1 ICICI RP at ₹${ptVal.toFixed(2)} (domestic base rate).`)
      break
    }
    case 'axis-ace': {
      const utilAndFood = Math.min(s.utilitiesBills * 0.05 + s.diningGroceries * 0.5 * 0.04, 500)
      if (s.utilitiesBills * 0.05 + s.diningGroceries * 0.5 * 0.04 > 500) {
        notes.push('5% GPay utility + 4% Swiggy/Zomato/Ola capped at ₹500/month combined.')
      }
      const rest = (s.onlineShopping + s.diningGroceries * 0.5 + s.travelPortal + s.generalOffline) * 0.015
      monthly = utilAndFood + rest
      assumptions.push('Assumes utilities are paid via Google Pay Android; 1.5% uncapped on remaining eligible spend.')
      break
    }
    case 'axis-flipkart': {
      const hasMerchantSplit =
        monthlySpend.flipkartSpend !== undefined ||
        monthlySpend.myntraSpend !== undefined ||
        monthlySpend.cleartripSpend !== undefined
      const fkSpend = hasMerchantSplit ? Math.max(0, monthlySpend.flipkartSpend ?? 0) : s.onlineShopping * 0.5
      const mySpend = hasMerchantSplit ? Math.max(0, monthlySpend.myntraSpend ?? 0) : s.onlineShopping * 0.2
      const ctSpend = hasMerchantSplit ? Math.max(0, monthlySpend.cleartripSpend ?? 0) : s.travelPortal * 0.4
      const otherOnline = hasMerchantSplit
        ? Math.max(0, s.onlineShopping - fkSpend - mySpend)
        : s.onlineShopping * 0.3
      const otherTravel = hasMerchantSplit
        ? Math.max(0, s.travelPortal - ctSpend)
        : s.travelPortal * 0.6
      const prefSpend = s.diningGroceries * 0.5
      const baseSpend = otherOnline + s.diningGroceries * 0.5 + otherTravel + s.generalOffline

      const qSim = simulateFlipkartAxisQuarterlyRewards([
        { statementQuarter: 'Q1', flipkartInr: fkSpend, myntraInr: mySpend, cleartripInr: ctSpend, preferredInr: prefSpend, otherEligibleInr: baseSpend },
        { statementQuarter: 'Q1', flipkartInr: fkSpend, myntraInr: mySpend, cleartripInr: ctSpend, preferredInr: prefSpend, otherEligibleInr: baseSpend },
        { statementQuarter: 'Q1', flipkartInr: fkSpend, myntraInr: mySpend, cleartripInr: ctSpend, preferredInr: prefSpend, otherEligibleInr: baseSpend },
      ])
      notes.push(...qSim.capNotes)
      assumptions.push(
        hasMerchantSplit
          ? 'Applies independent ₹4,000/statement-quarter caps separately to Myntra (7.5%), Flipkart (5%), and Cleartrip (5%); transactions < ₹100 earn ₹0.'
          : 'Assumes 50% of online spend is on Flipkart (5%), 20% on Myntra (7.5%), 40% of travel on Cleartrip (5%), and 50% of dining on Swiggy Food Delivery (4%), enforcing each ₹4,000/statement-quarter cap independently without monthly proration.',
      )
      monthly = qSim.totalCashbackInr / 3
      break
    }
    case 'axis-atlas': {
      const mileVal = pointValueInrOverride ?? 2.0
      const travelSpend = Math.min(s.travelPortal, 200000)
      const travelMiles = Math.floor(travelSpend / 100) * 5
      const baseMiles = Math.floor((s.onlineShopping + s.diningGroceries + s.generalOffline + Math.max(0, s.travelPortal - 200000)) / 100) * 2
      if (s.travelPortal > 200000) notes.push('5 EDGE Miles/₹100 travel tier capped at ₹2,00,000 spend/month.')
      monthly = (travelMiles + baseMiles) * mileVal
      assumptions.push(`Values 1 EDGE Mile at ₹${mileVal.toFixed(2)} (1:2 transfer to airline/hotel partners at ₹1/partner point).`)
      break
    }
    case 'idfc-first-millennia':
    case 'idfc-first-wealth': {
      const ptVal = pointValueInrOverride ?? 0.25
      const slab = card.id === 'idfc-first-wealth' ? 125 : 150
      const basePool = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      const upTo20k = Math.min(basePool, 20000)
      const above20k = Math.max(0, basePool - 20000)
      const onlineShare = basePool > 0 ? s.onlineShopping / basePool : 0.5
      const pts =
        Math.floor((upTo20k * onlineShare) / slab) * 6 +
        Math.floor((upTo20k * (1 - onlineShare)) / slab) * 3 +
        Math.floor(above20k / slab) * 10
      monthly = pts * ptVal
      assumptions.push(`Uses ₹${ptVal.toFixed(2)}/RP; 10X applies only to incremental monthly spend above ₹20,000.`)
      break
    }
    case 'idfc-first-wow': {
      const ptVal = pointValueInrOverride ?? 0.25
      const eligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      monthly = Math.floor(eligible / 150) * 4 * ptVal
      assumptions.push(`4X non-expiring points per ₹150 valued at ₹${ptVal.toFixed(2)}/pt.`)
      break
    }
    case 'federal-scapia': {
      const coinVal = pointValueInrOverride ?? 0.2
      const travelCoins = Math.floor(s.travelPortal * 0.2)
      const retailCoins = Math.floor((s.onlineShopping + s.diningGroceries + s.generalOffline) * 0.1)
      monthly = (travelCoins + retailCoins) * coinVal
      assumptions.push('Scapia Coins valued at ₹0.20/coin (5 Coins = ₹1 on Scapia app). 0% forex spends earn 0 coins.')
      break
    }
    case 'au-ixigo': {
      const ptVal = pointValueInrOverride ?? 0.25
      const onlinePts = Math.floor((s.onlineShopping + s.travelPortal) / 200) * 10
      const offlinePts = Math.floor((s.diningGroceries + s.generalOffline) / 200) * 5
      monthly = (onlinePts + offlinePts) * ptVal
      assumptions.push(`AU Reward Points valued at ₹${ptVal.toFixed(2)}/RP on ixigo portal.`)
      break
    }
    case 'yes-klick-rupay': {
      const cap = 1500
      const upiReward = Math.min(s.upiMerchants * 0.015, cap)
      const base = (s.onlineShopping + s.diningGroceries + s.generalOffline) * 0.005
      if (s.upiMerchants * 0.015 > cap) notes.push('Base LTF Kiwi UPI cashback capped around ₹1,500/month.')
      monthly = upiReward + base
      assumptions.push('Assumes base LTF Kiwi Scan & Pay (1.5% on eligible UPI P2M via Kiwi app).')
      break
    }
    case 'hsbc-live-plus': {
      const accel = Math.min(s.diningGroceries * 0.1, 1200)
      if (s.diningGroceries * 0.1 > 1200) notes.push('10% dining/grocery cashback capped at ₹1,200/month.')
      const base = (s.onlineShopping + s.travelPortal + s.generalOffline) * 0.015
      monthly = accel + base
      assumptions.push('10% applies to both online & offline dining, food delivery, and grocery MCCs.')
      break
    }
    case 'amex-mrcc': {
      const ptVal = pointValueInrOverride ?? 0.45
      const eligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      const basePts = Math.floor(eligible / 50)
      const milestone1 = eligible >= 6000 ? 1000 : 0
      const milestone2 = eligible >= 20000 ? 1000 : 0
      if (eligible < 20000) notes.push('Spend ₹20,000/month (incl. 4×₹1,500 txns) to unlock full 2,000 monthly bonus MR points.')
      monthly = (basePts + milestone1 + milestone2) * ptVal
      assumptions.push(`Values 1 MR point at ₹${ptVal.toFixed(2)} (18K/24K Gold Collection).`)
      break
    }
    case 'amex-smartearn': {
      const ptVal = pointValueInrOverride ?? 0.25
      const tier10x = Math.min(Math.floor((s.onlineShopping * 0.3) / 50) * 10, 500)
      const tier5x = Math.min(Math.floor((s.onlineShopping * 0.4 + s.diningGroceries * 0.3) / 50) * 5, 250)
      const base = Math.floor((s.onlineShopping * 0.3 + s.diningGroceries * 0.7 + s.generalOffline) / 50)
      monthly = (tier10x + tier5x + base) * ptVal
      assumptions.push(`Values 1 MR point at ₹${ptVal.toFixed(2)} with 500 MR/mo (10X) and 250 MR/mo (5X) caps.`)
      break
    }
    case 'amex-platinum-travel': {
      const ptVal = pointValueInrOverride ?? 0.5
      const eligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      const annualEligible = eligible * 12
      const baseAnnualPts = Math.floor(annualEligible / 50)
      const milestonePts = (annualEligible >= 190000 ? 15000 : 0) + (annualEligible >= 400000 ? 25000 : 0)
      const tajVoucher = annualEligible >= 400000 ? 10000 : 0
      const annualTotal = (baseAnnualPts + milestonePts) * ptVal + tajVoucher
      if (annualEligible > 400000) notes.push('Milestone bonuses cap out at ₹4,00,000 annual spend.')
      monthly = annualTotal / 12
      assumptions.push(`Includes ₹10,000 Taj Stay voucher at ₹4L annual spend and ₹${ptVal.toFixed(2)}/MR point.`)
      break
    }
    case 'amex-gold-charge': {
      const ptVal = pointValueInrOverride ?? 0.45
      const eligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      const basePts = Math.floor(eligible / 50)
      const milestone = eligible >= 6000 ? 1000 : 0
      monthly = (basePts + milestone) * ptVal
      assumptions.push(`Assumes 6 × ₹1,000 monthly transactions for 1,000 bonus MR/mo at ₹${ptVal.toFixed(2)}/pt.`)
      break
    }
    case 'rbl-world-safari': {
      const ptVal = pointValueInrOverride ?? 0.25
      const pts = Math.floor(s.travelPortal / 100) * 5 + Math.floor((s.onlineShopping + s.diningGroceries + s.generalOffline) / 100) * 2
      monthly = pts * ptVal
      assumptions.push('International 0% forex spends earn 0 points.')
      break
    }
    case 'indusind-legend': {
      const ptVal = pointValueInrOverride ?? 0.75
      const eligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      // Assume ~30% weekend spend
      const pts = Math.floor((eligible * 0.3) / 100) * 2 + Math.floor((eligible * 0.7) / 100) * 1
      monthly = pts * ptVal
      assumptions.push(`Assumes 30% weekend spend (2X) and ₹${ptVal.toFixed(2)}/RP.`)
      break
    }
    case 'kotak-811-dream-different-credit': {
      const ptVal = pointValueInrOverride ?? 0.25
      const pts = Math.floor((s.onlineShopping + s.travelPortal) / 100) * 2 + Math.floor((s.diningGroceries + s.generalOffline + s.upiMerchants) / 100)
      monthly = pts * ptVal
      break
    }
    case 'sc-smart': {
      const online = Math.min((s.onlineShopping + s.travelPortal) * 0.02, 1000)
      const offline = Math.min((s.diningGroceries + s.generalOffline) * 0.01, 500)
      if ((s.onlineShopping + s.travelPortal) * 0.02 > 1000) notes.push('2% online cashback capped at ₹1,000/month.')
      if ((s.diningGroceries + s.generalOffline) * 0.01 > 500) notes.push('1% offline cashback capped at ₹500/month.')
      monthly = online + offline
      break
    }
    case 'hdfc-millennia-debit': {
      const online = s.onlineShopping * 0.025
      const offline = (s.diningGroceries + s.generalOffline) * 0.01
      monthly = Math.min(online + offline, 400)
      if (online + offline > 400) notes.push('Millennia Debit cashback capped at ₹400/month.')
      break
    }
    case 'sbi-global-debit': {
      const eligible = s.onlineShopping + s.diningGroceries + s.generalOffline
      monthly = Math.floor(eligible / 200) * 2 * 0.25
      break
    }
    case 'hdfc-bizfirst': {
      const utilityCb = Math.min(s.utilitiesBills * 0.02, 500)
      const baseCb = Math.min((s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline + s.upiMerchants) * 0.01, 500)
      if (s.utilitiesBills * 0.02 > 500) notes.push('2% BizFirst utility cashback capped at ₹500/cycle.')
      monthly = utilityCb + baseCb
      assumptions.push('Excludes EMI-only 3% promo bucket; models 2% utility/SmartPay and 1% general + UPI business spend.')
      break
    }
    case 'hdfc-bizpower': {
      const ptVal = pointValueInrOverride ?? 0.5
      const baseEligible = s.onlineShopping + s.diningGroceries + s.generalOffline
      const basePts = Math.floor(baseEligible / 200) * 5
      const qualifies5x = baseEligible >= 15000
      const accelSpend = qualifies5x ? s.utilitiesBills + s.travelPortal : 0
      const accelPts = Math.min(Math.floor(accelSpend / 200) * 25, 7500)
      if (qualifies5x && Math.floor(accelSpend / 200) * 25 > 7500) {
        notes.push('5X BizPower accelerated bonus capped at 7,500 points/cycle.')
      }
      if (!qualifies5x && s.utilitiesBills + s.travelPortal > 0) {
        notes.push('Requires minimum non-tax qualifying retail spend (~₹15,000+/cycle) to unlock 5X business bonus.')
      }
      monthly = (basePts + accelPts) * ptVal
      assumptions.push(`Values 1 Business RP at ₹${ptVal.toFixed(2)} via SmartBuy BizDeals (cash redemption is lower).`)
      break
    }
    default: {
      const rate = (card.baseRewardRatePct ?? 0) / 100
      const eligible = s.onlineShopping + s.diningGroceries + s.travelPortal + s.generalOffline
      monthly = eligible * rate
      break
    }
  }

  const monthlyRounded = roundINR(monthly)
  const annualRounded = roundINR(monthlyRounded * 12)
  const yieldPct = totalMonthly > 0 ? roundINR((monthlyRounded / totalMonthly) * 100) : 0

  return {
    cardId: card.id,
    cardName: card.name,
    monthlyRewards: monthlyRounded,
    annualRewards: annualRounded,
    effectiveYieldPct: yieldPct,
    capAppliedNotes: notes,
    excludedAmount: s.excludedSpend,
    assumptions,
  }
}

// ---------------------------------------------------------------------------
// 2. ANNUAL NET CARD VALUE (Rewards + Perks - Fee w/ GST - Forex w/ GST - Redemption)
// ---------------------------------------------------------------------------
export interface AnnualNetValueInput {
  annualRewardsInr: number
  annualFeeInr: number
  gstApplicable: boolean
  feeWaived: boolean
  annualForeignSpendInr: number
  foreignMarkupPct: number
  redemptionFeeInr: number
  personalPerkValueInr: number
}

export interface AnnualNetValueResult {
  effectiveAnnualFeeWithGst: number
  forexCostWithGst: number
  redemptionCostWithGst: number
  grossBenefit: number
  netAnnualValue: number
  spendPlus20NetValue: number
  spendMinus20NetValue: number
}

export function calculateAnnualNetValue(input: AnnualNetValueInput): AnnualNetValueResult {
  const gstMultiplier = input.gstApplicable ? 1 + GST_RATE : 1
  const effectiveAnnualFeeWithGst = input.feeWaived ? 0 : roundINR(Math.max(0, input.annualFeeInr) * gstMultiplier)
  const forexBase = Math.max(0, input.annualForeignSpendInr) * (Math.max(0, input.foreignMarkupPct) / 100)
  const forexCostWithGst = roundINR(forexBase * (1 + GST_RATE))
  const redemptionCostWithGst = roundINR(Math.max(0, input.redemptionFeeInr) * (1 + GST_RATE))
  const grossBenefit = roundINR(Math.max(0, input.annualRewardsInr) + Math.max(0, input.personalPerkValueInr))
  const netAnnualValue = roundINR(grossBenefit - effectiveAnnualFeeWithGst - forexCostWithGst - redemptionCostWithGst)

  const rewardsPlus20 = Math.max(0, input.annualRewardsInr) * 1.2
  const rewardsMinus20 = Math.max(0, input.annualRewardsInr) * 0.8
  return {
    effectiveAnnualFeeWithGst,
    forexCostWithGst,
    redemptionCostWithGst,
    grossBenefit,
    netAnnualValue,
    spendPlus20NetValue: roundINR(rewardsPlus20 + Math.max(0, input.personalPerkValueInr) - effectiveAnnualFeeWithGst - forexCostWithGst - redemptionCostWithGst),
    spendMinus20NetValue: roundINR(rewardsMinus20 + Math.max(0, input.personalPerkValueInr) - effectiveAnnualFeeWithGst - forexCostWithGst - redemptionCostWithGst),
  }
}

// ---------------------------------------------------------------------------
// 3. FEE WAIVER TRACKER
// ---------------------------------------------------------------------------
export interface FeeWaiverInput {
  waiverThresholdInr: number
  eligibleSpendSoFarInr: number
  monthsElapsed: number
  annualFeeWithGstInr: number
  strictGreaterThan?: boolean
  conflictNote?: string
}

export interface FeeWaiverResult {
  remainingSpendInr: number
  progressPct: number
  monthsRemaining: number
  requiredMonthlyPaceInr: number
  waiverAchieved: boolean
  advisoryNote: string
}

export function calculateFeeWaiverProgress(input: FeeWaiverInput): FeeWaiverResult {
  const threshold = Math.max(0, input.waiverThresholdInr)
  const spent = Math.max(0, input.eligibleSpendSoFarInr)
  const monthsElapsed = Math.min(12, Math.max(0, input.monthsElapsed))
  const monthsRemaining = Math.max(1, 12 - monthsElapsed)
  const rawRemaining = Math.max(0, threshold - spent)
  const exactTieWithheld = Boolean(input.strictGreaterThan && threshold > 0 && spent === threshold)
  const remainingSpendInr = exactTieWithheld ? 1 : roundINR(rawRemaining)
  const progressPct = threshold > 0 ? Math.min(100, roundINR((spent / threshold) * 100)) : 100
  const waiverAchieved = input.strictGreaterThan && threshold > 0 ? spent > threshold : rawRemaining === 0
  const requiredMonthlyPaceInr = waiverAchieved ? 0 : roundINR(remainingSpendInr / monthsRemaining)

  const advisoryNote = exactTieWithheld
    ? input.conflictNote ??
      'Official sources conflict on whether spending exactly the threshold qualifies (product page requires spending strictly greater than threshold); withheld from automatic waiver.'
    : waiverAchieved
      ? 'Eligible spend already meets the waiver threshold.'
      : `Spending ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(remainingSpendInr)} unnecessarily just to save ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(input.annualFeeWithGstInr)} in annual fees reduces net savings—only route planned expenses.`

  return {
    remainingSpendInr,
    progressPct,
    monthsRemaining,
    requiredMonthlyPaceInr,
    waiverAchieved,
    advisoryNote,
  }
}

// ---------------------------------------------------------------------------
// 4. CREDIT CARD REPAYMENT CALCULATOR (With 18% GST on Interest & MAD Trap)
// ---------------------------------------------------------------------------
export interface RepaymentInput {
  outstandingBalanceInr: number
  monthlyInterestRatePct: number
  monthlyPaymentInr: number
  includeGstOnInterest?: boolean
}

export interface RepaymentMonthRow {
  month: number
  openingBalance: number
  interestAndGst: number
  principalPaid: number
  closingBalance: number
}

export interface RepaymentResult {
  viable: boolean
  warning: string | null
  monthsToPayoff: number | null
  totalInterestAndGstInr: number | null
  totalPaidInr: number | null
  firstMonthInterestPlusGst: number
  schedulePreview: RepaymentMonthRow[]
}

export function calculateCreditCardRepayment(input: RepaymentInput): RepaymentResult {
  const balance0 = Math.max(0, input.outstandingBalanceInr)
  const r = Math.max(0, input.monthlyInterestRatePct) / 100
  const pmt = Math.max(0, input.monthlyPaymentInr)
  const gstFactor = input.includeGstOnInterest === false ? 1 : 1 + GST_RATE

  if (balance0 === 0) {
    return {
      viable: true,
      warning: null,
      monthsToPayoff: 0,
      totalInterestAndGstInr: 0,
      totalPaidInr: 0,
      firstMonthInterestPlusGst: 0,
      schedulePreview: [],
    }
  }

  const firstMonthInterestPlusGst = roundINR(balance0 * r * gstFactor)
  if (pmt <= firstMonthInterestPlusGst) {
    return {
      viable: false,
      warning: `Payment of ₹${pmt.toLocaleString('en-IN')} does not exceed first-month interest + GST (₹${firstMonthInterestPlusGst.toLocaleString('en-IN')}). Balance will never decrease.`,
      monthsToPayoff: null,
      totalInterestAndGstInr: null,
      totalPaidInr: null,
      firstMonthInterestPlusGst,
      schedulePreview: [],
    }
  }

  let bal = balance0
  let months = 0
  let totalInterest = 0
  let totalPaid = 0
  const preview: RepaymentMonthRow[] = []

  while (bal > 0.01 && months < 360) {
    months++
    const interest = roundINR(bal * r * gstFactor)
    const due = roundINR(bal + interest)
    const payment = Math.min(due, pmt)
    const closing = roundINR(Math.max(0, due - payment))
    totalInterest = roundINR(totalInterest + interest)
    totalPaid = roundINR(totalPaid + payment)
    if (preview.length < 12) {
      preview.push({
        month: months,
        openingBalance: roundINR(bal),
        interestAndGst: interest,
        principalPaid: roundINR(payment - interest),
        closingBalance: closing,
      })
    }
    bal = closing
  }

  if (bal > 0.01) {
    return {
      viable: false,
      warning: 'Repayment exceeds 30 years at this monthly payment.',
      monthsToPayoff: null,
      totalInterestAndGstInr: null,
      totalPaidInr: null,
      firstMonthInterestPlusGst,
      schedulePreview: preview,
    }
  }

  return {
    viable: true,
    warning: null,
    monthsToPayoff: months,
    totalInterestAndGstInr: totalInterest,
    totalPaidInr: totalPaid,
    firstMonthInterestPlusGst,
    schedulePreview: preview,
  }
}

// ---------------------------------------------------------------------------
// 5. EMI COST CALCULATOR (Reducing Balance + Processing Fee + 18% GST)
// ---------------------------------------------------------------------------
export interface EmiInput {
  principalInr: number
  annualInterestRatePct: number
  tenureMonths: number
  processingFeeInr: number
  isNoCostEmi?: boolean
  foregoneInstantDiscountInr?: number
}

export interface EmiResult {
  monthlyEmiExclGst: number
  totalInterestInr: number
  gstOnInterestInr: number
  processingFeeWithGstInr: number
  totalOutflowInr: number
  effectiveExtraCostInr: number
  noCostNotice: string | null
}

export function calculateEmiCost(input: EmiInput): EmiResult {
  const P = Math.max(0, input.principalInr)
  const n = Math.max(1, Math.round(input.tenureMonths))
  const monthlyRate = Math.max(0, input.annualInterestRatePct) / 12 / 100
  const procWithGst = roundINR(Math.max(0, input.processingFeeInr) * (1 + GST_RATE))
  const foregone = Math.max(0, input.foregoneInstantDiscountInr ?? 0)

  let emi = 0
  if (monthlyRate === 0) {
    emi = P / n
  } else {
    const pow = Math.pow(1 + monthlyRate, n)
    emi = (P * monthlyRate * pow) / (pow - 1)
  }

  const emiRounded = roundINR(emi)
  const totalInterestInr = roundINR(Math.max(0, emi * n - P))
  const gstOnInterestInr = roundINR(totalInterestInr * GST_RATE)
  const totalOutflowInr = roundINR(P + totalInterestInr + gstOnInterestInr + procWithGst)
  const effectiveExtraCostInr = roundINR(totalInterestInr + gstOnInterestInr + procWithGst + foregone)

  const noCostNotice = input.isNoCostEmi
    ? 'Under RBI & Indian GST rules, "No-Cost EMI" only discounts the base interest upfront—you still pay 18% GST on the interest component every month, processing fee + 18% GST, and any foregone upfront instant discount.'
    : null

  return {
    monthlyEmiExclGst: emiRounded,
    totalInterestInr,
    gstOnInterestInr,
    processingFeeWithGstInr: procWithGst,
    totalOutflowInr,
    effectiveExtraCostInr,
    noCostNotice,
  }
}

// ---------------------------------------------------------------------------
// 6. FOREIGN TRANSACTION COST CALCULATOR (Issuer Markup + 18% GST vs 0% vs DCC)
// ---------------------------------------------------------------------------
export interface ForexCostInput {
  inrEquivalentSpend: number
  issuerMarkupPct: number
  dccMarkupPct?: number
}

export interface ForexCostResult {
  baseMarkupFeeInr: number
  gstOnMarkupInr: number
  totalIssuerForexCostInr: number
  effectiveMarkupWithGstPct: number
  dccCostInr: number
  savingsVsZeroForexInr: number
}

export function calculateForeignTransactionCost(input: ForexCostInput): ForexCostResult {
  const spend = Math.max(0, input.inrEquivalentSpend)
  const pct = Math.max(0, input.issuerMarkupPct)
  const dccPct = Math.max(0, input.dccMarkupPct ?? 4.5)
  const baseMarkupFeeInr = roundINR(spend * (pct / 100))
  const gstOnMarkupInr = roundINR(baseMarkupFeeInr * GST_RATE)
  const totalIssuerForexCostInr = roundINR(baseMarkupFeeInr + gstOnMarkupInr)
  const effectiveMarkupWithGstPct = roundINR(pct * (1 + GST_RATE))
  const dccCostInr = roundINR(spend * (dccPct / 100))

  return {
    baseMarkupFeeInr,
    gstOnMarkupInr,
    totalIssuerForexCostInr,
    effectiveMarkupWithGstPct,
    dccCostInr,
    savingsVsZeroForexInr: totalIssuerForexCostInr,
  }
}

// ---------------------------------------------------------------------------
// 7. REWARD POINT CONVERTER
// ---------------------------------------------------------------------------
export interface PointConversionResult {
  grossValueInr: number
  redemptionFeeWithGstInr: number
  netValueInr: number
  effectiveValuePerPointInr: number
}

export function convertRewardPoints(
  points: number,
  valuePerPointInr: number,
  redemptionFeeExclGstInr = 0,
): PointConversionResult {
  const pts = Math.max(0, points)
  const val = Math.max(0, valuePerPointInr)
  const grossValueInr = roundINR(pts * val)
  const redemptionFeeWithGstInr = roundINR(Math.max(0, redemptionFeeExclGstInr) * (1 + GST_RATE))
  const netValueInr = roundINR(Math.max(0, grossValueInr - redemptionFeeWithGstInr))
  const effectiveValuePerPointInr = pts > 0 ? Math.round((netValueInr / pts) * 1000) / 1000 : 0

  return {
    grossValueInr,
    redemptionFeeWithGstInr,
    netValueInr,
    effectiveValuePerPointInr,
  }
}

// ---------------------------------------------------------------------------
// 8. FUEL SURCHARGE SAVINGS CALCULATOR
// ---------------------------------------------------------------------------
export interface FuelSurchargeInput {
  monthlyFuelSpendInr: number
  avgTransactionInr: number
  minEligibleTxnInr: number
  maxEligibleTxnInr: number
  monthlyWaiverCapInr: number
  surchargePct?: number
}

export interface FuelSurchargeResult {
  txnEligible: boolean
  grossSurchargeInr: number
  gstOnSurchargeInr: number
  waiverCreditedInr: number
  netOutOfPocketSurchargeInr: number
  note: string
}

export function calculateFuelSurchargeSavings(input: FuelSurchargeInput): FuelSurchargeResult {
  const spend = Math.max(0, input.monthlyFuelSpendInr)
  const avg = Math.max(0, input.avgTransactionInr)
  const surchargePct = Math.max(0, input.surchargePct ?? 1.0)
  const txnEligible = avg >= input.minEligibleTxnInr && avg <= input.maxEligibleTxnInr
  const grossSurchargeInr = roundINR(spend * (surchargePct / 100))
  const gstOnSurchargeInr = roundINR(grossSurchargeInr * GST_RATE)
  const waiverCreditedInr = txnEligible ? roundINR(Math.min(grossSurchargeInr, Math.max(0, input.monthlyWaiverCapInr))) : 0
  const netOutOfPocketSurchargeInr = roundINR(grossSurchargeInr + gstOnSurchargeInr - waiverCreditedInr)

  const note = !txnEligible
    ? `Average swipe ₹${avg.toLocaleString('en-IN')} falls outside eligible window (₹${input.minEligibleTxnInr.toLocaleString('en-IN')}–₹${input.maxEligibleTxnInr.toLocaleString('en-IN')}); waiver is ₹0.`
    : '18% GST on fuel surcharge is generally NOT refunded by Indian issuers even when the 1% surcharge is waived.'

  return {
    txnEligible,
    grossSurchargeInr,
    gstOnSurchargeInr,
    waiverCreditedInr,
    netOutOfPocketSurchargeInr,
    note,
  }
}

// ---------------------------------------------------------------------------
// 9. MULTI-CARD OPTIMIZER (Distribute Spending Categories Across Selected Cards)
// ---------------------------------------------------------------------------
export interface MultiCardAllocationRow {
  categoryLabel: string
  monthlySpend: number
  bestCardId: string
  bestCardName: string
  estimatedMonthlyReward: number
}

export interface MultiCardOptimizationResult {
  allocations: MultiCardAllocationRow[]
  totalMonthlyReward: number
  totalAnnualReward: number
  totalAnnualFeesWithGst: number
  netAnnualPortfolioValue: number
  singleBestCardAnnualReward: number
  incrementalGainOverSingleBest: number
}

const zeroSpend: MonthlyCategorySpend = {
  onlineShopping: 0,
  diningGroceries: 0,
  utilitiesBills: 0,
  upiMerchants: 0,
  fuel: 0,
  travelPortal: 0,
  generalOffline: 0,
  excludedSpend: 0,
}

export function optimizeMultiCardSpend(
  selectedCards: readonly IndianCard[],
  spend: MonthlyCategorySpend,
): MultiCardOptimizationResult {
  const creditCards = selectedCards.filter((c) => c.productCategory === 'credit' || c.productCategory === 'charge')
  if (creditCards.length === 0) {
    return {
      allocations: [],
      totalMonthlyReward: 0,
      totalAnnualReward: 0,
      totalAnnualFeesWithGst: 0,
      netAnnualPortfolioValue: 0,
      singleBestCardAnnualReward: 0,
      incrementalGainOverSingleBest: 0,
    }
  }

  const categories: ReadonlyArray<{
    key: 'onlineShopping' | 'diningGroceries' | 'utilitiesBills' | 'upiMerchants' | 'fuel' | 'travelPortal' | 'generalOffline'
    label: string
  }> = [
    { key: 'onlineShopping', label: 'Online shopping' },
    { key: 'diningGroceries', label: 'Dining & groceries' },
    { key: 'utilitiesBills', label: 'Utilities & bills' },
    { key: 'upiMerchants', label: 'UPI merchants (RuPay)' },
    { key: 'fuel', label: 'Fuel' },
    { key: 'travelPortal', label: 'Flights & hotels' },
    { key: 'generalOffline', label: 'General offline retail' },
  ]

  const allocations: MultiCardAllocationRow[] = []
  let totalMonthlyReward = 0

  for (const cat of categories) {
    const amt = Math.max(0, spend[cat.key])
    if (amt === 0) continue

    let winner = creditCards[0]
    let winnerReward = -1
    for (const card of creditCards) {
      const probe: MonthlyCategorySpend = { ...zeroSpend, [cat.key]: amt }
      const sim = simulateCardRewards(card, probe)
      if (sim.monthlyRewards > winnerReward) {
        winnerReward = sim.monthlyRewards
        winner = card
      }
    }
    const rounded = roundINR(Math.max(0, winnerReward))
    totalMonthlyReward = roundINR(totalMonthlyReward + rounded)
    allocations.push({
      categoryLabel: cat.label,
      monthlySpend: amt,
      bestCardId: winner.id,
      bestCardName: winner.name,
      estimatedMonthlyReward: rounded,
    })
  }

  const totalAnnualReward = roundINR(totalMonthlyReward * 12)
  const totalAnnualFeesWithGst = roundINR(
    creditCards.reduce((sum, card) => {
      const fee = card.annualFee ?? 0
      const mult = card.gstApplicable ? 1 + GST_RATE : 1
      return sum + fee * mult
    }, 0),
  )
  const netAnnualPortfolioValue = roundINR(totalAnnualReward - totalAnnualFeesWithGst)

  const singleBestCardAnnualReward = Math.max(
    ...creditCards.map((card) => simulateCardRewards(card, spend).annualRewards),
  )

  return {
    allocations,
    totalMonthlyReward,
    totalAnnualReward,
    totalAnnualFeesWithGst,
    netAnnualPortfolioValue,
    singleBestCardAnnualReward,
    incrementalGainOverSingleBest: roundINR(totalAnnualReward - singleBestCardAnnualReward),
  }
}

export interface FeeBreakEvenResult {
  feeBeforeGst: number
  feeWithGst: number
  assumedEffectiveRatePct: number
  annualSpendToBreakEven: number | null
  monthlySpendToBreakEven: number | null
  waiverSpend: number | null
  waiverBeatsBreakEven: boolean
}

export function calculateFeeBreakEven(
  annualFee: number,
  gstApplicable: boolean,
  assumedEffectiveRatePct: number,
  waiverSpend: number | null = null,
): FeeBreakEvenResult {
  const safeFee = Math.max(0, annualFee)
  const feeWithGst = roundINR(safeFee * (gstApplicable ? 1 + GST_RATE : 1))
  const rate = Math.max(0, assumedEffectiveRatePct) / 100
  if (safeFee === 0) {
    return {
      feeBeforeGst: 0,
      feeWithGst: 0,
      assumedEffectiveRatePct,
      annualSpendToBreakEven: 0,
      monthlySpendToBreakEven: 0,
      waiverSpend,
      waiverBeatsBreakEven: false,
    }
  }
  if (rate <= 0) {
    return {
      feeBeforeGst: safeFee,
      feeWithGst,
      assumedEffectiveRatePct,
      annualSpendToBreakEven: null,
      monthlySpendToBreakEven: null,
      waiverSpend,
      waiverBeatsBreakEven: false,
    }
  }
  const annualSpendToBreakEven = roundINR(feeWithGst / rate)
  const monthlySpendToBreakEven = roundINR(annualSpendToBreakEven / 12)
  return {
    feeBeforeGst: safeFee,
    feeWithGst,
    assumedEffectiveRatePct,
    annualSpendToBreakEven,
    monthlySpendToBreakEven,
    waiverSpend,
    waiverBeatsBreakEven: waiverSpend !== null && waiverSpend < annualSpendToBreakEven,
  }
}
