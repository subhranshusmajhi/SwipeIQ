import { useEffect, useMemo, useState } from 'react'
import { cards, formatFeeWithGst, formatForeignFeeWithGst, formatINR, formatISTDate, getVerificationBadge } from '../data/cards'
import type { TataNeuUpiChannel } from '../lib/calculators'
import { computeRealValue } from '../lib/realValueEngine'
import { CardArtwork } from '../components/CardArtwork'
import { IssuerIdentity } from '../components/IssuerIdentity'
import { NetworkIdentity } from '../components/NetworkIdentity'
import { RouteLink } from '../components/SiteChrome'

interface ComparePageProps {
  compareIds: readonly string[]
  onSetCompareIds: (ids: string[]) => void
  onSaveComparison: (cardIds: string[]) => void
}

const presets: ReadonlyArray<{ label: string; ids: string[] }> = [
  { label: 'Online Cashback Showdown', ids: ['sbi-cashback', 'hdfc-millennia', 'icici-amazon-pay', 'hdfc-swiggy'] },
  { label: 'Zero-Forex Travel Matchup', ids: ['federal-scapia', 'au-ixigo', 'idfc-first-wealth', 'axis-atlas'] },
  { label: 'RuPay Credit on UPI', ids: ['hdfc-tata-neu-infinity', 'icici-coral-rupay', 'yes-klick-rupay', 'sbi-simplysave-rupay'] },
  { label: 'Business & Commercial', ids: ['hdfc-bizfirst', 'hdfc-bizpower', 'sc-smart', 'amex-gold-charge'] },
]

