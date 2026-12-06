import { useRef, useState } from 'react'
import { formatINR, formatISTDate } from '../data/cards'
import type { SpendingCategory } from '../data/types'
import {
  findCards,
  type AnnualFeePreference,
  type RepaymentHabit,
  type RewardGoal,
  type TravelFrequency,
} from '../data/recommendations'
import { NetworkIdentity } from './NetworkIdentity'
import '../styles/cards.css'

const spendingOptions: ReadonlyArray<readonly [SpendingCategory, string]> = [
  ['online-shopping', 'Online shopping (Amazon, Flipkart, Myntra)'],
  ['groceries-dining', 'Dining, Swiggy/Zomato & groceries'],
  ['upi-merchants', 'Daily UPI merchant QR Scan & Pay'],
  ['travel-dining', 'Flights, hotels & frequent dining'],
  ['utilities-bills', 'Utility bills & recharges'],
  ['fuel', 'Fuel & commuting'],
  ['everyday', 'Balanced everyday mix'],
]

const goalOptions: ReadonlyArray<readonly [RewardGoal, string]> = [
  ['cashback', 'Cashback / statement savings'],
  ['travel', 'Travel miles, hotels & lounges'],
  ['upi', 'RuPay UPI convenience'],
]

const travelOptions: ReadonlyArray<readonly [TravelFrequency, string]> = [
  ['rarely', 'Rarely (domestic mostly)'],
  ['sometimes', '1–3 trips/year'],
  ['often', 'Frequent domestic & international'],
]

const feeOptions: ReadonlyArray<readonly [AnnualFeePreference, string]> = [
  ['none', '₹0 only (Lifetime Free)'],
  ['up-to-1500', 'Up to ₹1,500 + GST'],
  ['perks', 'Open to higher fees if net value beats fee'],
]

const repaymentOptions: ReadonlyArray<readonly [RepaymentHabit, string]> = [
  ['full', 'Pay 100% Total Amount Due every month'],
  ['carry', 'Sometimes carry a balance / pay Minimum Due'],
]

