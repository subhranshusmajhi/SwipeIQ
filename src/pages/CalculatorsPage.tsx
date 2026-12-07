import { useMemo, useState } from 'react'
import { cards, formatFeeWithGst, formatINR } from '../data/cards'
import {
  calculateCreditCardRepayment,
  calculateEmiCost,
  calculateFeeBreakEven,
  calculateFeeWaiverProgress,
  calculateForeignTransactionCost,
  calculateFuelSurchargeSavings,
  convertRewardPoints,
  optimizeMultiCardSpend,
  simulateCardRewards,
  type MonthlyCategorySpend,
  type TataNeuUpiChannel,
} from '../lib/calculators'
import { computeRealValue } from '../lib/realValueEngine'

type CalcId =
  | 'cashback'
  | 'real-value'
  | 'interest'
  | 'mad-trap'
  | 'emi'
  | 'forex'
  | 'break-even'
  | 'waiver'
  | 'points'
  | 'fuel'
  | 'optimizer'

const tabs: ReadonlyArray<{ id: CalcId; label: string }> = [
  { id: 'cashback', label: '1. Cashback Simulator' },
  { id: 'real-value', label: '2. Real Net Value (Y1 vs Y2+)' },
  { id: 'interest', label: '3. Interest Calculator' },
  { id: 'mad-trap', label: '4. MAD Debt Trap' },
  { id: 'emi', label: '5. EMI & No-Cost EMI' },
  { id: 'forex', label: '6. Forex & DCC Cost' },
  { id: 'break-even', label: '7. Fee Break-Even' },
  { id: 'waiver', label: '8. Fee Waiver Progress' },
  { id: 'points', label: '9. Points Redemption' },
  { id: 'fuel', label: '10. Fuel Surcharge GST' },
  { id: 'optimizer', label: '11. Multi-Card Optimizer' },
]

