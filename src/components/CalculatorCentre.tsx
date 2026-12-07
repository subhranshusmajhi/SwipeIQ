import { useMemo, useState } from 'react'
import { cards, formatINR } from '../data/cards'
import {
  calculateAnnualNetValue,
  calculateCreditCardRepayment,
  calculateEmiCost,
  calculateFeeWaiverProgress,
  calculateForeignTransactionCost,
  calculateFuelSurchargeSavings,
  convertRewardPoints,
  optimizeMultiCardSpend,
  simulateCardRewards,
  type MonthlyCategorySpend,
  type TataNeuUpiChannel,
} from '../lib/calculators'
import '../styles/financial-lab.css'

type CalcTab =
  | 'cashback'
  | 'net-value'
  | 'waiver'
  | 'repayment'
  | 'emi'
  | 'forex'
  | 'points'
  | 'fuel'
  | 'optimizer'

const tabs: ReadonlyArray<{ id: CalcTab; label: string }> = [
  { id: 'cashback', label: '1. Cashback Simulator' },
  { id: 'net-value', label: '2. Annual Net Value' },
  { id: 'waiver', label: '3. Fee Waiver Tracker' },
  { id: 'repayment', label: '4. Repayment & MAD Trap' },
  { id: 'emi', label: '5. EMI & No-Cost EMI' },
  { id: 'forex', label: '6. Forex & DCC Cost' },
  { id: 'points', label: '7. Point Converter' },
  { id: 'fuel', label: '8. Fuel Surcharge' },
  { id: 'optimizer', label: '9. Multi-Card Optimizer' },
]

