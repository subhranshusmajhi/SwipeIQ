import { useEffect, useMemo, useRef, useState } from 'react'
import { formatFeeWithGst, formatForeignFee, formatForeignFeeWithGst, formatINR, formatISTDate, getVerificationBadge } from '../data/cards'
import { getCardVisualProfile } from '../data/cardVisuals'
import { policyChanges } from '../data/changes'
import type { IndianCard } from '../data/types'
import type { TataNeuUpiChannel } from '../lib/calculators'
import { computeRealValue } from '../lib/realValueEngine'
import { CardArtwork } from '../components/CardArtwork'
import { IssuerIdentity } from '../components/IssuerIdentity'
import { NetworkIdentity } from '../components/NetworkIdentity'
import { RouteLink } from '../components/SiteChrome'
import type { Product3DControls } from '../components/product3DScene'

interface CardDetailPageProps {
  card: IndianCard
  compareIds: readonly string[]
  savedIds: readonly string[]
  onToggleCompare: (cardId: string) => void
  onToggleSaved: (cardId: string) => void
}

function CardDetail3DPanel({ card, onClose }: { card: IndianCard; onClose: () => void }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<Product3DControls | null>(null)
  const visual = getCardVisualProfile(card)
  const [flipped, setFlipped] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host || typeof window === 'undefined' || !('WebGL2RenderingContext' in window)) return
    let cancelled = false
    void import('../components/product3DScene')
      .then(({ createProduct3DStage }) => {
        if (cancelled) return
        const ctrl = createProduct3DStage(host, card, (active) => {
          if (!cancelled) setReady(active)
        })
        controlsRef.current = ctrl
      })
      .catch(() => {
        if (!cancelled) setReady(false)
      })
    return () => {
      cancelled = true
      controlsRef.current?.dispose()
      controlsRef.current = null
    }
  }, [card])

  useEffect(() => {
    controlsRef.current?.setFlipped(flipped)
  }, [flipped])

  return (
    <div className="sq-hero-3d-frame" style={{ marginTop: 20 }}>
      <div className="sq-hero-3d-row" style={{ marginBottom: 10 }}>
        <div>
          <strong style={{ fontSize: 15 }}>
            Interactive 3D Product Model — {card.name} ({visual.orientation})
          </strong>
          <div style={{ fontSize: 12, color: '#cbd5e1' }}>
            Drag to rotate · {visual.appearanceSummary} · Physical-inspired {visual.material} finish (non-PAN illustrative model)
          </div>
        </div>
        <button type="button" className="sq-chip-btn" onClick={onClose}>
          Close 3D view
        </button>
      </div>
      <div
        className="sq-hero-3d-stage"
        style={{ position: 'relative' }}
        role="region"
        aria-label={`Interactive 3D hardware view for ${card.name}`}
      >
        <div ref={hostRef} style={{ width: '100%', height: '100%' }} />
        {!ready && (
          <div style={{ position: 'absolute', inset: 0, padding: 24, color: '#cbd5e1', fontSize: 14 }}>
            Loading WebGL2 3D hardware preview… Use standard product view above if WebGL2 is unavailable.
          </div>
        )}
      </div>
      <div className="sq-hero-3d-dock">
        <div className="sq-hero-3d-row">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="sq-chip-btn"
              aria-pressed={flipped}
              onClick={() => setFlipped((f) => !f)}
            >
              {flipped ? 'Show front' : 'Flip back'}
            </button>
            <button type="button" className="sq-chip-btn" onClick={() => controlsRef.current?.rotate(-1)}>
              Rotate left
            </button>
            <button type="button" className="sq-chip-btn" onClick={() => controlsRef.current?.rotate(1)}>
              Rotate right
            </button>
            <button type="button" className="sq-chip-btn" onClick={() => controlsRef.current?.zoom(1)}>
              Zoom in
            </button>
            <button type="button" className="sq-chip-btn" onClick={() => controlsRef.current?.zoom(-1)}>
              Zoom out
            </button>
            <button type="button" className="sq-chip-btn" onClick={() => controlsRef.current?.reset()}>
              Reset angle
            </button>
          </div>
          <span style={{ fontSize: 12, color: '#94a3b8' }}>Zero PAN/CVV data · GPU-adaptive</span>
        </div>
      </div>
    </div>
  )
}