export function CardFinder() {
  const formRef = useRef<HTMLDivElement>(null)
  const [monthlySpend, setMonthlySpend] = useState('35000')
  const [spending, setSpending] = useState<SpendingCategory | null>(null)
  const [rewardGoal, setRewardGoal] = useState<RewardGoal>('cashback')
  const [upiUsage, setUpiUsage] = useState(true)
  const [travel, setTravel] = useState<TravelFrequency | null>(null)
  const [loungeNeeded, setLoungeNeeded] = useState(false)
  const [fee, setFee] = useState<AnnualFeePreference | null>(null)
  const [repaymentHabit, setRepaymentHabit] = useState<RepaymentHabit>('full')

  const parsedMonthly = Math.max(0, Number(monthlySpend) || 0)
  const ready = Boolean(spending && travel && fee)
  const matches = ready && spending && travel && fee
    ? findCards({
        monthlySpendInr: parsedMonthly,
        spending,
        rewardGoal,
        upiUsage,
        travel,
        loungeNeeded,
        fee,
        repaymentHabit,
      })
    : null

  function resetFinder() {
    setMonthlySpend('35000')
    setSpending(null)
    setRewardGoal('cashback')
    setUpiUsage(true)
    setTravel(null)
    setLoungeNeeded(false)
    setFee(null)
    setRepaymentHabit('full')
    formRef.current?.querySelector('input')?.focus()
  }

  let status = 'Select your primary spending category, travel frequency, and fee preference to see verified Indian matches.'
  if (matches) {
    status = matches.length
      ? `${matches.length} verified Indian ${matches.length === 1 ? 'match' : 'matches'} estimated at ₹${parsedMonthly.toLocaleString('en-IN')}/month.`
      : 'No verified credit cards match that exact annual fee ceiling. Try expanding your fee preference.'
  }

  return (
    <section className="section finder-section" id="finder" data-finder-network={matches?.[0]?.card.network} aria-labelledby="finder-title">
      <div className="container">
        <p className="eyebrow">Scene 09 · Smart Card Finder</p>
        <h2 className="section-title" id="finder-title">Find cards built for how India spends.</h2>
        <p className="finder-subtitle">
          Processed 100% locally in your browser. SwipeIQ never asks for PAN, Aadhaar, bank credentials, OTPs, or CIBIL scores, and never fabricates approval odds.
        </p>

        <div className="finder-controls-grid" ref={formRef}>
          <label className="finder-spend-box" htmlFor="finder-monthly-spend">
            <span>Estimated monthly card spend (₹, optional)</span>
            <input
              id="finder-monthly-spend"
              type="number"
              min={0}
              max={1000000}
              step={1000}
              value={monthlySpend}
              onChange={(e) => setMonthlySpend(e.target.value)}
            />
          </label>

          <fieldset className="finder-question">
            <legend>1. Where do you spend most?</legend>
            {spendingOptions.map(([value, label]) => (
              <label className="finder-option" key={value}>
                <input type="radio" name="finder-spending" value={value} checked={spending === value} onChange={() => setSpending(value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="finder-question">
            <legend>2. Travel &amp; forex frequency?</legend>
            {travelOptions.map(([value, label]) => (
              <label className="finder-option" key={value}>
                <input type="radio" name="finder-travel" value={value} checked={travel === value} onChange={() => setTravel(value)} />
                <span>{label}</span>
              </label>
            ))}
            <label className="finder-check">
              <input type="checkbox" checked={loungeNeeded} onChange={(e) => setLoungeNeeded(e.target.checked)} />
              Airport lounge access matters to me
            </label>
          </fieldset>

          <fieldset className="finder-question">
            <legend>3. Annual fee comfort?</legend>
            {feeOptions.map(([value, label]) => (
              <label className="finder-option" key={value}>
                <input type="radio" name="finder-fee" value={value} checked={fee === value} onChange={() => setFee(value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>

          <fieldset className="finder-question">
            <legend>4. Reward style &amp; UPI preference (optional)</legend>
            {goalOptions.map(([value, label]) => (
              <label className="finder-option" key={value}>
                <input type="radio" name="finder-goal" value={value} checked={rewardGoal === value} onChange={() => setRewardGoal(value)} />
                <span>{label}</span>
              </label>
            ))}
            <label className="finder-check">
              <input type="checkbox" checked={upiUsage} onChange={(e) => setUpiUsage(e.target.checked)} />
              I frequently pay merchants via UPI QR
            </label>
          </fieldset>

          <fieldset className="finder-question">
            <legend>5. Repayment habit (critical)</legend>
            {repaymentOptions.map(([value, label]) => (
              <label className="finder-option" key={value}>
                <input type="radio" name="finder-repay" value={value} checked={repaymentHabit === value} onChange={() => setRepaymentHabit(value)} />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        </div>

        {repaymentHabit === 'carry' && (
          <div className="finder-interest-warning" role="alert">
            <strong>Important Warning:</strong> Indian credit cards charge ~36%–45%+ p.a. plus 18% GST when balances are carried past the due date, and revoke the interest-free grace period on new purchases. Interest costs quickly exceed 1%–5% rewards. Consider using a debit card or clearing balances in full before chasing rewards.
          </div>
        )}

        <div className="finder-results">
          <div className="finder-results-bar">
            <p className="finder-status" role="status" aria-live="polite" aria-atomic="true">
              {status}
            </p>
            <button className="finder-reset" type="button" onClick={resetFinder}>
              Reset answers
            </button>
          </div>

          {Boolean(matches?.length) && (
            <ul className="finder-matches">
              {matches?.map(({ card, reasons, estimatedAnnualNetRewards, annualFeeWithGst, keyWatchout }) => (
                <li className="finder-match" key={card.id}>
                  <p className="eyebrow"><NetworkIdentity network={card.network} /></p>
                  <h3>{card.name}</h3>
                  <p className="finder-match-fee">
                    Est. annual net value: <strong>{formatINR(estimatedAnnualNetRewards)}/yr</strong> (effective fee: {formatINR(annualFeeWithGst)})
                  </p>
                  <ul className="finder-match-reasons">
                    {reasons.map((reason) => <li key={reason}>{reason}</li>)}
                  </ul>
                  <p className="finder-match-catch"><strong>Watchout:</strong> {keyWatchout}</p>
                  <div className="finder-match-links">
                    <a className="finder-product-link" href={`#card-${card.id}`}>View verified card</a>
                    <a href={card.officialProductUrl} target="_blank" rel="noopener noreferrer">Official source ↗</a>
                    <span>Verified {formatISTDate(card.lastVerified)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="disclosure finder-disclosure">
            Matches reflect deterministic math on verified rules—not financial advice or guaranteed approval.{' '}
            <a href="#methodology">See Finder Methodology</a>
          </p>
        </div>
      </div>
    </section>
  )
}