export function CalculatorCentre() {
  const [activeTab, setActiveTab] = useState<CalcTab>('cashback')

  // Shared monthly spend for Cashback & Multi-card Optimizer
  const [spend, setSpend] = useState<MonthlyCategorySpend>({
    onlineShopping: 15000,
    diningGroceries: 10000,
    utilitiesBills: 5000,
    upiMerchants: 6000,
    fuel: 4000,
    travelPortal: 5000,
    generalOffline: 5000,
    excludedSpend: 10000,
  })
  const [simCardId, setSimCardId] = useState('sbi-cashback')
  const [simUpiChannel, setSimUpiChannel] = useState<TataNeuUpiChannel>('unknown')

  // Net Value state
  const [netCardId, setNetCardId] = useState('hdfc-tata-neu-infinity')
  const [annualForeignSpend, setAnnualForeignSpend] = useState(40000)
  const [redemptionFee, setRedemptionFee] = useState(0)
  const [perkValue, setPerkValue] = useState(1500)
  const [waivedFee, setWaivedFee] = useState(false)

  // Fee Waiver state
  const [waiverCardId, setWaiverCardId] = useState('hdfc-millennia')
  const [spentSoFar, setSpentSoFar] = useState(65000)
  const [monthsElapsed, setMonthsElapsed] = useState(8)

  // Repayment state
  const [repayBal, setRepayBal] = useState(50000)
  const [repayRate, setRepayRate] = useState(3.6)
  const [repayPmt, setRepayPmt] = useState(3500)

  // EMI state
  const [emiPrincipal, setEmiPrincipal] = useState(60000)
  const [emiApr, setEmiApr] = useState(16)
  const [emiMonths, setEmiMonths] = useState(6)
  const [emiProcFee, setEmiProcFee] = useState(299)
  const [isNoCost, setIsNoCost] = useState(true)
  const [foregoneDiscount, setForegoneDiscount] = useState(1500)

  // Forex state
  const [fxAmount, setFxAmount] = useState(100000)
  const [fxCardId, setFxCardId] = useState('custom')
  const [fxMarkup, setFxMarkup] = useState(3.5)
  const [dccMarkup, setDccMarkup] = useState(5.0)

  // Point Converter state
  const [ptsCardId, setPtsCardId] = useState('hdfc-regalia-gold')
  const [ptsCount, setPtsCount] = useState(10000)
  const [ptsRedemptionIndex, setPtsRedemptionIndex] = useState(0)

  // Fuel state
  const [fuelSpend, setFuelSpend] = useState(8000)
  const [fuelAvg, setFuelAvg] = useState(2000)
  const [fuelCap, setFuelCap] = useState(100)

  // Multi-card optimizer state
  const [optIds, setOptIds] = useState<string[]>(['sbi-cashback', 'hdfc-tata-neu-infinity', 'axis-ace'])

  const creditCards = useMemo(() => cards.filter((c) => c.productCategory === 'credit' || c.productCategory === 'charge'), [])
  const simCard = creditCards.find((c) => c.id === simCardId) ?? creditCards[0]
  const netCard = creditCards.find((c) => c.id === netCardId) ?? creditCards[0]
  const waiverCard = creditCards.find((c) => c.id === waiverCardId) ?? creditCards[0]
  const ptsCard = creditCards.find((c) => c.id === ptsCardId) ?? creditCards[0]

  const effectiveSpend = useMemo(
    () => ({ ...spend, upiChannel: simUpiChannel }),
    [spend, simUpiChannel],
  )
  const simResult = useMemo(() => simulateCardRewards(simCard, effectiveSpend), [simCard, effectiveSpend])
  const netSim = useMemo(() => simulateCardRewards(netCard, effectiveSpend), [netCard, effectiveSpend])
  const netResult = useMemo(
    () =>
      calculateAnnualNetValue({
        annualRewardsInr: netSim.annualRewards,
        annualFeeInr: netCard.annualFee ?? 0,
        gstApplicable: netCard.gstApplicable,
        feeWaived: waivedFee,
        annualForeignSpendInr: annualForeignSpend,
        foreignMarkupPct: netCard.foreignTransactionFee ?? 0,
        redemptionFeeInr: redemptionFee,
        personalPerkValueInr: perkValue,
      }),
    [netSim.annualRewards, netCard, waivedFee, annualForeignSpend, redemptionFee, perkValue],
  )
  const waiverResult = useMemo(
    () =>
      calculateFeeWaiverProgress({
        waiverThresholdInr: waiverCard.annualFeeWaiverSpend ?? 100000,
        eligibleSpendSoFarInr: spentSoFar,
        monthsElapsed,
        annualFeeWithGstInr: Math.round((waiverCard.annualFee ?? 0) * (waiverCard.gstApplicable ? 1.18 : 1)),
        strictGreaterThan: waiverCard.annualFeeWaiverRule === 'conflict' || waiverCard.annualFeeWaiverRule === 'gt',
        conflictNote: waiverCard.annualFeeWaiverConflictNote,
      }),
    [waiverCard, spentSoFar, monthsElapsed],
  )
  const repayResult = useMemo(
    () => calculateCreditCardRepayment({ outstandingBalanceInr: repayBal, monthlyInterestRatePct: repayRate, monthlyPaymentInr: repayPmt }),
    [repayBal, repayRate, repayPmt],
  )
  const emiResult = useMemo(
    () =>
      calculateEmiCost({
        principalInr: emiPrincipal,
        annualInterestRatePct: emiApr,
        tenureMonths: emiMonths,
        processingFeeInr: emiProcFee,
        isNoCostEmi: isNoCost,
        foregoneInstantDiscountInr: foregoneDiscount,
      }),
    [emiPrincipal, emiApr, emiMonths, emiProcFee, isNoCost, foregoneDiscount],
  )
  const fxResult = useMemo(
    () => calculateForeignTransactionCost({ inrEquivalentSpend: fxAmount, issuerMarkupPct: fxMarkup, dccMarkupPct: dccMarkup }),
    [fxAmount, fxMarkup, dccMarkup],
  )
  const chosenOption = ptsCard.redemptionOptions[ptsRedemptionIndex] ?? ptsCard.redemptionOptions[0]
  const ptsResult = useMemo(
    () => convertRewardPoints(ptsCount, chosenOption?.valuePerPointInr ?? 0.25, ptsCard.id.includes('sbi') || ptsCard.id.includes('idfc') || ptsCard.id.includes('icici') ? 99 : 0),
    [ptsCount, chosenOption, ptsCard.id],
  )
  const fuelResult = useMemo(
    () =>
      calculateFuelSurchargeSavings({
        monthlyFuelSpendInr: fuelSpend,
        avgTransactionInr: fuelAvg,
        minEligibleTxnInr: 400,
        maxEligibleTxnInr: 4000,
        monthlyWaiverCapInr: fuelCap,
      }),
    [fuelSpend, fuelAvg, fuelCap],
  )
  const optResult = useMemo(
    () => optimizeMultiCardSpend(creditCards.filter((c) => optIds.includes(c.id)), spend),
    [creditCards, optIds, spend],
  )

  return (
    <section id="calculators" className="section financial-lab" aria-labelledby="calc-title">
      <div className="container">
        <div className="lab-intro">
          <div>
            <p className="eyebrow">Phase 17 · Deterministic Financial Calculator Centre</p>
            <h2 className="section-title" id="calc-title">Nine INR calculators.<br />Zero guesswork.</h2>
          </div>
          <p>Every calculation uses deterministic Indian financial math including 18% GST on bank fees, interest, forex markups, and verified monthly caps.</p>
        </div>

        <div className="calc-tabs" role="tablist" aria-label="Financial calculators">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              className="calc-tab-btn"
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="calc-panel" role="tabpanel">
          {activeTab === 'cashback' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field">
                  <span>Select Indian card</span>
                  <select value={simCardId} onChange={(e) => setSimCardId(e.target.value)}>
                    {creditCards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                {(
                  [
                    ['onlineShopping', 'Online shopping (₹/mo)'],
                    ['diningGroceries', 'Dining & groceries (₹/mo)'],
                    ['utilitiesBills', 'Utilities & bills (₹/mo)'],
                    ['upiMerchants', 'UPI merchant QR (₹/mo)'],
                    ['fuel', 'Fuel (₹/mo)'],
                    ['travelPortal', 'Flights & hotels (₹/mo)'],
                    ['generalOffline', 'General offline retail (₹/mo)'],
                    ['excludedSpend', 'Rent / wallets / govt (₹/mo, excluded)'],
                  ] as const
                ).map(([key, label]) => (
                  <label className="lab-field" key={key}>
                    <span>{label}</span>
                    <input
                      type="number"
                      min={0}
                      max={500000}
                      step={500}
                      value={spend[key]}
                      onChange={(e) => setSpend((s) => ({ ...s, [key]: Math.max(0, Number(e.target.value) || 0) }))}
                    />
                  </label>
                ))}
                {simCard.id === 'hdfc-tata-neu-infinity' && (
                  <label className="lab-field">
                    <span>UPI ID channel (1.5% Tata Neu UPI vs 0.5% other UPI apps)</span>
                    <select value={simUpiChannel} onChange={(e) => setSimUpiChannel(e.target.value as TataNeuUpiChannel)}>
                      <option value="unknown">Not specified (shows 0.5% base assumption)</option>
                      <option value="tata-neu-upi">Tata Neu UPI ID (1.5% up to 500/mo)</option>
                      <option value="third-party-upi">Third-Party UPI App (0.5% up to 500/mo)</option>
                    </select>
                  </label>
                )}
              </div>
              <div className="lab-result" data-network={simCard.network}>
                <p className="lab-result-network">{simCard.network}</p>
                <h3>{simCard.name}</h3>
                <dl>
                  <div><dt>Estimated monthly rewards</dt><dd>{formatINR(simResult.monthlyRewards, true)}</dd></div>
                  <div><dt>Estimated annual rewards</dt><dd>{formatINR(simResult.annualRewards, true)}</dd></div>
                  <div><dt>Effective overall yield</dt><dd>{simResult.effectiveYieldPct}%</dd></div>
                  <div><dt>Excluded spend ignored</dt><dd>{formatINR(simResult.excludedAmount)}/mo</dd></div>
                </dl>
                {simResult.capAppliedNotes.length > 0 && (
                  <ul className="calc-notes-warn">{simResult.capAppliedNotes.map((n) => <li key={n}>{n}</li>)}</ul>
                )}
                <ul className="calc-notes">{simResult.assumptions.map((a) => <li key={a}>{a}</li>)}</ul>
              </div>
            </div>
          )}

          {activeTab === 'net-value' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field">
                  <span>Card</span>
                  <select value={netCardId} onChange={(e) => setNetCardId(e.target.value)}>
                    {creditCards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="lab-field">
                  <span>Annual foreign currency spend (₹)</span>
                  <input type="number" min={0} value={annualForeignSpend} onChange={(e) => setAnnualForeignSpend(Math.max(0, Number(e.target.value) || 0))} />
                </label>
                <label className="lab-field">
                  <span>Annual redemption fees (₹, excl. GST)</span>
                  <input type="number" min={0} value={redemptionFee} onChange={(e) => setRedemptionFee(Math.max(0, Number(e.target.value) || 0))} />
                </label>
                <label className="lab-field">
                  <span>Personal value of lounges / vouchers (₹/yr)</span>
                  <input type="number" min={0} value={perkValue} onChange={(e) => setPerkValue(Math.max(0, Number(e.target.value) || 0))} />
                </label>
                <label className="lab-check">
                  <input type="checkbox" checked={waivedFee} onChange={(e) => setWaivedFee(e.target.checked)} />
                  Annual fee waived via spend milestone
                </label>
              </div>
              <div className="lab-result" data-network={netCard.network}>
                <h3>Annual Net Card Value</h3>
                <dl>
                  <div><dt>Simulated annual rewards</dt><dd>{formatINR(netSim.annualRewards, true)}</dd></div>
                  <div><dt>Annual fee incl. 18% GST</dt><dd>-{formatINR(netResult.effectiveAnnualFeeWithGst, true)}</dd></div>
                  <div><dt>Forex markup ({netCard.foreignTransactionFee ?? 0}% base + 18% GST separately)</dt><dd>-{formatINR(netResult.forexCostWithGst, true)}</dd></div>
                  <div className="lab-net"><dt>Net annual value</dt><dd>{formatINR(netResult.netAnnualValue, true)}</dd></div>
                  <div><dt>Sensitivity (+20% / −20% spend)</dt><dd>{formatINR(netResult.spendPlus20NetValue)} / {formatINR(netResult.spendMinus20NetValue)}</dd></div>
                </dl>
                {netCard.annualFeeWaiverConflictNote && (
                  <p className="disclosure">{netCard.annualFeeWaiverConflictNote}</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'waiver' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field">
                  <span>Card with spend-based fee waiver</span>
                  <select value={waiverCardId} onChange={(e) => setWaiverCardId(e.target.value)}>
                    {creditCards.filter((c) => c.annualFeeWaiverSpend !== null).map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({formatINR(c.annualFeeWaiverSpend)})</option>
                    ))}
                  </select>
                </label>
                <label className="lab-field">
                  <span>Eligible retail spend so far this year (₹)</span>
                  <input type="number" min={0} value={spentSoFar} onChange={(e) => setSpentSoFar(Math.max(0, Number(e.target.value) || 0))} />
                </label>
                <label className="lab-field">
                  <span>Months elapsed in card anniversary year (0–11)</span>
                  <input type="number" min={0} max={11} value={monthsElapsed} onChange={(e) => setMonthsElapsed(Math.min(11, Math.max(0, Number(e.target.value) || 0)))} />
                </label>
              </div>
              <div className="lab-result">
                <h3>Fee Waiver Progress</h3>
                <dl>
                  <div><dt>Waiver threshold</dt><dd>{formatINR(waiverCard.annualFeeWaiverSpend ?? 0)}</dd></div>
                  <div><dt>Remaining eligible spend</dt><dd>{formatINR(waiverResult.remainingSpendInr)}</dd></div>
                  <div><dt>Progress</dt><dd>{waiverResult.progressPct}%</dd></div>
                  <div><dt>Required pace ({waiverResult.monthsRemaining} mo left)</dt><dd>{formatINR(waiverResult.requiredMonthlyPaceInr)}/mo</dd></div>
                </dl>
                <p className="disclosure">{waiverResult.advisoryNote}</p>
                {waiverCard.annualFeeWaiverConflictNote && (
                  <p className="disclosure">{waiverCard.annualFeeWaiverConflictNote}</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'repayment' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field">
                  <span>Outstanding balance (₹)</span>
                  <input type="number" min={0} value={repayBal} onChange={(e) => setRepayBal(Math.max(0, Number(e.target.value) || 0))} />
                </label>
                <label className="lab-field">
                  <span>Monthly finance rate (% — e.g. 3.5%–3.75%)</span>
                  <input type="number" min={0} max={6} step={0.1} value={repayRate} onChange={(e) => setRepayRate(Math.max(0, Number(e.target.value) || 0))} />
                </label>
                <label className="lab-field">
                  <span>Planned monthly repayment (₹)</span>
                  <input type="number" min={0} value={repayPmt} onChange={(e) => setRepayPmt(Math.max(0, Number(e.target.value) || 0))} />
                </label>
              </div>
              <div className="lab-result">
                <h3>Repayment &amp; 18% GST Impact</h3>
                {repayResult.warning && <p className="finder-interest-warning" role="alert">{repayResult.warning}</p>}
                <dl>
                  <div><dt>Month 1 interest + 18% GST</dt><dd>{formatINR(repayResult.firstMonthInterestPlusGst, true)}</dd></div>
                  <div><dt>Months to clear balance</dt><dd>{repayResult.monthsToPayoff ?? 'Never (payment too low)'}</dd></div>
                  <div><dt>Total interest + GST paid</dt><dd>{repayResult.totalInterestAndGstInr === null ? '∞' : formatINR(repayResult.totalInterestAndGstInr, true)}</dd></div>
                  <div className="lab-net"><dt>Total repayment outflow</dt><dd>{repayResult.totalPaidInr === null ? '∞' : formatINR(repayResult.totalPaidInr, true)}</dd></div>
                </dl>
              </div>
            </div>
          )}

          {activeTab === 'emi' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field"><span>Purchase / Loan amount (₹)</span><input type="number" min={0} value={emiPrincipal} onChange={(e) => setEmiPrincipal(Math.max(0, Number(e.target.value) || 0))} /></label>
                <label className="lab-field"><span>Annual interest rate (% p.a., reducing)</span><input type="number" min={0} max={45} step={0.5} value={emiApr} onChange={(e) => setEmiApr(Math.max(0, Number(e.target.value) || 0))} /></label>
                <label className="lab-field"><span>Tenure (months)</span><input type="number" min={1} max={48} value={emiMonths} onChange={(e) => setEmiMonths(Math.max(1, Number(e.target.value) || 1))} /></label>
                <label className="lab-field"><span>Processing fee (₹, excl. 18% GST)</span><input type="number" min={0} value={emiProcFee} onChange={(e) => setEmiProcFee(Math.max(0, Number(e.target.value) || 0))} /></label>
                <label className="lab-check"><input type="checkbox" checked={isNoCost} onChange={(e) => setIsNoCost(e.target.checked)} /> Advertised as “No-Cost EMI”</label>
                {isNoCost && (
                  <label className="lab-field"><span>Foregone upfront instant bank discount (₹)</span><input type="number" min={0} value={foregoneDiscount} onChange={(e) => setForegoneDiscount(Math.max(0, Number(e.target.value) || 0))} /></label>
                )}
              </div>
              <div className="lab-result">
                <h3>True EMI Cost</h3>
                <dl>
                  <div><dt>Monthly EMI (excl. GST)</dt><dd>{formatINR(emiResult.monthlyEmiExclGst, true)}</dd></div>
                  <div><dt>Total interest</dt><dd>{formatINR(emiResult.totalInterestInr, true)}</dd></div>
                  <div><dt>18% GST on interest</dt><dd>{formatINR(emiResult.gstOnInterestInr, true)}</dd></div>
                  <div><dt>Processing fee + 18% GST</dt><dd>{formatINR(emiResult.processingFeeWithGstInr, true)}</dd></div>
                  <div className="lab-net"><dt>Effective extra cost (incl. foregone discount)</dt><dd>{formatINR(emiResult.effectiveExtraCostInr, true)}</dd></div>
                </dl>
                {emiResult.noCostNotice && <p className="disclosure">{emiResult.noCostNotice}</p>}
              </div>
            </div>
          )}

          {activeTab === 'forex' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field">
                  <span>Load verified card forex markup (optional)</span>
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
                <label className="lab-field"><span>International purchase (₹ equivalent)</span><input type="number" min={0} value={fxAmount} onChange={(e) => setFxAmount(Math.max(0, Number(e.target.value) || 0))} /></label>
                <label className="lab-field"><span>Issuer forex markup (%)</span><input type="number" min={0} max={5} step={0.01} value={fxMarkup} onChange={(e) => { setFxCardId('custom'); setFxMarkup(Math.max(0, Number(e.target.value) || 0)) }} /></label>
                <label className="lab-field"><span>Dynamic Currency Conversion (DCC) spread (%)</span><input type="number" min={0} max={10} step={0.5} value={dccMarkup} onChange={(e) => setDccMarkup(Math.max(0, Number(e.target.value) || 0))} /></label>
              </div>
              <div className="lab-result">
                <h3>Forex Markup + 18% GST Comparison</h3>
                <dl>
                  <div><dt>Base issuer markup ({fxMarkup}%)</dt><dd>{formatINR(fxResult.baseMarkupFeeInr, true)}</dd></div>
                  <div><dt>18% GST on forex markup</dt><dd>{formatINR(fxResult.gstOnMarkupInr, true)}</dd></div>
                  <div><dt>Effective markup rate</dt><dd>{fxResult.effectiveMarkupWithGstPct}%</dd></div>
                  <div className="lab-net"><dt>Total extra cost vs 0% forex card</dt><dd>{formatINR(fxResult.totalIssuerForexCostInr, true)}</dd></div>
                  <div><dt>Estimated cost if paying via merchant DCC (INR abroad)</dt><dd>{formatINR(fxResult.dccCostInr, true)}</dd></div>
                </dl>
              </div>
            </div>
          )}

          {activeTab === 'points' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field">
                  <span>Reward programme card</span>
                  <select value={ptsCardId} onChange={(e) => { setPtsCardId(e.target.value); setPtsRedemptionIndex(0) }}>
                    {creditCards.filter((c) => c.redemptionOptions.some((o) => o.valuePerPointInr !== null)).map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>
                <label className="lab-field">
                  <span>Redemption channel</span>
                  <select value={ptsRedemptionIndex} onChange={(e) => setPtsRedemptionIndex(Number(e.target.value))}>
                    {ptsCard.redemptionOptions.map((opt, idx) => (
                      <option key={opt.option} value={idx}>
                        {opt.option} ({opt.valuePerPointInr === null ? 'Varies' : `₹${opt.valuePerPointInr}/pt`})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="lab-field">
                  <span>Points balance</span>
                  <input type="number" min={0} step={500} value={ptsCount} onChange={(e) => setPtsCount(Math.max(0, Number(e.target.value) || 0))} />
                </label>
              </div>
              <div className="lab-result">
                <h3>Verified Redemption Value</h3>
                <dl>
                  <div><dt>Gross value</dt><dd>{formatINR(ptsResult.grossValueInr, true)}</dd></div>
                  <div><dt>Redemption fee (incl. 18% GST)</dt><dd>-{formatINR(ptsResult.redemptionFeeWithGstInr, true)}</dd></div>
                  <div className="lab-net"><dt>Net redemption value</dt><dd>{formatINR(ptsResult.netValueInr, true)}</dd></div>
                  <div><dt>Effective value per point</dt><dd>₹{ptsResult.effectiveValuePerPointInr}</dd></div>
                </dl>
                {chosenOption?.feeNote && <p className="disclosure">{chosenOption.feeNote}</p>}
              </div>
            </div>
          )}

          {activeTab === 'fuel' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <label className="lab-field"><span>Monthly fuel spend (₹)</span><input type="number" min={0} value={fuelSpend} onChange={(e) => setFuelSpend(Math.max(0, Number(e.target.value) || 0))} /></label>
                <label className="lab-field"><span>Average swipe size (₹, eligible ₹400–₹4,000)</span><input type="number" min={0} value={fuelAvg} onChange={(e) => setFuelAvg(Math.max(0, Number(e.target.value) || 0))} /></label>
                <label className="lab-field"><span>Monthly surcharge waiver cap (₹)</span><input type="number" min={0} value={fuelCap} onChange={(e) => setFuelCap(Math.max(0, Number(e.target.value) || 0))} /></label>
              </div>
              <div className="lab-result">
                <h3>Fuel Surcharge Waiver Reality</h3>
                <dl>
                  <div><dt>Gross 1% surcharge</dt><dd>{formatINR(fuelResult.grossSurchargeInr, true)}</dd></div>
                  <div><dt>18% GST on surcharge (not waived)</dt><dd>{formatINR(fuelResult.gstOnSurchargeInr, true)}</dd></div>
                  <div><dt>Waiver credited</dt><dd>-{formatINR(fuelResult.waiverCreditedInr, true)}</dd></div>
                  <div className="lab-net"><dt>Net out-of-pocket surcharge/mo</dt><dd>{formatINR(fuelResult.netOutOfPocketSurchargeInr, true)}</dd></div>
                </dl>
                <p className="disclosure">{fuelResult.note}</p>
              </div>
            </div>
          )}

          {activeTab === 'optimizer' && (
            <div className="calc-grid">
              <div className="calc-inputs">
                <p className="eyebrow">Select 2–4 cards you hold or consider</p>
                <div className="opt-card-checks">
                  {creditCards.slice(0, 14).map((c) => (
                    <label key={c.id} className="lab-check">
                      <input
                        type="checkbox"
                        checked={optIds.includes(c.id)}
                        disabled={!optIds.includes(c.id) && optIds.length >= 4}
                        onChange={(e) => {
                          if (e.target.checked) setOptIds((prev) => [...prev, c.id].slice(0, 4))
                          else if (optIds.length > 1) setOptIds((prev) => prev.filter((id) => id !== c.id))
                        }}
                      />
                      <span>{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="lab-result">
                <h3>Optimal Category Allocation</h3>
                <ul className="opt-allocation-list">
                  {optResult.allocations.map((row) => (
                    <li key={row.categoryLabel}>
                      <span>{row.categoryLabel} ({formatINR(row.monthlySpend)})</span>
                      <strong>{row.bestCardName}</strong>
                      <span>+{formatINR(row.estimatedMonthlyReward)}/mo</span>
                    </li>
                  ))}
                </ul>
                <dl>
                  <div><dt>Combined annual rewards</dt><dd>{formatINR(optResult.totalAnnualReward)}</dd></div>
                  <div><dt>Total annual fees (incl. GST)</dt><dd>-{formatINR(optResult.totalAnnualFeesWithGst)}</dd></div>
                  <div className="lab-net"><dt>Net annual portfolio value</dt><dd>{formatINR(optResult.netAnnualPortfolioValue)}</dd></div>
                  <div><dt>Extra gain vs single best card</dt><dd>+{formatINR(optResult.incrementalGainOverSingleBest)}/yr</dd></div>
                </dl>
                <p className="disclosure">Do not acquire unnecessary cards if complexity or annual fees outweigh the incremental gain.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
