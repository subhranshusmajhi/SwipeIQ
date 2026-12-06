import { GST_RATE, roundINR, simulateCardRewards, type MonthlyCategorySpend } from './calculators'
import type { IndianCard } from '../data/types'

export type MerchantId =
  | 'amazon'
  | 'flipkart'
  | 'swiggy'
  | 'zomato'
  | 'groceries'
  | 'travel-flights'
  | 'hotels'
  | 'fuel'
  | 'utilities'
  | 'insurance'
  | 'education'
  | 'upi-merchant'
  | 'international-fx'
  | 'general-online'
  | 'general-offline'

export type PaymentChannel = 'direct' | 'upi' | 'issuer-portal' | 'gift-voucher'
export type RedemptionMode = 'cash' | 'travel' | 'vouchers'

export interface SwipeOptionMeta {
  id: MerchantId
  label: string
  categoryGroup: 'Online Shopping' | 'Food & Grocery' | 'Travel & Forex' | 'Bills, Fuel & Mandatory' | 'UPI & Retail'
  defaultAmount: number
  note: string
}

export const MERCHANTS: readonly SwipeOptionMeta[] = [
  { id: 'amazon', label: 'Amazon India', categoryGroup: 'Online Shopping', defaultAmount: 5000, note: 'Online e-commerce MCC; watch ICICI Amazon Pay vs Cashback cards.' },
  { id: 'flipkart', label: 'Flipkart', categoryGroup: 'Online Shopping', defaultAmount: 5000, note: 'Preferred co-brand rates (Axis Flipkart) vs general 5% online cards.' },
  { id: 'swiggy', label: 'Swiggy / Instamart', categoryGroup: 'Food & Grocery', defaultAmount: 1500, note: 'Check HDFC Swiggy 10% (₹1,500 cap) vs HSBC Live+ 10%.' },
  { id: 'zomato', label: 'Zomato', categoryGroup: 'Food & Grocery', defaultAmount: 1500, note: 'Dining/food delivery MCC; excluded on Swiggy-specific bonus pools.' },
  { id: 'groceries', label: 'Groceries / Blinkit / Zepto', categoryGroup: 'Food & Grocery', defaultAmount: 3000, note: 'Departmental/grocery MCC; HSBC Live+ and Tata Neu excel.' },
  { id: 'travel-flights', label: 'Flights & Airlines', categoryGroup: 'Travel & Forex', defaultAmount: 12000, note: 'Portal multipliers (SmartBuy / TravelEdge) vs direct airline Edge Miles.' },
  { id: 'hotels', label: 'Hotels & Stays', categoryGroup: 'Travel & Forex', defaultAmount: 10000, note: 'Direct hotel bookings vs bank travel portals; check points cap.' },
  { id: 'fuel', label: 'Fuel Pump (Petrol/Diesel)', categoryGroup: 'Bills, Fuel & Mandatory', defaultAmount: 3000, note: '1% surcharge waiver only reimburses base surcharge; 18% GST on surcharge is rarely refunded.' },
  { id: 'utilities', label: 'Electricity / Gas / Bills', categoryGroup: 'Bills, Fuel & Mandatory', defaultAmount: 4000, note: 'Most cashback cards exclude utility MCCs; Axis ACE (via GPay), Tata Neu, or BizFirst cover bills.' },
  { id: 'insurance', label: 'Insurance Premium', categoryGroup: 'Bills, Fuel & Mandatory', defaultAmount: 15000, note: 'Excluded on almost all core cashback cards; Tata Neu Infinity (up to daily/monthly cap) & Standard Chartered Smart apply.' },
  { id: 'education', label: 'Education / Tuition', categoryGroup: 'Bills, Fuel & Mandatory', defaultAmount: 20000, note: 'Third-party education apps often incur 1% convenience fees + reward exclusions.' },
  { id: 'upi-merchant', label: 'Local Store UPI QR (P2M)', categoryGroup: 'UPI & Retail', defaultAmount: 1000, note: 'Requires a RuPay Credit Card or Bank Debit Card linked to UPI.' },
  { id: 'international-fx', label: 'International Currency Spend', categoryGroup: 'Travel & Forex', defaultAmount: 25000, note: '3.5% forex markup + 18% GST (= 4.13%) wipes out rewards on standard cards; 0% forex cards save thousands.' },
  { id: 'general-online', label: 'Other Online Websites', categoryGroup: 'Online Shopping', defaultAmount: 4000, note: 'Broad online MCC eligible on SBI Cashback (subject to ₹2,000/mo online cap).' },
  { id: 'general-offline', label: 'Offline POS Store', categoryGroup: 'UPI & Retail', defaultAmount: 3000, note: 'Physical swipe machine; base reward rate dominates unless offline dining/supermarket applies.' },
]

export interface SwipeQuery {
  amountInr: number
  merchantId: MerchantId
  channel: PaymentChannel
  redemptionMode: RedemptionMode
  monthlyCapUsedPct: number // 0..100
  selectedCards: readonly IndianCard[]
}

