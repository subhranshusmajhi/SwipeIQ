import { useMemo, useState } from 'react'
import { cards, formatINR } from '../data/cards'
import type { TataNeuUpiChannel } from '../lib/calculators'
import {
  evaluateSwipeOptions,
  MERCHANTS,
  type MerchantId,
  type PaymentChannel,
  type RedemptionMode,
} from '../lib/swipeOptimizer'
import { CardArtwork } from '../components/CardArtwork'
import { RouteLink } from '../components/SiteChrome'

interface SwipePageProps {
  savedIds: readonly string[]
  compareIds: readonly string[]
  onToggleSaved: (cardId: string) => void
}

const channelOptions: ReadonlyArray<{ id: PaymentChannel; label: string; desc: string }> = [
  { id: 'direct', label: 'Direct Merchant Checkout', desc: 'Card number / POS tap directly on app or terminal' },
  { id: 'upi', label: 'Scan & Pay UPI (P2M)', desc: 'Linked RuPay Credit or Bank Debit card on QR code' },
  { id: 'issuer-portal', label: 'Bank Travel Portal', desc: 'HDFC SmartBuy, Axis Travel EDGE, iShop, etc.' },
  { id: 'gift-voucher', label: 'Instant Gift Voucher', desc: 'GyFTR / PayZapp / Amazon Pay voucher before checkout' },
]