export function CardDetailPage({
  card,
  compareIds,
  savedIds,
  onToggleCompare,
  onToggleSaved,
}: CardDetailPageProps) {
  const [show3D, setShow3D] = useState(false)
  const [monthlyOnline, setMonthlyOnline] = useState(18000)
  const [monthlyDiningGrocery, setMonthlyDiningGrocery] = useState(8000)
  const [monthlyTravel, setMonthlyTravel] = useState(6000)
  const [monthlyUpi, setMonthlyUpi] = useState(6000)
  const [monthlyFuel, setMonthlyFuel] = useState(3000)
  const [monthlyUtilities, setMonthlyUtilities] = useState(4000)
  const [monthlyOther, setMonthlyOther] = useState(5000)
  const [monthlyForeign, setMonthlyForeign] = useState(0)
  const [upiChannel, setUpiChannel] = useState<TataNeuUpiChannel>('unknown')

  const inCompare = compareIds.includes(card.id)
  const isSaved = savedIds.includes(card.id)
  const badge = getVerificationBadge(card)
  const relatedChanges = useMemo(
    () => policyChanges.filter((ch) => ch.cardIds.includes(card.id)),
    [card.id],
  )

  const valueReport = useMemo(
    () =>
      computeRealValue(card, {
        monthlySpend: {
          onlineShopping: monthlyOnline,
          diningGroceries: monthlyDiningGrocery,
          utilitiesBills: monthlyUtilities,
          upiMerchants: monthlyUpi,
          fuel: monthlyFuel,
          travelPortal: monthlyTravel,
          generalOffline: monthlyOther,
          excludedSpend: 0,
          upiChannel,
        },
        annualForeignSpendInr: monthlyForeign * 12,
      }),
    [
      card,
      monthlyOnline,
      monthlyDiningGrocery,
      monthlyTravel,
      monthlyUpi,
      monthlyFuel,
      monthlyUtilities,
      monthlyOther,
      monthlyForeign,
      upiChannel,
    ],
  )

  const catches: string[] = [...card.keyCatches]
  if (card.verificationStatus !== 'verified' && card.verificationNote) {
    catches.push(card.verificationNote)
  }

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '28px 64px' }}>
      <nav aria-label="Breadcrumb" style={{ fontSize: 13, marginBottom: 14, color: 'var(--muted)' }}>
        <RouteLink to="/">Home</RouteLink> {' / '}
        <RouteLink to="/cards">Directory</RouteLink> {' / '}
        <span style={{ color: 'var(--text)', fontWeight: 600 }}>
          {card.name}
        </span>
      </nav>

      {/* OPENING SUMMARY */}
      <section className="sq-detail-hero" aria-labelledby="card-detail-title">
        <div>
          <CardArtwork card={card} size="detail" />
          <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
            <button
              type="button"
              className="sq-btn sq-btn--secondary"
              aria-pressed={show3D}
              onClick={() => setShow3D((s) => !s)}
            >
              {show3D ? 'Hide 3D card inspector' : 'Inspect in 3D'}
            </button>
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
            <span className="sq-pill sq-pill--cobalt">{card.productCategory.toUpperCase()}</span>
            <span className="sq-pill sq-pill--slate"><NetworkIdentity network={card.network} /></span>
            {card.rupayUpiSupport && <span className="sq-pill sq-pill--emerald">RuPay UPI Ready</span>}
            <span className={`sq-pill sq-pill--${badge.tone}`}>
              {badge.label}
            </span>
          </div>

          <h1 id="card-detail-title" className="sq-h2" style={{ marginBottom: 8 }}>
            {card.name}
          </h1>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px 14px', marginBottom: 10 }}>
            <IssuerIdentity card={card} />
            <span className="sq-muted" style={{ fontSize: 13 }}>
              Last checked <time dateTime={card.lastChecked ?? card.lastVerified}>{formatISTDate(card.lastChecked ?? card.lastVerified)}</time>
              {' · '}{badge.label}: <time dateTime={card.lastVerified}>{formatISTDate(card.lastVerified)}</time>
              {relatedChanges[0] ? ` · Latest change effective ${formatISTDate(relatedChanges[0].effectiveDate)}` : ''}
            </span>
          </div>
          <p style={{ margin: '0 0 14px', fontSize: 16 }}>{card.rewardsSummary}</p>

          <div className="sq-detail-kpis">
            <div className="sq-kpi">
              <span>Joining Fee (incl. GST)</span>
              <strong>{formatFeeWithGst(card.joiningFee, card.gstApplicable)}</strong>
            </div>
            <div className="sq-kpi">
              <span>Annual Fee (incl. GST)</span>
              <strong>{formatFeeWithGst(card.annualFee, card.gstApplicable)}</strong>
            </div>
            <div className="sq-kpi">
              <span>Forex Markup (+18% GST separately)</span>
              <strong>{formatForeignFeeWithGst(card.foreignTransactionFee)}</strong>
            </div>
            <div className="sq-kpi">
              <span>Base Reward Rate</span>
              <strong>{card.baseRewardRatePct !== null ? `${card.baseRewardRatePct}%` : 'Not disclosed'}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button
              type="button"
              className="sq-btn"
              aria-pressed={inCompare}
              onClick={() => onToggleCompare(card.id)}
            >
              {inCompare ? 'Added to Compare' : 'Add to Compare'}
            </button>
            <button
              type="button"
              className="sq-btn sq-btn--secondary"
              aria-pressed={isSaved}
              onClick={() => onToggleSaved(card.id)}
            >
              {isSaved ? 'Saved in My Wallet' : 'Save to My Wallet'}
            </button>
            <a
              className="sq-btn sq-btn--secondary"
              href={card.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Official Application Page for ${card.name} (opens in a new tab)`}
            >
              Official Application Page ↗
            </a>
          </div>

          {catches.length > 0 && (
            <div className="sq-catch-box" style={{ marginTop: 16 }}>
              <strong>Important Restrictions &amp; Catches</strong>
              <ul>
                {catches.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {show3D && <CardDetail3DPanel card={card} onClose={() => setShow3D(false)} />}

      {/* SECTION NAVIGATION */}
      <nav className="sq-detail-nav" aria-label="Card specification sections">
        <a href="#sec-overview">1. Overview</a>
        <a href="#sec-fees">2. Fees &amp; Charges</a>
        <a href="#sec-rewards">3. Rewards</a>
        <a href="#sec-caps">4. Caps &amp; Exclusions</a>
        <a href="#sec-lounge">5. Travel &amp; Lounge</a>
        <a href="#sec-upi">6. UPI</a>
        <a href="#sec-eligibility">7. Eligibility</a>
        <a href="#sec-calculate">8. Calculate Value</a>
        <a href="#sec-changes">9. Product Changes</a>
        <a href="#sec-documents">10. Official Documents</a>
      </nav>

      {/* 1. OVERVIEW */}
      <section id="sec-overview" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          1. Overview &amp; Positioning
        </h2>
        <p className="sq-muted" style={{ margin: '6px 0 12px', fontSize: 15 }}>
          {card.comparisonPerk}
        </p>
        <div className="sq-dir-grid">
          <div style={{ padding: 14, borderRadius: 8, background: 'var(--emerald-soft)', border: '1px solid #a7f3d0' }}>
            <strong style={{ color: '#065f46' }}>Key Advantages</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '1.15em', fontSize: 14 }}>
              {card.advantages.map((adv) => (
                <li key={adv}>{adv}</li>
              ))}
            </ul>
          </div>
          <div style={{ padding: 14, borderRadius: 8, background: 'var(--orange-soft)', border: '1px solid #fed7aa' }}>
            <strong style={{ color: '#9a3412' }}>Key Disadvantages / Trade-offs</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '1.15em', fontSize: 14 }}>
              {card.disadvantages.map((dis) => (
                <li key={dis}>{dis}</li>
              ))}
            </ul>
          </div>
        </div>
        <div style={{ marginTop: 14 }}>
          <strong>Verified Benefits</strong>
          <ul style={{ margin: '8px 0 0', paddingLeft: '1.2em' }}>
            {card.benefits.map((b) => (
              <li key={b} style={{ marginBottom: 4 }}>
                {b}
              </li>
            ))}
          </ul>
        </div>
        {card.productCategory !== 'credit' && card.productCategory !== 'charge' && (
          <p className="sq-muted" style={{ marginTop: 12, fontSize: 13 }}>
            Product distinction: This is a <strong>{card.productCategory}</strong> instrument—it does not extend revolving
            unsecured credit like a standard credit card. Do not compare revolving credit limits directly with account-linked
            or prepaid balances.
          </p>
        )}
      </section>

      {/* 2. FEES AND CHARGES */}
      <section id="sec-fees" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          2. Fees and Charges (Pre-GST &amp; +18% GST)
        </h2>
        <div className="sq-spec-table-wrap" style={{ marginTop: 12 }}>
          <table className="sq-spec-table">
            <tbody>
              <tr>
                <th scope="row">Joining Fee</th>
                <td>{formatFeeWithGst(card.joiningFee, card.gstApplicable)}</td>
              </tr>
              <tr>
                <th scope="row">Renewal / Annual Fee</th>
                <td>{formatFeeWithGst(card.annualFee, card.gstApplicable)}</td>
              </tr>
              <tr>
                <th scope="row">Renewal Waiver Rule</th>
                <td>
                  {card.annualFeeWaiver}
                  {card.annualFeeWaiverConflictNote && (
                    <div className="sq-catch-box" style={{ marginTop: 8 }}>
                      <strong>Flagged Official Source Conflict:</strong> {card.annualFeeWaiverConflictNote}
                    </div>
                  )}
                </td>
              </tr>
              <tr>
                <th scope="row">Add-on Card Fee</th>
                <td>{card.addOnCardFee}</td>
              </tr>
              <tr>
                <th scope="row">Monthly / Annual Finance Charge</th>
                <td>
                  {card.monthlyFinanceCharge !== null ? `${card.monthlyFinanceCharge}% / month` : 'Not disclosed'}
                  {card.annualizedFinanceCharge !== null ? ` (${card.annualizedFinanceCharge}% p.a.)` : ''}
                  {card.gstApplicable ? ' · 18% GST applies on billed interest' : ''}
                </td>
              </tr>
              <tr>
                <th scope="row">Interest-Free Grace Period</th>
                <td>{card.interestFreePeriodDays}</td>
              </tr>
              <tr>
                <th scope="row">Foreign Currency Markup</th>
                <td>
                  {formatForeignFee(card.foreignTransactionFee)}
                  {card.foreignTransactionFee && card.foreignTransactionFee > 0
                    ? ` (effective ${(card.foreignTransactionFee * 1.18).toFixed(2)}% with 18% GST on markup)`
                    : ''}
                </td>
              </tr>
              <tr>
                <th scope="row">Late Payment Charges</th>
                <td>{card.latePaymentCharges}</td>
              </tr>
              <tr>
                <th scope="row">Cash Advance Fee</th>
                <td>{card.cashAdvanceFee}</td>
              </tr>
              <tr>
                <th scope="row">Over-Limit Fee</th>
                <td>{card.overLimitFee}</td>
              </tr>
              <tr>
                <th scope="row">EMI Processing Fee</th>
                <td>{card.emiProcessingFee}</td>
              </tr>
              <tr>
                <th scope="row">Card Replacement Fee</th>
                <td>{card.replacementFee}</td>
              </tr>
              {card.feeNote && (
                <tr>
                  <th scope="row">Disclosure Note</th>
                  <td>{card.feeNote}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. REWARDS */}
      <section id="sec-rewards" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          3. Rewards &amp; Redemption Valuation
        </h2>
        <p className="sq-muted" style={{ margin: '4px 0 12px', fontSize: 14 }}>
          Reward currency: <strong>{card.rewardPointName ?? card.rewardStyle}</strong> · Base earn rate:{' '}
          <strong>{card.baseRewardRatePct !== null ? `${card.baseRewardRatePct}%` : 'Not disclosed'}</strong>
        </p>

        <h3 style={{ fontSize: 16, marginBottom: 8 }}>Category &amp; Merchant Earn Schedule</h3>
        <div className="sq-spec-table-wrap">
          <table className="sq-spec-table">
            <thead>
              <tr>
                <th>Spend Category / Partner</th>
                <th>Published Rate</th>
                <th>Monthly / Quarterly Cap</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {card.acceleratedRewards.map((tier) => (
                <tr key={tier.category}>
                  <td>{tier.category}</td>
                  <td>
                    <strong>{tier.rateText}</strong> ({tier.effectiveRatePct}%)
                  </td>
                  <td>
                    {tier.quarterlyCapInr !== null && tier.quarterlyCapInr !== undefined
                      ? `${formatINR(tier.quarterlyCapInr)} / statement qtr`
                      : tier.monthlyCapInr !== null && tier.monthlyCapInr !== undefined
                        ? `${formatINR(tier.monthlyCapInr)} / month`
                        : 'No INR cap published'}
                  </td>
                  <td>{tier.notes ?? 'See MITC terms'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 style={{ fontSize: 16, margin: '18px 0 8px' }}>Verified Redemption Options</h3>
        <div className="sq-spec-table-wrap">
          <table className="sq-spec-table">
            <thead>
              <tr>
                <th>Redemption Channel</th>
                <th>INR Value per Point</th>
                <th>Constraints / Fee Notes</th>
              </tr>
            </thead>
            <tbody>
              {card.redemptionOptions.map((opt) => (
                <tr key={opt.option}>
                  <td>{opt.option}</td>
                  <td>
                    <strong>{formatINR(opt.valuePerPointInr, true)}</strong>
                  </td>
                  <td>{opt.feeNote ?? 'Check issuer MITC fee schedule'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ marginTop: 10, fontSize: 13 }} className="sq-muted">
          Expiry: {card.rewardExpiration} · Minimum Txn Rule: {card.minTransactionRequirement}
        </p>
      </section>

      {/* 4. REWARD CAPS AND EXCLUSIONS */}
      <section id="sec-caps" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          4. Reward Caps &amp; Excluded Spend Categories
        </h2>
        <div className="sq-dir-grid" style={{ marginTop: 10, marginBottom: 12 }}>
          <div className="sq-kpi">
            <span>Monthly Reward Cap</span>
            <strong style={{ fontSize: 14 }}>{card.monthlyRewardCap}</strong>
          </div>
          <div className="sq-kpi">
            <span>Annual Reward Cap</span>
            <strong style={{ fontSize: 14 }}>{card.annualRewardCap}</strong>
          </div>
        </div>
        <p className="sq-muted" style={{ margin: '4px 0 10px', fontSize: 14 }}>
          Transactions under excluded Merchant Category Codes (MCCs) earn 0% rewards and frequently do not count toward annual fee
          waivers or milestone benefits.
        </p>
        <ul style={{ margin: 0, paddingLeft: '1.2em' }}>
          {card.excludedCategories.map((ex) => (
            <li key={ex} style={{ marginBottom: 4 }}>
              {ex}
            </li>
          ))}
        </ul>
      </section>

      {/* 5. TRAVEL AND LOUNGE */}
      <section id="sec-lounge" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          5. Travel, Airport Lounge &amp; Fuel Terms
        </h2>
        <div className="sq-spec-table-wrap" style={{ marginTop: 10 }}>
          <table className="sq-spec-table">
            <tbody>
              <tr>
                <th scope="row">Travel Suitability</th>
                <td>{card.travelSuitability}</td>
              </tr>
              <tr>
                <th scope="row">Domestic Airport Lounge</th>
                <td>
                  <strong>
                    {card.domesticAirportLounge.visitsPerYear !== null
                      ? `${card.domesticAirportLounge.visitsPerYear} visits/year`
                      : 'No complimentary visits / See notes'}
                  </strong>
                  {card.domesticAirportLounge.visitsPerQuarter
                    ? ` (${card.domesticAirportLounge.visitsPerQuarter}/quarter)`
                    : ''}
                  {' · '}Programme: {card.domesticAirportLounge.programme}
                  {card.domesticAirportLounge.spendCondition !== 'None'
                    ? ` · Spend condition: ${card.domesticAirportLounge.spendCondition}`
                    : ''}
                  <div className="sq-muted" style={{ fontSize: 13, marginTop: 4 }}>
                    {card.domesticAirportLounge.notes}
                  </div>
                </td>
              </tr>
              <tr>
                <th scope="row">International Airport Lounge</th>
                <td>
                  <strong>
                    {card.internationalAirportLounge.visitsPerYear !== null
                      ? `${card.internationalAirportLounge.visitsPerYear} visits/year`
                      : 'None / Not included'}
                  </strong>
                  {' · '}Programme: {card.internationalAirportLounge.programme} · Guest access:{' '}
                  {card.internationalAirportLounge.guestAccess}
                  <div className="sq-muted" style={{ fontSize: 13, marginTop: 4 }}>
                    {card.internationalAirportLounge.notes}
                  </div>
                </td>
              </tr>
              <tr>
                <th scope="row">Railway Lounge</th>
                <td>{card.railwayLounge}</td>
              </tr>
              <tr>
                <th scope="row">Fuel Surcharge Waiver</th>
                <td>{card.fuelSurchargeWaiver}</td>
              </tr>
              <tr>
                <th scope="row">Milestone / Welcome / Renewal</th>
                <td>
                  {card.milestoneRewards} · Welcome: {card.welcomeBenefits} · Renewal: {card.renewalBenefits}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 6. UPI */}
      <section id="sec-upi" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          6. UPI Linking &amp; Scan-and-Pay Support
        </h2>
        <p style={{ margin: '8px 0 6px' }}>
          <strong>Status:</strong>{' '}
          {card.rupayUpiSupport ? 'Supports UPI linking & merchant P2M QR payments' : 'Not eligible for Credit Card on UPI linking'}
        </p>
        <div className="sq-spec-table-wrap" style={{ marginTop: 10 }}>
          <table className="sq-spec-table">
            <tbody>
              <tr>
                <th scope="row">Eligible UPI Apps</th>
                <td>{card.upiEligibleApps}</td>
              </tr>
              <tr>
                <th scope="row">Merchant Eligibility</th>
                <td>{card.upiMerchantEligibility}</td>
              </tr>
              <tr>
                <th scope="row">UPI Reward Rules</th>
                <td>{card.upiRewardRules}</td>
              </tr>
              <tr>
                <th scope="row">UPI Limits &amp; Fees</th>
                <td>{card.upiLimitsAndFees}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 7. ELIGIBILITY */}
      <section id="sec-eligibility" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          7. Eligibility &amp; Documentation Requirements
        </h2>
        <div className="sq-spec-table-wrap" style={{ marginTop: 10 }}>
          <table className="sq-spec-table">
            <tbody>
              <tr>
                <th scope="row">Age Criteria</th>
                <td>{card.minAge}</td>
              </tr>
              <tr>
                <th scope="row">Income / Turnover Requirement</th>
                <td>{card.incomeRequirement}</td>
              </tr>
              <tr>
                <th scope="row">Employment Profile</th>
                <td>{card.employmentConditions}</td>
              </tr>
              <tr>
                <th scope="row">Fixed Deposit Requirement</th>
                <td>{card.fdRequirement}</td>
              </tr>
              <tr>
                <th scope="row">Banking Relationship</th>
                <td>{card.bankingRelationship}</td>
              </tr>
              <tr>
                <th scope="row">Geographic Coverage</th>
                <td>{card.geographicRestrictions}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="sq-muted" style={{ margin: '10px 0 0', fontSize: 13 }}>
          Notice: SwipeIQ does not claim unverified approval odds, collect PAN/Aadhaar, or publish guessed CIBIL score cutoffs. Final
          underwriting depends strictly on the regulated issuer&apos;s internal risk policies.
        </p>
      </section>

      {/* 8. CALCULATE VALUE */}
      <section id="sec-calculate" className="sq-panel sq-panel--tint" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          8. Calculate Your Real Net Annual Value
        </h2>
        <p className="sq-muted" style={{ margin: '4px 0 16px', fontSize: 14 }}>
          Powered by SwipeIQ&apos;s Real Value Engine: deducts 18% GST on joining/renewal fees, redemption fees, foreign markup +
          GST, and respects published monthly reward caps and exclusions.
        </p>

        <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
          <label className="sq-field">
            Online shopping / mo (₹)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyOnline}
              onChange={(e) => setMonthlyOnline(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="sq-field">
            Dining &amp; groceries / mo (₹)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyDiningGrocery}
              onChange={(e) => setMonthlyDiningGrocery(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="sq-field">
            Travel &amp; hotels / mo (₹)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyTravel}
              onChange={(e) => setMonthlyTravel(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="sq-field">
            UPI merchant QR / mo (₹)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyUpi}
              onChange={(e) => setMonthlyUpi(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="sq-field">
            Utilities &amp; bills / mo (₹)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyUtilities}
              onChange={(e) => setMonthlyUtilities(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="sq-field">
            Fuel / mo (₹)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyFuel}
              onChange={(e) => setMonthlyFuel(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="sq-field">
            Other retail / mo (₹)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyOther}
              onChange={(e) => setMonthlyOther(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label className="sq-field">
            Forex spend / mo (₹ eq.)
            <input
              type="number"
              min={0}
              step={500}
              value={monthlyForeign}
              onChange={(e) => setMonthlyForeign(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          {card.id === 'hdfc-tata-neu-infinity' && (
            <label className="sq-field" style={{ gridColumn: '1 / -1' }}>
              UPI Channel (affects rate: 1.5% Tata Neu UPI ID vs 0.5% other UPI apps)
              <select value={upiChannel} onChange={(e) => setUpiChannel(e.target.value as TataNeuUpiChannel)}>
                <option value="unknown">Not specified (models conservative 0.5% base UPI assumption)</option>
                <option value="tata-neu-upi">Tata Neu UPI ID (1.5% NeuCoins, 500/mo cap)</option>
                <option value="third-party-upi">Third-Party UPI App — GPay, PhonePe, CRED (0.5%, 500/mo cap)</option>
              </select>
            </label>
          )}
        </div>

        <div className="sq-detail-kpis">
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Gross Annual Rewards</span>
            <strong>{formatINR(valueReport.grossAnnualRewardsInr)}</strong>
          </div>
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Year 1 Net Value (after joining fee+GST)</span>
            <strong style={{ color: valueReport.firstYearNetValueInr >= 0 ? 'var(--emerald)' : 'var(--orange)' }}>
              {formatINR(valueReport.firstYearNetValueInr)}
            </strong>
          </div>
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Year 2+ Net Value ({valueReport.subsequentYearFeeWaived ? 'Fee waived' : 'Fee + GST'})</span>
            <strong style={{ color: valueReport.subsequentYearNetValueInr >= 0 ? 'var(--emerald)' : 'var(--orange)' }}>
              {formatINR(valueReport.subsequentYearNetValueInr)}
            </strong>
          </div>
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Effective Year 2+ Return Rate</span>
            <strong>{valueReport.effectiveRewardRatePct}%</strong>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 6, fontSize: 14 }}>
          <strong>How this number was calculated:</strong>
          <ul style={{ margin: 0, paddingLeft: '1.2em' }}>
            {valueReport.stepByStepLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {valueReport.assumptions.length > 0 && (
            <ul style={{ margin: '4px 0 0', paddingLeft: '1.2em', fontSize: 13 }} className="sq-muted">
              {valueReport.assumptions.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
          {valueReport.incompleteDataWarning && (
            <div className="sq-catch-box">{valueReport.incompleteDataWarning}</div>
          )}
        </div>
      </section>

      {/* 9. PRODUCT CHANGES */}
      <section id="sec-changes" className="sq-panel" style={{ marginBottom: 18 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          9. Verified Product &amp; Policy Change History
        </h2>
        {relatedChanges.length === 0 ? (
          <p className="sq-muted" style={{ marginTop: 8 }}>
            No tracked devaluation or positive policy revision is currently logged for this specific card since our last MITC audit.
            See the full <RouteLink to="/changes">Card Change Radar</RouteLink> for issuer-wide updates.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
            {relatedChanges.map((change) => (
              <article key={change.id} style={{ padding: 14, borderRadius: 8, border: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                  <span className={`sq-pill ${change.impact === 'negative' ? 'sq-pill--orange' : 'sq-pill--emerald'}`}>
                    {change.impact.toUpperCase()}
                  </span>
                  <span className="sq-muted" style={{ fontSize: 13 }}>
                    Effective {formatISTDate(change.effectiveDate)} · Verified {formatISTDate(change.verifiedDate)}
                  </span>
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: 17 }}>{change.title}</h3>
                <p style={{ margin: '0 0 8px', fontSize: 14 }}>{change.summary}</p>
                <a href={change.sourceUrl} target="_blank" rel="noopener noreferrer">
                  {change.sourceLabel} ↗
                </a>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 10. OFFICIAL DOCUMENTS */}
      <section id="sec-documents" className="sq-panel">
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          10. Official Issuer Documents &amp; Source Audit
        </h2>
        <div className="sq-spec-table-wrap" style={{ marginTop: 12 }}>
          <table className="sq-spec-table">
            <tbody>
              <tr>
                <th scope="row">Official Product Page</th>
                <td>
                  <a href={card.officialProductUrl} target="_blank" rel="noopener noreferrer">
                    {card.officialProductUrl} ↗
                  </a>
                </td>
              </tr>
              <tr>
                <th scope="row">Official MITC / Terms Schedule</th>
                <td>
                  <a href={card.mitcUrl ?? card.officialProductUrl} target="_blank" rel="noopener noreferrer">
                    {card.mitcUrl ?? `${card.officialProductUrl} (via official product page)`} ↗
                  </a>
                </td>
              </tr>
              {card.rewardsTermsUrl && card.rewardsTermsUrl !== card.officialProductUrl && card.rewardsTermsUrl !== card.mitcUrl && (
                <tr>
                  <th scope="row">Official Rewards Terms &amp; Conditions</th>
                  <td>
                    <a href={card.rewardsTermsUrl} target="_blank" rel="noopener noreferrer">
                      {card.rewardsTermsUrl} ↗
                    </a>
                  </td>
                </tr>
              )}
              <tr>
                <th scope="row">Official Application Link</th>
                <td>
                  <a href={card.applicationUrl} target="_blank" rel="noopener noreferrer">
                    {card.applicationUrl} ↗
                  </a>
                </td>
              </tr>
              <tr>
                <th scope="row">Verification Status</th>
                <td>
                  {card.verificationStatus} ({card.documentStatus}) — {card.verificationNote ?? 'Verified on official issuer portal'}
                </td>
              </tr>
              <tr>
                <th scope="row">Spot an outdated term?</th>
                <td>
                  <RouteLink to="/data-correction">Submit a verified Data Correction report</RouteLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