export interface SwipeResult {
  card: IndianCard
  isEligible: boolean
  ineligibilityReason: string | null
  grossRewardInr: number
  feeOrForexDragInr: number
  netRewardInr: number
  effectiveRatePct: number
  capWarning: string | null
  explanationSteps: string[]
  sourceUrl: string
}

const ZERO_SPEND: MonthlyCategorySpend = {
  onlineShopping: 0,
  diningGroceries: 0,
  utilitiesBills: 0,
  upiMerchants: 0,
  fuel: 0,
  travelPortal: 0,
  generalOffline: 0,
  excludedSpend: 0,
}

export function evaluateSwipeOptions(query: SwipeQuery): SwipeResult[] {
  const amount = Math.max(0, query.amountInr)
  const capHeadroomFraction = Math.max(0, Math.min(1, 1 - query.monthlyCapUsedPct / 100))

  const results: SwipeResult[] = query.selectedCards.map((card) => {
    const sourceUrl = card.mitcUrl ?? card.officialProductUrl
    const steps: string[] = []
    let capWarning: string | null = null

    if (query.channel === 'upi') {
      const canUpi = card.rupayUpiSupport || card.productCategory === 'debit'
      if (!canUpi) {
        return {
          card,
          isEligible: false,
          ineligibilityReason: `Cannot link ${card.network} ${card.productCategory} card to UPI QR (NPCI RuPay / Bank Debit only).`,
          grossRewardInr: 0,
          feeOrForexDragInr: 0,
          netRewardInr: 0,
          effectiveRatePct: 0,
          capWarning: null,
          explanationSteps: [`${card.name} does not support UPI QR linking.`],
          sourceUrl,
        }
      }
    }

    if (query.merchantId === 'international-fx') {
      const fxPct = card.foreignTransactionFee ?? 3.5
      const fxDrag = roundINR(amount * (fxPct / 100) * (1 + GST_RATE))
      const sim = simulateCardRewards(card, { ...ZERO_SPEND, onlineShopping: amount })
      const rawReward = roundINR(sim.monthlyRewards * capHeadroomFraction)
      const net = roundINR(rawReward - fxDrag)
      steps.push(`Simulated base/online reward before cap throttle: ₹${rawReward}.`)
      steps.push(`Forex markup (${fxPct}% + 18% GST = ${(fxPct * 1.18).toFixed(2)}%) deducts ₹${fxDrag}.`)
      return {
        card,
        isEligible: true,
        ineligibilityReason: null,
        grossRewardInr: rawReward,
        feeOrForexDragInr: fxDrag,
        netRewardInr: net,
        effectiveRatePct: amount > 0 ? roundINR((net / amount) * 100) : 0,
        capWarning: fxPct > 0 ? `${card.foreignTransactionFee ?? 3.5}% + GST forex markup erodes net return.` : '0% forex markup applied.',
        explanationSteps: steps,
        sourceUrl,
      }
    }

    if (query.merchantId === 'fuel') {
      const isFuelSpecialist = card.id === 'sbi-bpcl-octane'
      const sim = simulateCardRewards(card, { ...ZERO_SPEND, fuel: amount })
      const gross = roundINR(sim.monthlyRewards * capHeadroomFraction)
      const gstDrag = amount >= 400 ? roundINR(amount * 0.01 * GST_RATE) : roundINR(amount * 0.0118)
      const net = roundINR(gross - gstDrag)
      steps.push(isFuelSpecialist ? 'BPCL co-brand partner multiplier applied.' : 'Fuel earns ₹0 base reward on standard non-fuel cards.')
      steps.push(`Surcharge GST unrecovered (~₹${gstDrag}) accounted transparently.`)
      return {
        card,
        isEligible: true,
        ineligibilityReason: null,
        grossRewardInr: gross,
        feeOrForexDragInr: gstDrag,
        netRewardInr: net,
        effectiveRatePct: amount > 0 ? roundINR((net / amount) * 100) : 0,
        capWarning: !isFuelSpecialist ? 'Excluded from rewards; surcharge waiver ceiling usually ₹400–₹4,000.' : null,
        explanationSteps: steps,
        sourceUrl,
      }
    }

    // Standard merchant mapping
    let bucket: keyof MonthlyCategorySpend = 'generalOffline'
    if (query.merchantId === 'amazon' || query.merchantId === 'flipkart' || query.merchantId === 'general-online') {
      bucket = 'onlineShopping'
    } else if (query.merchantId === 'swiggy' || query.merchantId === 'zomato' || query.merchantId === 'groceries') {
      bucket = 'diningGroceries'
    } else if (query.merchantId === 'travel-flights' || query.merchantId === 'hotels') {
      bucket = 'travelPortal'
    } else if (query.merchantId === 'utilities') {
      bucket = 'utilitiesBills'
    } else if (query.merchantId === 'upi-merchant' || query.channel === 'upi') {
      bucket = 'upiMerchants'
    } else if (query.merchantId === 'insurance' || query.merchantId === 'education') {
      bucket = 'excludedSpend'
    }

    // Handle special verified card advantages by merchant + channel
    const redemptionFactor = query.redemptionMode === 'cash'
      ? Math.max(...card.redemptionOptions.map((o) => o.valuePerPointInr ?? 0.25), 0.25)
      : query.redemptionMode === 'travel'
        ? Math.max(...card.redemptionOptions.filter((o) => /travel|flight|mile|smartbuy|atlas/i.test(o.option)).map((o) => o.valuePerPointInr ?? 0.5), 0.35)
        : 0.5

    let customRatePct: number | null = null
    if (query.merchantId === 'amazon' && card.id === 'icici-amazon-pay') {
      customRatePct = 5
      steps.push('5% unlimited Amazon Pay cashback for Prime members (3% non-Prime).')
    } else if (query.merchantId === 'flipkart' && card.id === 'axis-flipkart') {
      customRatePct = 5
      steps.push('5% cashback directly on Flipkart.')
    } else if (query.merchantId === 'swiggy' && card.id === 'hdfc-swiggy') {
      customRatePct = 10
      steps.push('10% cashback on Swiggy food/Instamart (capped at ₹1,500/month).')
    } else if ((query.merchantId === 'utilities') && card.id === 'axis-ace' && query.channel === 'upi') {
      customRatePct = 5
      steps.push('5% cashback on utility bills paid via Google Pay Android (combined ₹500/mo cap).')
    } else if (query.merchantId === 'utilities' && card.id === 'hdfc-bizfirst') {
      customRatePct = 3
      steps.push('3% CashPoints on SmartPay utility/tax spends (capped at ₹500/cycle).')
    } else if (query.merchantId === 'insurance' && card.id === 'hdfc-tata-neu-infinity') {
      customRatePct = 5
      steps.push('5% NeuCoins via Tata Neu app bill pay / 1.5% direct insurance (subject to daily/monthly cap).')
    } else if (query.merchantId === 'insurance' && card.id === 'sc-smart') {
      customRatePct = 2
      steps.push('2% cashback on online spends including insurance up to ₹1,000/month.')
    } else if ((query.merchantId === 'travel-flights' || query.merchantId === 'hotels') && query.channel === 'issuer-portal') {
      if (card.id === 'hdfc-infinia-metal') {
        customRatePct = 16.5
        steps.push('5X Reward Points (~16.5% value) via HDFC SmartBuy travel portal (flights/hotels), subject to monthly cap.')
      } else if (card.id === 'hdfc-regalia-gold') {
        customRatePct = 13.3 * Math.min(1, redemptionFactor / 0.5)
        steps.push('5X SmartBuy travel portal multiplier.')
      } else if (card.id === 'axis-atlas') {
        customRatePct = 18
        steps.push('5 EDGE Miles per ₹100 (~10–18% travel value depending on airline transfer) on Travel EDGE & direct airlines.')
      }
    } else if (query.channel === 'gift-voucher' && card.id === 'hdfc-infinia-metal') {
      customRatePct = 16.5
      steps.push('GyFTR SmartBuy instant voucher multiplier (after ~2.5%+GST convenience fees on popular Amazon/Flipkart vouchers, net yield drops ~3%).')
    }

    const probeSpend = { ...ZERO_SPEND, [bucket]: amount }
    const sim = simulateCardRewards(card, probeSpend)
    const calculatedGross = customRatePct !== null
      ? roundINR(amount * (customRatePct / 100))
      : sim.monthlyRewards

    const throttledGross = roundINR(calculatedGross * capHeadroomFraction)
    if (query.monthlyCapUsedPct >= 80 && throttledGross < calculatedGross) {
      capWarning = `Your ${query.monthlyCapUsedPct}% monthly cap usage reduces remaining reward headroom.`
    }
    if (sim.excludedAmount > 0 && customRatePct === null) {
      steps.push('This MCC is excluded from standard cashback on this card.')
    } else if (steps.length === 0) {
      steps.push(`Derived from MITC category schedule (${card.rewardStyle}).`)
    }

    if (query.channel === 'gift-voucher' && (query.merchantId === 'amazon' || query.merchantId === 'flipkart')) {
      steps.push('Note: Many bank voucher portals levy a 2.5%–3.5% + GST processing fee on Amazon/Flipkart Pay vouchers.')
    }

    const voucherDrag = query.channel === 'gift-voucher' && (query.merchantId === 'amazon' || query.merchantId === 'flipkart') && card.id === 'hdfc-infinia-metal'
      ? roundINR(amount * 0.03)
      : 0

    const netRewardInr = roundINR(throttledGross - voucherDrag)
    return {
      card,
      isEligible: true,
      ineligibilityReason: null,
      grossRewardInr: throttledGross,
      feeOrForexDragInr: voucherDrag,
      netRewardInr,
      effectiveRatePct: amount > 0 ? roundINR((netRewardInr / amount) * 100) : 0,
      capWarning,
      explanationSteps: steps,
      sourceUrl,
    }
  })

  return results.sort((a, b) => {
    if (a.isEligible !== b.isEligible) return a.isEligible ? -1 : 1
    return b.netRewardInr - a.netRewardInr
  })
}