function SvgBarCompare({ rows }: { rows: ReadonlyArray<{ label: string; value: number; color: string }> }) {
  const max = Math.max(...rows.map((r) => Math.abs(r.value)), 1)
  return (
    <svg
      role="img"
      aria-label="Rupee value visual comparison bar chart"
      viewBox={`0 0 640 ${Math.max(80, rows.length * 46)}`}
      style={{ width: '100%', height: 'auto', marginTop: 14, background: '#f8fafc', borderRadius: 8, padding: 8 }}
    >
      {rows.map((r, i) => {
        const y = i * 44 + 10
        const w = Math.max(4, Math.round((Math.abs(r.value) / max) * 330))
        return (
          <g key={r.label}>
            <text x="10" y={y + 18} fontSize="13" fontWeight="600" fill="#111827">
              {r.label}
            </text>
            <rect x="220" y={y + 4} width={w} height="22" rx="4" fill={r.color} />
            <text x={228 + w} y={y + 19} fontSize="13" fontWeight="700" fill="#111827">
              {formatINR(r.value)}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function CalculatorsPage() {
  const [activeTab, setActiveTab] = useState<CalcId>('cashback')
  const [cardId, setCardId] = useState('sbi-cashback')
  const selectedCard = cards.find((c) => c.id === cardId) ?? cards[0]

  const [spend, setSpend] = useState<MonthlyCategorySpend>({
    onlineShopping: 16000,
    diningGroceries: 8000,
    utilitiesBills: 4000,
    upiMerchants: 6000,
    fuel: 3000,
    travelPortal: 5000,
    generalOffline: 4000,
    excludedSpend: 2000,
  })
  const [annualFx, setAnnualFx] = useState(25000)

  // Revolving interest / MAD trap inputs
  const [balance, setBalance] = useState(60000)
  const [monthlyRate, setMonthlyRate] = useState(3.5)
  const [monthlyPmt, setMonthlyPmt] = useState(3000)

  // EMI inputs
  const [emiPrincipal, setEmiPrincipal] = useState(48000)
  const [emiApr, setEmiApr] = useState(15)
  const [emiMonths, setEmiMonths] = useState(6)
  const [emiProcFee, setEmiProcFee] = useState(299)
  const [isNoCost, setIsNoCost] = useState(true)
  const [foregoneDiscount, setForegoneDiscount] = useState(2000)

  // Forex & DCC
  const [fxCardId, setFxCardId] = useState('custom')
  const [fxSpend, setFxSpend] = useState(100000)
  const [fxMarkup, setFxMarkup] = useState(3.5)
  const [dccMarkup, setDccMarkup] = useState(5.0)
  const [upiChannel, setUpiChannel] = useState<TataNeuUpiChannel>('unknown')

  // Fee Waiver & Break Even
  const [waiverYtd, setWaiverYtd] = useState(110000)
  const [waiverMonths, setWaiverMonths] = useState(7)
  const [beRate, setBeRate] = useState(2.5)

  // Points
  const [ptsBalance, setPtsBalance] = useState(25000)
  const [ptCash, setPtCash] = useState(0.25)
  const [ptTravel, setPtTravel] = useState(0.5)
  const [ptMiles, setPtMiles] = useState(0.8)
  const [ptFee, setPtFee] = useState(99)

  // Fuel
  const [fuelSpend, setFuelSpend] = useState(6000)
  const [fuelAvg, setFuelAvg] = useState(1500)

  const effectiveSpend = useMemo<MonthlyCategorySpend>(
    () => ({ ...spend, upiChannel }),
    [spend, upiChannel],
  )

  const cashbackSim = useMemo(() => simulateCardRewards(selectedCard, effectiveSpend), [selectedCard, effectiveSpend])
  const realValueSim = useMemo(
    () => computeRealValue(selectedCard, { monthlySpend: effectiveSpend, annualForeignSpendInr: annualFx }),
    [selectedCard, effectiveSpend, annualFx],
  )
  const repaymentSim = useMemo(
    () => calculateCreditCardRepayment({ outstandingBalanceInr: balance, monthlyInterestRatePct: monthlyRate, monthlyPaymentInr: monthlyPmt }),
    [balance, monthlyRate, monthlyPmt],
  )
  const fastRepaymentSim = useMemo(
    () => calculateCreditCardRepayment({ outstandingBalanceInr: balance, monthlyInterestRatePct: monthlyRate, monthlyPaymentInr: Math.max(monthlyPmt * 3, Math.round(balance * 0.25)) }),
    [balance, monthlyRate, monthlyPmt],
  )
  const emiSim = useMemo(
    () => calculateEmiCost({ principalInr: emiPrincipal, annualInterestRatePct: emiApr, tenureMonths: emiMonths, processingFeeInr: emiProcFee, isNoCostEmi: isNoCost, foregoneInstantDiscountInr: foregoneDiscount }),
    [emiPrincipal, emiApr, emiMonths, emiProcFee, isNoCost, foregoneDiscount],
  )
  const forexSim = useMemo(
    () => calculateForeignTransactionCost({ inrEquivalentSpend: fxSpend, issuerMarkupPct: fxMarkup, dccMarkupPct: dccMarkup }),
    [fxSpend, fxMarkup, dccMarkup],
  )
  const breakEvenSim = useMemo(
    () => calculateFeeBreakEven(selectedCard.annualFee ?? 0, selectedCard.gstApplicable, beRate, selectedCard.annualFeeWaiverSpend),
    [selectedCard, beRate],
  )
  const waiverSim = useMemo(
    () => calculateFeeWaiverProgress({
      waiverThresholdInr: selectedCard.annualFeeWaiverSpend ?? 100000,
      eligibleSpendSoFarInr: waiverYtd,
      monthsElapsed: waiverMonths,
      annualFeeWithGstInr: Math.round((selectedCard.annualFee ?? 0) * (selectedCard.gstApplicable ? 1.18 : 1)),
      strictGreaterThan: selectedCard.annualFeeWaiverRule === 'gt' || selectedCard.annualFeeWaiverRule === 'conflict',
      conflictNote: selectedCard.annualFeeWaiverConflictNote,
    }),
    [selectedCard, waiverYtd, waiverMonths],
  )
  const fuelSim = useMemo(
    () => calculateFuelSurchargeSavings({ monthlyFuelSpendInr: fuelSpend, avgTransactionInr: fuelAvg, minEligibleTxnInr: 400, maxEligibleTxnInr: 4000, monthlyWaiverCapInr: 250 }),
    [fuelSpend, fuelAvg],
  )
  const multiOpt = useMemo(
    () => optimizeMultiCardSpend(cards.filter((c) => c.productCategory === 'credit').slice(0, 10), effectiveSpend),
    [effectiveSpend],
  )

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">11 Transparent Indian INR &amp; 18% GST Calculators</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Financial Calculators Without Marketing Spin.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '72ch', marginBottom: 20 }}>
        Every formula enforces Indian GST (18% on annual fees, EMI interest, redemption charges, forex markup, and revolving
        interest) alongside verified monthly caps and excluded spend buckets.
      </p>

      <div className="sq-tablist" role="tablist" aria-label="11 SwipeIQ financial calculators">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className="sq-tab"
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Card selector shared across card-tied tabs */}
      {(activeTab === 'cashback' || activeTab === 'real-value' || activeTab === 'break-even' || activeTab === 'waiver') && (
        <div className="sq-panel sq-panel--tint" style={{ marginBottom: 18 }}>
          <label className="sq-field" style={{ maxWidth: 520 }}>
            Select Verified Card Model ({formatFeeWithGst(selectedCard.annualFee, selectedCard.gstApplicable)})
            <select value={cardId} onChange={(e) => setCardId(e.target.value)}>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.issuer})
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {(activeTab === 'cashback' || activeTab === 'real-value' || activeTab === 'optimizer') && (
        <section className="sq-panel" style={{ marginBottom: 18 }}>
          <h2 className="sq-h2" style={{ fontSize: 22 }}>
            Monthly INR Spend Breakdown
          </h2>
          <div className="sq-filter-bar" style={{ marginTop: 12, marginBottom: 0 }}>
            {(
              [
                ['onlineShopping', 'Online Shopping (₹)'],
                ['diningGroceries', 'Dining & Groceries (₹)'],
                ['utilitiesBills', 'Utilities & Bills (₹)'],
                ['upiMerchants', 'RuPay UPI (₹)'],
                ['fuel', 'Fuel (₹)'],
                ['travelPortal', 'Travel & Hotels (₹)'],
                ['generalOffline', 'General Offline (₹)'],
                ['excludedSpend', 'Rent / Wallet / Edu (Excluded ₹)'],
              ] as const
            ).map(([k, label]) => (
              <label key={k} className="sq-field">
                {label}
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={spend[k]}
                  onChange={(e) => setSpend((p) => ({ ...p, [k]: Math.max(0, Number(e.target.value) || 0) }))}
                />
              </label>
            ))}
          </div>
          {(activeTab === 'real-value' || selectedCard.id === 'hdfc-tata-neu-infinity' || activeTab === 'optimizer') && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 12 }}>
              {activeTab === 'real-value' && (
                <label className="sq-field" style={{ maxWidth: 280, flex: '1 1 240px' }}>
                  Annual Foreign Currency Spend (₹ eq.)
                  <input type="number" min={0} step={5000} value={annualFx} onChange={(e) => setAnnualFx(Math.max(0, Number(e.target.value) || 0))} />
                </label>
              )}
              {(selectedCard.id === 'hdfc-tata-neu-infinity' || activeTab === 'optimizer') && (
                <label className="sq-field" style={{ maxWidth: 420, flex: '1 1 300px' }}>
                  Tata Neu Infinity UPI ID Channel (1.5% Tata Neu UPI ID vs 0.5% other UPI apps)
                  <select value={upiChannel} onChange={(e) => setUpiChannel(e.target.value as TataNeuUpiChannel)}>
                    <option value="unknown">Not specified (0.5% conservative base assumption)</option>
                    <option value="tata-neu-upi">Tata Neu UPI ID (1.5% NeuCoins, 500/mo cap)</option>
                    <option value="third-party-upi">Other UPI ID — GPay, PhonePe, CRED (0.5%)</option>
                  </select>
                </label>
              )}
            </div>
          )}
        </section>
      )}

      {activeTab === 'cashback' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>1. Annual Cashback &amp; Cap Simulator — {selectedCard.name}</h2>
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Est. Monthly Reward</span><strong>{formatINR(cashbackSim.monthlyRewards)}</strong></div>
            <div className="sq-kpi"><span>Est. Annual Gross</span><strong>{formatINR(cashbackSim.annualRewards)}</strong></div>
            <div className="sq-kpi"><span>Effective Reward Yield</span><strong>{cashbackSim.effectiveYieldPct}%</strong></div>
            <div className="sq-kpi"><span>Excluded Spend Ignored</span><strong>{formatINR(cashbackSim.excludedAmount)}/mo</strong></div>
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.2em', fontSize: 14 }}>
            {cashbackSim.capAppliedNotes.map((n) => <li key={n}>{n}</li>)}
            {cashbackSim.assumptions.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </section>
      )}

      {activeTab === 'real-value' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>2. Real Annual Net Value (Year 1 vs Year 2+)</h2>
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Year 1 Net Value (Joining Fee+GST)</span><strong style={{ color: 'var(--emerald)' }}>{formatINR(realValueSim.firstYearNetValueInr)}</strong></div>
            <div className="sq-kpi"><span>Year 2+ Net Value</span><strong style={{ color: 'var(--accent)' }}>{formatINR(realValueSim.subsequentYearNetValueInr)}</strong></div>
            <div className="sq-kpi"><span>Forex + GST Drag</span><strong>{formatINR(realValueSim.forexCostWithGstInr)}</strong></div>
            <div className="sq-kpi"><span>Net Return %</span><strong>{realValueSim.effectiveRewardRatePct}%</strong></div>
          </div>
          <SvgBarCompare
            rows={[
              { label: 'Gross Annual Rewards', value: realValueSim.grossAnnualRewardsInr, color: '#1d4ed8' },
              { label: 'Year-1 Net (after joining fee+GST)', value: realValueSim.firstYearNetValueInr, color: '#047857' },
              { label: 'Year-2+ Net', value: realValueSim.subsequentYearNetValueInr, color: '#0f766e' },
            ]}
          />
          <ul style={{ marginTop: 14, paddingLeft: '1.2em', fontSize: 14 }}>
            {realValueSim.stepByStepLines.map((l) => <li key={l}>{l}</li>)}
          </ul>
        </section>
      )}

      {(activeTab === 'interest' || activeTab === 'mad-trap') && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>
            {activeTab === 'interest' ? '3. Revolving Credit Card Interest (+18% GST)' : '4. Minimum Amount Due (MAD) Trap Simulator'}
          </h2>
          <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', marginTop: 12 }}>
            <label className="sq-field">Unpaid Balance (₹)<input type="number" min={0} step={2000} value={balance} onChange={(e) => setBalance(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Monthly Interest Rate (%)<input type="number" min={1} max={5} step={0.1} value={monthlyRate} onChange={(e) => setMonthlyRate(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Monthly Payment (₹)<input type="number" min={500} step={500} value={monthlyPmt} onChange={(e) => setMonthlyPmt(Math.max(0, Number(e.target.value) || 0))} /></label>
          </div>
          {repaymentSim.warning && <div className="sq-catch-box">{repaymentSim.warning}</div>}
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Month-1 Interest + 18% GST</span><strong>{formatINR(repaymentSim.firstMonthInterestPlusGst)}</strong></div>
            <div className="sq-kpi"><span>Months at Current Payment</span><strong>{repaymentSim.monthsToPayoff ?? 'Never (>120 mo)'}</strong></div>
            <div className="sq-kpi"><span>Total Interest + GST</span><strong style={{ color: 'var(--orange)' }}>{formatINR(repaymentSim.totalInterestAndGstInr)}</strong></div>
            <div className="sq-kpi"><span>Total Outflow at 3x Payment</span><strong style={{ color: 'var(--emerald)' }}>{formatINR(fastRepaymentSim.totalInterestAndGstInr)}</strong></div>
          </div>
          {repaymentSim.totalInterestAndGstInr !== null && fastRepaymentSim.totalInterestAndGstInr !== null && (
            <SvgBarCompare
              rows={[
                { label: 'Interest + GST (Slow Plan)', value: repaymentSim.totalInterestAndGstInr, color: '#c2410c' },
                { label: 'Interest + GST (3x Fast Plan)', value: fastRepaymentSim.totalInterestAndGstInr, color: '#047857' },
              ]}
            />
          )}
        </section>
      )}

      {activeTab === 'emi' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>5. EMI &amp; &ldquo;No-Cost EMI&rdquo; True Cost Calculator</h2>
          <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', marginTop: 12 }}>
            <label className="sq-field">Purchase Amount (₹)<input type="number" min={1000} step={2000} value={emiPrincipal} onChange={(e) => setEmiPrincipal(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Annual Rate (%)<input type="number" min={0} step={0.5} value={emiApr} onChange={(e) => setEmiApr(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Tenure (Months)<input type="number" min={3} max={36} value={emiMonths} onChange={(e) => setEmiMonths(Math.max(1, Number(e.target.value) || 1))} /></label>
            <label className="sq-field">Processing Fee (₹)<input type="number" min={0} value={emiProcFee} onChange={(e) => setEmiProcFee(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Foregone Instant Disc. (₹)<input type="number" min={0} value={foregoneDiscount} onChange={(e) => setForegoneDiscount(Math.max(0, Number(e.target.value) || 0))} /></label>
          </div>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 14, marginBottom: 12 }}>
            <input type="checkbox" checked={isNoCost} onChange={(e) => setIsNoCost(e.target.checked)} />
            Marketed as &ldquo;No-Cost EMI&rdquo; (Upfront interest discount, 18% GST still billed monthly)
          </label>
          {emiSim.noCostNotice && <div className="sq-catch-box">{emiSim.noCostNotice}</div>}
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Monthly Base EMI</span><strong>{formatINR(emiSim.monthlyEmiExclGst)}</strong></div>
            <div className="sq-kpi"><span>18% GST on Interest</span><strong>{formatINR(emiSim.gstOnInterestInr)}</strong></div>
            <div className="sq-kpi"><span>Processing Fee + GST</span><strong>{formatINR(emiSim.processingFeeWithGstInr)}</strong></div>
            <div className="sq-kpi"><span>Effective Extra Cost</span><strong style={{ color: 'var(--orange)' }}>{formatINR(emiSim.effectiveExtraCostInr)}</strong></div>
          </div>
        </section>
      )}

      {activeTab === 'forex' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>6. Foreign Transaction Markup (+18% GST) vs DCC Trap</h2>
          <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', marginTop: 12 }}>
            <label className="sq-field">
              Load Verified Card Forex Markup
              <select
                value={fxCardId}
                onChange={(e) => {
                  const nextId = e.target.value
                  setFxCardId(nextId)
                  const match = cards.find((c) => c.id === nextId)
                  if (match && match.foreignTransactionFee !== null) {
                    setFxMarkup(match.foreignTransactionFee)
                  }
                }}
              >
                <option value="custom">Custom markup rate</option>
                {cards
                  .filter((c) => c.foreignTransactionFee !== null)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.foreignTransactionFee}% base)
                    </option>
                  ))}
              </select>
            </label>
            <label className="sq-field">International Spend (₹ eq.)<input type="number" min={1000} step={5000} value={fxSpend} onChange={(e) => setFxSpend(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Card Forex Markup (%)<input type="number" min={0} max={5} step={0.01} value={fxMarkup} onChange={(e) => { setFxCardId('custom'); setFxMarkup(Math.max(0, Number(e.target.value) || 0)) }} /></label>
            <label className="sq-field">Terminal DCC Markup (%)<input type="number" min={1} max={10} step={0.5} value={dccMarkup} onChange={(e) => setDccMarkup(Math.max(0, Number(e.target.value) || 0))} /></label>
          </div>
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Base Issuer Markup ({fxMarkup}%)</span><strong>{formatINR(forexSim.baseMarkupFeeInr, true)}</strong></div>
            <div className="sq-kpi"><span>18% GST on Markup</span><strong>{formatINR(forexSim.gstOnMarkupInr, true)}</strong></div>
            <div className="sq-kpi"><span>Effective Rate w/ GST</span><strong>{forexSim.effectiveMarkupWithGstPct}%</strong></div>
            <div className="sq-kpi"><span>Total Forex Cost vs 0% Card</span><strong style={{ color: 'var(--orange)' }}>{formatINR(forexSim.totalIssuerForexCostInr, true)}</strong></div>
          </div>
          <SvgBarCompare
            rows={[
              { label: '0% Forex Card Cost', value: 0, color: '#047857' },
              { label: `Issuer Markup (${forexSim.effectiveMarkupWithGstPct}% w/ GST)`, value: forexSim.totalIssuerForexCostInr, color: '#1d4ed8' },
              { label: `Dynamic Currency Conv. (${dccMarkup}%)`, value: forexSim.dccCostInr, color: '#c2410c' },
            ]}
          />
        </section>
      )}

      {activeTab === 'break-even' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>7. Annual Fee Break-Even Spend Calculator — {selectedCard.name}</h2>
          <label className="sq-field" style={{ maxWidth: 280, marginTop: 12 }}>
            Your Assumed Net Reward Rate (%)
            <input type="number" min={0.5} max={15} step={0.5} value={beRate} onChange={(e) => setBeRate(Math.max(0.1, Number(e.target.value) || 1))} />
          </label>
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Renewal Fee + 18% GST</span><strong>{formatINR(breakEvenSim.feeWithGst)}</strong></div>
            <div className="sq-kpi"><span>Annual Spend to Break Even</span><strong>{formatINR(breakEvenSim.annualSpendToBreakEven)}</strong></div>
            <div className="sq-kpi"><span>Monthly Spend Pace</span><strong>{formatINR(breakEvenSim.monthlySpendToBreakEven)}/mo</strong></div>
            <div className="sq-kpi"><span>Verified Fee Waiver Spend</span><strong>{formatINR(breakEvenSim.waiverSpend)}</strong></div>
          </div>
        </section>
      )}

      {activeTab === 'waiver' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>8. Renewal Fee Waiver Progress — {selectedCard.name}</h2>
          <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginTop: 12 }}>
            <label className="sq-field">Qualifying Spend YTD (₹)<input type="number" min={0} step={5000} value={waiverYtd} onChange={(e) => setWaiverYtd(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Months Elapsed in Card Year<input type="number" min={0} max={12} value={waiverMonths} onChange={(e) => setWaiverMonths(Math.min(12, Math.max(0, Number(e.target.value) || 0)))} /></label>
          </div>
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Progress</span><strong>{waiverSim.progressPct}%</strong></div>
            <div className="sq-kpi"><span>Remaining Eligible Spend</span><strong>{formatINR(waiverSim.remainingSpendInr)}</strong></div>
            <div className="sq-kpi"><span>Required Monthly Pace</span><strong>{formatINR(waiverSim.requiredMonthlyPaceInr)}/mo</strong></div>
            <div className="sq-kpi"><span>Waiver Achieved?</span><strong>{waiverSim.waiverAchieved ? 'Yes' : 'Not yet'}</strong></div>
          </div>
          <p className="sq-muted" style={{ fontSize: 14 }}>{waiverSim.advisoryNote}</p>
          {selectedCard.annualFeeWaiverConflictNote && (
            <div className="sq-catch-box" style={{ marginTop: 10 }}>
              <strong>Field Conflict Flagged (Withheld in Automatic Calculation)</strong>
              <p style={{ margin: '4px 0 0' }}>{selectedCard.annualFeeWaiverConflictNote}</p>
            </div>
          )}
        </section>
      )}

      {activeTab === 'points' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>9. Reward Points Redemption Comparator</h2>
          <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', marginTop: 12 }}>
            <label className="sq-field">Points Balance<input type="number" min={0} step={500} value={ptsBalance} onChange={(e) => setPtsBalance(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Cash / Point (₹)<input type="number" min={0} step={0.05} value={ptCash} onChange={(e) => setPtCash(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Travel Portal (₹)<input type="number" min={0} step={0.05} value={ptTravel} onChange={(e) => setPtTravel(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Airline Miles (₹)<input type="number" min={0} step={0.05} value={ptMiles} onChange={(e) => setPtMiles(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Handling Fee (excl. GST ₹)<input type="number" min={0} value={ptFee} onChange={(e) => setPtFee(Math.max(0, Number(e.target.value) || 0))} /></label>
          </div>
          <SvgBarCompare
            rows={[
              { label: 'Statement Credit', value: convertRewardPoints(ptsBalance, ptCash, ptFee).netValueInr, color: '#475569' },
              { label: 'Travel Portal Booking', value: convertRewardPoints(ptsBalance, ptTravel, 0).netValueInr, color: '#1d4ed8' },
              { label: 'Airline / Hotel Partner Transfer', value: convertRewardPoints(ptsBalance, ptMiles, ptFee).netValueInr, color: '#047857' },
            ]}
          />
        </section>
      )}

      {activeTab === 'fuel' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>10. Fuel Surcharge Waiver &amp; Unrefunded 18% GST</h2>
          <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', marginTop: 12 }}>
            <label className="sq-field">Monthly Fuel Spend (₹)<input type="number" min={0} step={500} value={fuelSpend} onChange={(e) => setFuelSpend(Math.max(0, Number(e.target.value) || 0))} /></label>
            <label className="sq-field">Average Single Fill Transaction (₹)<input type="number" min={100} step={100} value={fuelAvg} onChange={(e) => setFuelAvg(Math.max(0, Number(e.target.value) || 0))} /></label>
          </div>
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Eligible Window?</span><strong>{fuelSim.txnEligible ? 'Yes (₹400–₹4,000)' : 'Outside window'}</strong></div>
            <div className="sq-kpi"><span>1% Surcharge Waived</span><strong>{formatINR(fuelSim.waiverCreditedInr, true)}</strong></div>
            <div className="sq-kpi"><span>18% GST Charged (Non-Refundable)</span><strong>{formatINR(fuelSim.gstOnSurchargeInr, true)}</strong></div>
            <div className="sq-kpi"><span>Net Out-of-Pocket Cost</span><strong style={{ color: 'var(--orange)' }}>{formatINR(fuelSim.netOutOfPocketSurchargeInr, true)}/mo</strong></div>
          </div>
          <p className="sq-muted" style={{ fontSize: 14 }}>{fuelSim.note}</p>
        </section>
      )}

      {activeTab === 'optimizer' && (
        <section className="sq-panel">
          <h2 className="sq-h2" style={{ fontSize: 22 }}>11. Multi-Card Spend Optimizer (Portfolio Routing)</h2>
          <div className="sq-detail-kpis">
            <div className="sq-kpi"><span>Combined Annual Rewards</span><strong style={{ color: 'var(--emerald)' }}>{formatINR(multiOpt.totalAnnualReward)}</strong></div>
            <div className="sq-kpi"><span>Single Best Card Annual</span><strong>{formatINR(multiOpt.singleBestCardAnnualReward)}</strong></div>
            <div className="sq-kpi"><span>Multi-Card Incremental Gain</span><strong style={{ color: 'var(--accent)' }}>+{formatINR(multiOpt.incrementalGainOverSingleBest)}</strong></div>
            <div className="sq-kpi"><span>Annual Fees (+GST) Pool</span><strong>{formatINR(multiOpt.totalAnnualFeesWithGst)}</strong></div>
          </div>
          <div className="sq-spec-table-wrap">
            <table className="sq-spec-table">
              <thead><tr><th>Category</th><th>Monthly Spend</th><th>Top Catalog Card</th><th>Monthly Reward</th></tr></thead>
              <tbody>
                {multiOpt.allocations.map((row) => (
                  <tr key={row.categoryLabel}>
                    <td>{row.categoryLabel}</td>
                    <td>{formatINR(row.monthlySpend)}</td>
                    <td>{row.bestCardName}</td>
                    <td><strong>{formatINR(row.estimatedMonthlyReward, true)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  )
}