export function SwipePage({ savedIds, compareIds, onToggleSaved }: SwipePageProps) {
  const [amountInr, setAmountInr] = useState(5000)
  const [merchantId, setMerchantId] = useState<MerchantId>('amazon')
  const [channel, setChannel] = useState<PaymentChannel>('direct')
  const [redemptionMode, setRedemptionMode] = useState<RedemptionMode>('cash')
  const [monthlyCapUsedPct, setMonthlyCapUsedPct] = useState(0)
  const [upiChannel, setUpiChannel] = useState<TataNeuUpiChannel>('unknown')
  const [scope, setScope] = useState<'wallet-or-compare' | 'all-active'>(
    savedIds.length >= 2 ? 'wallet-or-compare' : 'all-active',
  )

  const walletSeed = savedIds.length > 0 ? savedIds : compareIds
  const activeMerchant = MERCHANTS.find((m) => m.id === merchantId) ?? MERCHANTS[0]

  const eligiblePool = useMemo(() => {
    const base = cards.filter((c) => c.availabilityStatus === 'active' && c.productCategory !== 'prepaid-forex')
    if (scope === 'wallet-or-compare' && walletSeed.length > 0) {
      const subset = base.filter((c) => walletSeed.includes(c.id))
      if (subset.length > 0) return subset
    }
    return base
  }, [scope, walletSeed])

  const ranked = useMemo(
    () =>
      evaluateSwipeOptions({
        amountInr,
        merchantId,
        channel,
        redemptionMode,
        monthlyCapUsedPct,
        selectedCards: eligiblePool,
        upiChannel,
      }),
    [amountInr, merchantId, channel, redemptionMode, monthlyCapUsedPct, eligiblePool, upiChannel],
  )

  const topWinner = ranked.find((r) => r.isEligible)

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Signature SwipeIQ Tool · Per-Transaction Decision Engine</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        What Should I Swipe?
      </h1>
      <p className="sq-muted" style={{ maxWidth: '72ch', marginBottom: 24 }}>
        Enter your upcoming purchase amount, merchant category, and payment rail. SwipeIQ computes expected net INR return across
        eligible cards—enforcing NPCI RuPay UPI rules, excluded MCCs, monthly cap saturation, and forex markups + 18% GST.
      </p>

      <section className="sq-panel sq-panel--tint" aria-label="Transaction parameters" style={{ marginBottom: 24 }}>
        <div className="sq-filter-bar" style={{ marginBottom: 16 }}>
          <label className="sq-field">
            Purchase Amount (₹)
            <input
              type="number"
              min={50}
              step={100}
              value={amountInr}
              onChange={(e) => setAmountInr(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>

          <label className="sq-field">
            Merchant / Category
            <select
              value={merchantId}
              onChange={(e) => {
                const nextId = e.target.value as MerchantId
                setMerchantId(nextId)
                const meta = MERCHANTS.find((m) => m.id === nextId)
                if (meta && nextId === 'upi-merchant') setChannel('upi')
              }}
            >
              {MERCHANTS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label} ({m.categoryGroup})
                </option>
              ))}
            </select>
          </label>

          <label className="sq-field">
            Redemption Preference
            <select value={redemptionMode} onChange={(e) => setRedemptionMode(e.target.value as RedemptionMode)}>
              <option value="cash">Statement Cashback (Conservative ₹)</option>
              <option value="travel">SmartBuy / Airline Miles Transfer</option>
              <option value="vouchers">Brand Gift Vouchers</option>
            </select>
          </label>

          <label className="sq-field">
            Card Comparison Pool
            <select
              value={scope}
              onChange={(e) => setScope(e.target.value as 'wallet-or-compare' | 'all-active')}
            >
              <option value="wallet-or-compare">
                My Wallet / Compare Shortlist ({walletSeed.length} cards)
              </option>
              <option value="all-active">All Active Credit / Debit / Charge Cards</option>
            </select>
          </label>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
          <span style={{ fontSize: 13, fontWeight: 600, alignSelf: 'center', marginRight: 6 }}>Quick amounts:</span>
          {[1000, 3000, 5000, 15000, 40000].map((amt) => (
            <button
              key={amt}
              type="button"
              className="sq-btn sq-btn--secondary"
              aria-pressed={amountInr === amt}
              onClick={() => setAmountInr(amt)}
            >
              {formatINR(amt)}
            </button>
          ))}
        </div>

        <div style={{ marginBottom: 16 }}>
          <strong style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>Payment Rail</strong>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            {channelOptions.map((ch) => (
              <button
                key={ch.id}
                type="button"
                className="sq-panel"
                aria-pressed={channel === ch.id}
                onClick={() => setChannel(ch.id)}
                style={{
                  textAlign: 'left',
                  padding: '12px 14px',
                  cursor: 'pointer',
                  borderColor: channel === ch.id ? 'var(--accent)' : 'var(--line)',
                  background: channel === ch.id ? '#eff6ff' : '#ffffff',
                }}
              >
                <strong style={{ display: 'block', fontSize: 14, color: 'var(--text)' }}>{ch.label}</strong>
                <span className="sq-muted" style={{ fontSize: 12 }}>
                  {ch.desc}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'end' }}>
          <label className="sq-field" style={{ maxWidth: 420, flex: '1 1 280px' }}>
            Monthly Reward Cap Already Consumed: <strong>{monthlyCapUsedPct}%</strong>
            <input
              type="range"
              min={0}
              max={100}
              step={10}
              value={monthlyCapUsedPct}
              onChange={(e) => setMonthlyCapUsedPct(Number(e.target.value))}
            />
          </label>
          {(channel === 'upi' || merchantId === 'upi-merchant') && (
            <label className="sq-field" style={{ maxWidth: 380, flex: '1 1 260px' }}>
              UPI App / ID Used (Tata Neu Infinity Channel Rule)
              <select value={upiChannel} onChange={(e) => setUpiChannel(e.target.value as TataNeuUpiChannel)}>
                <option value="unknown">Not specified (shows 0.5% base assumption)</option>
                <option value="tata-neu-upi">Tata Neu UPI ID (1.5% NeuCoins, 500/mo cap)</option>
                <option value="third-party-upi">Other UPI ID — GPay, PhonePe, CRED (0.5%)</option>
              </select>
            </label>
          )}
        </div>

        <div className="sq-catch-box" style={{ marginTop: 14 }}>
          <strong>{activeMerchant.label} Context</strong>
          {activeMerchant.note}
        </div>
      </section>

      {topWinner && (
        <section
          className="sq-panel"
          aria-label="Highest estimated net return for this transaction"
          style={{
            marginBottom: 24,
            borderColor: 'var(--emerald)',
            background: 'linear-gradient(135deg, #ecfdf5 0%, #ffffff 65%)',
          }}
        >
          <span className="sq-pill sq-pill--emerald">Top Estimated Net Return for {formatINR(amountInr)}</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginTop: 10 }}>
            <div>
              <h2 className="sq-h2" style={{ fontSize: 26, marginBottom: 4 }}>
                {topWinner.card.name}
              </h2>
              <p style={{ margin: 0, fontSize: 15 }}>
                Net return: <strong>{formatINR(topWinner.netRewardInr, true)}</strong> ({topWinner.effectiveRatePct}% net yield
                {topWinner.feeOrForexDragInr > 0 ? ` after ₹${topWinner.feeOrForexDragInr} GST/fx drag` : ''})
              </p>
            </div>
            <RouteLink to={`/cards/${topWinner.card.id}`} className="sq-btn">
              Inspect Card MITC →
            </RouteLink>
          </div>
        </section>
      )}

      <h2 className="sq-h2" style={{ fontSize: 24, marginBottom: 14 }}>
        Ranked Comparison Across {ranked.length} Cards
      </h2>

      <div className="sq-dir-list">
        {ranked.map((item) => {
          const inWallet = savedIds.includes(item.card.id)
          return (
            <article
              key={item.card.id}
              className="sq-card-listing"
              style={!item.isEligible ? { background: '#f8fafc', borderColor: '#cbd5e1' } : undefined}
            >
              <CardArtwork card={item.card} showBackToggle={false} />
              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <span className="sq-pill sq-pill--slate">{item.card.network}</span>
                    <span className={`sq-pill ${item.isEligible ? 'sq-pill--emerald' : 'sq-pill--orange'}`}>
                      {item.isEligible ? `${item.effectiveRatePct}% Effective` : 'Not Eligible on Rail'}
                    </span>
                  </div>
                  <strong style={{ fontSize: 18, color: item.netRewardInr > 0 ? 'var(--emerald)' : 'var(--text)' }}>
                    {item.isEligible ? `${formatINR(item.netRewardInr, true)} net` : '₹0'}
                  </strong>
                </div>

                <h3 style={{ margin: '0 0 6px', fontSize: 19 }}>
                  <RouteLink to={`/cards/${item.card.id}`} style={{ textDecoration: 'none', color: 'var(--text)' }}>
                    {item.card.name}
                  </RouteLink>
                </h3>

                {item.ineligibilityReason && (
                  <p className="sq-catch-box" style={{ marginTop: 6 }}>
                    {item.ineligibilityReason}
                  </p>
                )}

                {item.capWarning && (
                  <p className="sq-catch-box" style={{ marginTop: 6 }}>
                    {item.capWarning}
                  </p>
                )}

                <ul style={{ margin: '8px 0 12px', paddingLeft: '1.2em', fontSize: 14, color: 'var(--muted)' }}>
                  {item.explanationSteps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <RouteLink to={`/cards/${item.card.id}`} className="sq-btn sq-btn--secondary">
                    Full terms →
                  </RouteLink>
                  <button
                    type="button"
                    className="sq-btn sq-btn--secondary"
                    aria-pressed={inWallet}
                    onClick={() => onToggleSaved(item.card.id)}
                  >
                    {inWallet ? 'In My Wallet' : 'Save to My Wallet'}
                  </button>
                  <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer" className="sq-btn sq-btn--ghost">
                    Official Source ↗
                  </a>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </main>
  )
}