export function ComparePage({ compareIds, onSetCompareIds, onSaveComparison }: ComparePageProps) {
  const [monthlyOnline, setMonthlyOnline] = useState(15000)
  const [monthlyDiningGrocery, setMonthlyDiningGrocery] = useState(8000)
  const [monthlyUpi, setMonthlyUpi] = useState(6000)
  const [monthlyTravel, setMonthlyTravel] = useState(6000)
  const [annualForex, setAnnualForex] = useState(30000)
  const [upiChannel, setUpiChannel] = useState<TataNeuUpiChannel>('unknown')
  const [copiedUrl, setCopiedUrl] = useState(false)

  useEffect(() => {
    try {
      const cmpParam = new URLSearchParams(window.location.search).get('cmp')
      if (cmpParam) {
        const parsed = cmpParam
          .split(',')
          .map((s) => s.trim())
          .filter((id) => cards.some((c) => c.id === id))
          .slice(0, 4)
        if (parsed.length >= 2) onSetCompareIds(parsed)
      }
    } catch {
      // Ignore invalid query strings
    }
  }, [onSetCompareIds])

  const selectedCards = useMemo(() => {
    const resolved = compareIds
      .map((id) => cards.find((c) => c.id === id))
      .filter((c): c is (typeof cards)[number] => Boolean(c))
      .slice(0, 4)
    return resolved.length >= 2 ? resolved : cards.slice(0, 3)
  }, [compareIds])

  const reports = useMemo(
    () =>
      selectedCards.map((card) => ({
        card,
        value: computeRealValue(card, {
          monthlySpend: {
            onlineShopping: monthlyOnline,
            diningGroceries: monthlyDiningGrocery,
            utilitiesBills: 4000,
            upiMerchants: monthlyUpi,
            fuel: 2000,
            travelPortal: monthlyTravel,
            generalOffline: 4000,
            excludedSpend: 0,
            upiChannel,
          },
          annualForeignSpendInr: annualForex,
        }),
      })),
    [selectedCards, monthlyOnline, monthlyDiningGrocery, monthlyUpi, monthlyTravel, annualForex, upiChannel],
  )

  const handleSlotChange = (index: number, newId: string) => {
    const next = [...selectedCards.map((c) => c.id)]
    next[index] = newId
    const deduped = [...new Set(next)].slice(0, 4)
    onSetCompareIds(deduped)
  }

  const categoriesPresent = new Set(selectedCards.map((c) => c.productCategory))
  const mixedCategories = categoriesPresent.size > 1 && categoriesPresent.has('debit')

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Side-by-Side Comparison Arena (Up to 4 Cards)</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Compare Real Net Value, Fees + GST &amp; Trade-Offs.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '72ch', marginBottom: 20 }}>
        No single card wins for every Indian spender. Inspect Year-1 vs Year-2+ net INR returns, spend-gated lounges, GST-inclusive
        fees, and exclusions side by side—or share your matrix URL.
      </p>

      {/* PRESETS & ACTIONS */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 }}>
        {presets.map((p) => (
          <button key={p.label} type="button" className="sq-btn sq-btn--secondary" onClick={() => onSetCompareIds(p.ids)}>
            {p.label}
          </button>
        ))}
        <button
          type="button"
          className="sq-btn"
          onClick={() => {
            const shareUrl = `${window.location.origin}/compare?cmp=${encodeURIComponent(selectedCards.map((c) => c.id).join(','))}`
            void navigator.clipboard?.writeText(shareUrl)
            onSaveComparison(selectedCards.map((c) => c.id))
            setCopiedUrl(true)
            setTimeout(() => setCopiedUrl(false), 2500)
          }}
        >
          {copiedUrl ? 'Copied & Saved URL' : 'Save & Copy Shareable Link'}
        </button>
        <button type="button" className="sq-btn sq-btn--secondary" onClick={() => window.print()}>
          Print Summary
        </button>
      </div>

      {mixedCategories && (
        <div className="sq-catch-box" style={{ marginBottom: 18 }}>
          <strong>Category Hygiene Alert</strong>
          You have selected both Credit/Charge and Debit/Forex products. Account-linked debit balances carry zero revolving credit
          limit or interest liability and should not be judged on the same credit scale.
        </div>
      )}

      {/* CARD SLOT SELECTORS */}
      <section className="sq-filter-bar" aria-label="Choose cards to compare">
        {[0, 1, 2, 3].map((slot) => (
          <label key={slot} className="sq-field">
            Card Slot {slot + 1}
            <select
              value={selectedCards[slot]?.id ?? ''}
              onChange={(e) => {
                if (e.target.value) handleSlotChange(slot, e.target.value)
              }}
            >
              {!selectedCards[slot] && <option value="">+ Add 4th card…</option>}
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.productCategory.toUpperCase()})
                </option>
              ))}
            </select>
          </label>
        ))}
      </section>

      {/* USER SPEND INPUTS */}
      <section className="sq-panel sq-panel--tint" aria-label="Monthly spending assumptions" style={{ marginBottom: 24 }}>
        <strong style={{ fontSize: 14, display: 'block', marginBottom: 10 }}>
          Adjust Monthly Spend Profile to Calculate Live Year-1 &amp; Year-2+ Net Value
        </strong>
        <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', marginBottom: 0 }}>
          <label className="sq-field">
            Online (₹/mo)
            <input type="number" min={0} step={1000} value={monthlyOnline} onChange={(e) => setMonthlyOnline(Math.max(0, Number(e.target.value) || 0))} />
          </label>
          <label className="sq-field">
            Dining &amp; Grocery (₹/mo)
            <input type="number" min={0} step={1000} value={monthlyDiningGrocery} onChange={(e) => setMonthlyDiningGrocery(Math.max(0, Number(e.target.value) || 0))} />
          </label>
          <label className="sq-field">
            RuPay UPI (₹/mo)
            <input type="number" min={0} step={1000} value={monthlyUpi} onChange={(e) => setMonthlyUpi(Math.max(0, Number(e.target.value) || 0))} />
          </label>
          <label className="sq-field">
            Travel (₹/mo)
            <input type="number" min={0} step={1000} value={monthlyTravel} onChange={(e) => setMonthlyTravel(Math.max(0, Number(e.target.value) || 0))} />
          </label>
          <label className="sq-field">
            Annual Forex (₹/yr)
            <input type="number" min={0} step={5000} value={annualForex} onChange={(e) => setAnnualForex(Math.max(0, Number(e.target.value) || 0))} />
          </label>
          <label className="sq-field">
            RuPay UPI Channel
            <select value={upiChannel} onChange={(e) => setUpiChannel(e.target.value as TataNeuUpiChannel)}>
              <option value="unknown">Not specified (0.5% base assumption)</option>
              <option value="tata-neu-upi">Tata Neu UPI ID (1.5% Tata Neu)</option>
              <option value="third-party-upi">Third-Party UPI App (0.5%)</option>
            </select>
          </label>
        </div>
      </section>

      {/* SIDE BY SIDE CARDS OVERVIEW */}
      <div className="sq-spec-table-wrap">
        <table className="sq-spec-table">
          <thead>
            <tr>
              <th>Comparison Metric</th>
              {reports.map(({ card }) => (
                <th key={card.id} style={{ background: '#ffffff', minWidth: 210 }}>
                  <div style={{ marginBottom: 10 }}>
                    <CardArtwork card={card} showBackToggle={false} />
                  </div>
                  <RouteLink to={`/cards/${card.id}`} style={{ fontSize: 16 }}>
                    {card.name}
                  </RouteLink>
                  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 6 }}>
                    <IssuerIdentity card={card} compact />
                    <span className="sq-pill sq-pill--slate" style={{ fontSize: 11 }}>
                      <NetworkIdentity network={card.network} />
                    </span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Product Category</th>
              {reports.map(({ card }) => (
                <td key={card.id}>
                  <span className="sq-pill sq-pill--cobalt">{card.productCategory.toUpperCase()}</span>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Year-1 Net Value (incl. joining fee+GST)</th>
              {reports.map(({ card, value }) => (
                <td key={card.id}>
                  <strong style={{ fontSize: 17, color: value.firstYearNetValueInr >= 0 ? 'var(--emerald)' : 'var(--orange)' }}>
                    {formatINR(value.firstYearNetValueInr)}
                  </strong>
                  <div className="sq-muted" style={{ fontSize: 12 }}>
                    Gross rewards: {formatINR(value.grossAnnualRewardsInr)}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Year-2+ Net Value</th>
              {reports.map(({ card, value }) => (
                <td key={card.id}>
                  <strong style={{ fontSize: 17, color: value.subsequentYearNetValueInr >= 0 ? 'var(--emerald)' : 'var(--orange)' }}>
                    {formatINR(value.subsequentYearNetValueInr)}
                  </strong>
                  <div className="sq-muted" style={{ fontSize: 12 }}>
                    {value.effectiveRewardRatePct}% net yield · {value.subsequentYearFeeWaived ? 'Fee waived' : 'Fee+GST charged'}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Joining &amp; Annual Fee</th>
              {reports.map(({ card }) => (
                <td key={card.id}>
                  Joining: {formatFeeWithGst(card.joiningFee, card.gstApplicable)}
                  <br />
                  Renewal: {formatFeeWithGst(card.annualFee, card.gstApplicable)}
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Annual Fee Waiver Rule</th>
              {reports.map(({ card }) => (
                <td key={card.id}>{card.annualFeeWaiver}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Forex Markup (+18% GST separately)</th>
              {reports.map(({ card }) => (
                <td key={card.id}>{formatForeignFeeWithGst(card.foreignTransactionFee)}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Verification Scope</th>
              {reports.map(({ card }) => {
                const badge = getVerificationBadge(card)
                return (
                  <td key={card.id}>
                    <span className={`sq-pill sq-pill--${badge.tone}`}>{badge.label}</span>
                    <div className="sq-muted" style={{ fontSize: 12, marginTop: 4 }}>
                      Last checked {formatISTDate(card.lastChecked ?? card.lastVerified)}
                    </div>
                  </td>
                )
              })}
            </tr>
            <tr>
              <th scope="row">Domestic Airport Lounge</th>
              {reports.map(({ card }) => (
                <td key={card.id}>
                  {card.domesticAirportLounge.visitsPerYear !== null
                    ? `${card.domesticAirportLounge.visitsPerYear}/yr`
                    : 'Not included'}
                  <div className="sq-muted" style={{ fontSize: 12 }}>
                    {card.domesticAirportLounge.spendCondition !== 'None'
                      ? `Spend gate: ${card.domesticAirportLounge.spendCondition}`
                      : 'Membership / direct access'}
                  </div>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">RuPay Credit on UPI</th>
              {reports.map(({ card }) => (
                <td key={card.id}>{card.rupayUpiSupport ? 'Supported (P2M QR)' : 'Not supported'}</td>
              ))}
            </tr>
            <tr>
              <th scope="row">Reward Caps &amp; Catches</th>
              {reports.map(({ card }) => (
                <td key={card.id}>
                  <ul style={{ margin: 0, paddingLeft: '1.1em', fontSize: 12.5 }}>
                    {card.keyCatches.slice(0, 2).map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">Verification &amp; Source</th>
              {reports.map(({ card }) => (
                <td key={card.id}>
                  {card.verificationStatus} ({formatISTDate(card.lastVerified)})
                  <br />
                  <a href={card.officialProductUrl} target="_blank" rel="noopener noreferrer">
                    Issuer Page ↗
                  </a>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  )
}
