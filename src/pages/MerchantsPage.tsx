import { useMemo, useState } from 'react'
import { cards, formatINR } from '../data/cards'
import { evaluateSwipeOptions, MERCHANTS, type MerchantId, type PaymentChannel } from '../lib/swipeOptimizer'
import { RouteLink } from '../components/SiteChrome'

const channels: ReadonlyArray<{ id: PaymentChannel; label: string }> = [
  { id: 'direct', label: 'Direct Swipe' },
  { id: 'upi', label: 'UPI (P2M QR)' },
  { id: 'issuer-portal', label: 'Bank Portal' },
  { id: 'gift-voucher', label: 'Gift Voucher' },
]

export function MerchantsPage() {
  const [selectedMerchant, setSelectedMerchant] = useState<MerchantId>('amazon')
  const [sampleAmount, setSampleAmount] = useState(10000)

  const meta = MERCHANTS.find((m) => m.id === selectedMerchant) ?? MERCHANTS[0]
  const activePool = useMemo(() => cards.filter((c) => c.availabilityStatus === 'active'), [])

  const channelComparison = useMemo(() => {
    return channels.map((ch) => {
      const results = evaluateSwipeOptions({
        amountInr: sampleAmount,
        merchantId: selectedMerchant,
        channel: ch.id,
        redemptionMode: ch.id === 'issuer-portal' ? 'travel' : 'cash',
        monthlyCapUsedPct: 0,
        selectedCards: activePool,
      })
      const top3 = results.filter((r) => r.isEligible && r.netRewardInr > 0).slice(0, 3)
      return { channel: ch, top3 }
    })
  }, [activePool, sampleAmount, selectedMerchant])

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Merchant Intelligence · Channel-by-Channel Comparison</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Direct vs UPI vs Bank Portal vs Gift Vouchers.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '72ch', marginBottom: 24 }}>
        In India, <em>how</em> you pay at Amazon, Flipkart, Swiggy, airlines, utilities, or fuel stations often changes returns
        more than which card you own. Select any merchant ecosystem below to compare all four payment channels side by side.
      </p>

      <div className="sq-tablist" role="tablist" aria-label="Indian merchant categories">
        {MERCHANTS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            className="sq-tab"
            aria-selected={selectedMerchant === m.id}
            onClick={() => {
              setSelectedMerchant(m.id)
              setSampleAmount(m.defaultAmount)
            }}
          >
            {m.label}
          </button>
        ))}
      </div>

      <section className="sq-panel sq-panel--tint" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: 16 }}>
          <div style={{ maxWidth: '64ch' }}>
            <span className="sq-pill sq-pill--cobalt">{meta.categoryGroup}</span>
            <h2 className="sq-h2" style={{ fontSize: 26, margin: '8px 0 6px' }}>
              {meta.label}
            </h2>
            <p className="sq-muted" style={{ margin: 0, fontSize: 15 }}>
              {meta.note}
            </p>
          </div>
          <label className="sq-field" style={{ minWidth: 200 }}>
            Test Transaction Amount (₹)
            <input
              type="number"
              min={100}
              step={500}
              value={sampleAmount}
              onChange={(e) => setSampleAmount(Math.max(100, Number(e.target.value) || 0))}
            />
          </label>
        </div>
      </section>

      <div className="sq-dir-grid">
        {channelComparison.map(({ channel, top3 }) => (
          <section key={channel.id} className="sq-panel" aria-label={`${channel.label} results for ${meta.label}`}>
            <h3 style={{ fontSize: 19, margin: '0 0 4px' }}>{channel.label}</h3>
            <p className="sq-muted" style={{ fontSize: 13, margin: '0 0 14px' }}>
              Estimated net return on a {formatINR(sampleAmount)} spend:
            </p>
            {top3.length === 0 ? (
              <p className="sq-catch-box" style={{ marginTop: 0 }}>
                No active catalog card yields positive net reward on this merchant + channel combination after caps or GST drag.
              </p>
            ) : (
              <ol style={{ margin: 0, paddingLeft: '1.25em', display: 'grid', gap: 10 }}>
                {top3.map((res) => (
                  <li key={res.card.id}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                      <RouteLink to={`/cards/${res.card.id}`} style={{ fontWeight: 700 }}>
                        {res.card.name}
                      </RouteLink>
                      <strong style={{ color: 'var(--emerald)', whiteSpace: 'nowrap' }}>
                        {formatINR(res.netRewardInr)} ({res.effectiveRatePct}%)
                      </strong>
                    </div>
                    <div className="sq-muted" style={{ fontSize: 12.5 }}>
                      {res.explanationSteps[0]}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
    </main>
  )
}
