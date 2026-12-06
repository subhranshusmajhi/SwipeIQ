import { useMemo, useState } from 'react'
import { cards, formatINR } from '../data/cards'
import { GST_RATE, roundINR } from '../lib/calculators'
import { RouteLink } from '../components/SiteChrome'

export function PointsPage() {
  const [pointsCount, setPointsCount] = useState(20000)
  const [filterTransferOnly, setFilterTransferOnly] = useState(false)

  const pointCards = useMemo(() => {
    return cards.filter((c) => {
      if (filterTransferOnly && c.transferPartners.length === 0) return false
      return c.redemptionOptions.length > 0
    })
  }, [filterTransferOnly])

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Reward Points Intelligence · Scenario Valuation (Statement vs Portal vs Miles)</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Know What One Point Is Actually Worth in Rupees.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '74ch', marginBottom: 20 }}>
        Banks often headline &ldquo;10X points&rdquo; while statement credit pays ₹0.20–₹0.25/pt and airline/SmartBuy bookings
        pay ₹0.50–₹1.00+/pt. Enter your point balance below to inspect conservative vs travel redemption INR values—including
        redemption fee GST where charged.
      </p>

      <div className="sq-panel sq-panel--tint" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 18 }}>
          <label className="sq-field" style={{ minWidth: 240 }}>
            Simulate Point / Mile Balance
            <input
              type="number"
              min={500}
              step={1000}
              value={pointsCount}
              onChange={(e) => setPointsCount(Math.max(0, Number(e.target.value) || 0))}
            />
          </label>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, fontSize: 14, fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={filterTransferOnly}
              onChange={(e) => setFilterTransferOnly(e.target.checked)}
            />
            Show cards with airline / hotel transfer partners only
          </label>
        </div>
      </div>

      <div className="sq-spec-table-wrap">
        <table className="sq-spec-table">
          <thead>
            <tr>
              <th>Card &amp; Currency</th>
              <th>Redemption Options (₹ / Point)</th>
              <th>Value of {pointsCount.toLocaleString('en-IN')} Pts</th>
              <th>Transfer Partners &amp; Expiry</th>
            </tr>
          </thead>
          <tbody>
            {pointCards.map((c) => {
              const vals = c.redemptionOptions.map((o) => o.valuePerPointInr ?? 0).filter((v) => v > 0)
              const minVal = vals.length ? Math.min(...vals) : 0
              const maxVal = vals.length ? Math.max(...vals) : 0
              const redemptionFeeWithGst = c.id.startsWith('sbi-') || c.id.startsWith('icici-') ? roundINR(99 * (1 + GST_RATE)) : 0
              const lowInr = Math.max(0, roundINR(pointsCount * minVal - redemptionFeeWithGst))
              const highInr = Math.max(0, roundINR(pointsCount * maxVal - redemptionFeeWithGst))
              return (
                <tr key={c.id}>
                  <td>
                    <RouteLink to={`/cards/${c.id}`} style={{ fontWeight: 700 }}>
                      {c.name}
                    </RouteLink>
                    <div className="sq-muted" style={{ fontSize: 12 }}>
                      {c.rewardPointName ?? c.rewardStyle} ({c.issuer})
                    </div>
                  </td>
                  <td>
                    <ul style={{ margin: 0, paddingLeft: '1.15em', fontSize: 13 }}>
                      {c.redemptionOptions.map((opt) => (
                        <li key={opt.option}>
                          <strong>{opt.option}:</strong> {formatINR(opt.valuePerPointInr, true)}/pt
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>
                    <strong style={{ color: 'var(--emerald)' }}>
                      {minVal === maxVal
                        ? formatINR(highInr)
                        : `${formatINR(lowInr)} – ${formatINR(highInr)}`}
                    </strong>
                    <div className="sq-muted" style={{ fontSize: 12 }}>
                      {redemptionFeeWithGst > 0
                        ? `Net after est. ₹${redemptionFeeWithGst} redemption fee+GST`
                        : 'Before any catalogue delivery charges'}
                    </div>
                  </td>
                  <td style={{ fontSize: 13 }}>
                    <div>
                      <strong>Partners:</strong>{' '}
                      {c.transferPartners.length > 0 ? c.transferPartners.join(', ') : 'Statement / portal / vouchers only'}
                    </div>
                    <div className="sq-muted" style={{ fontSize: 12, marginTop: 4 }}>
                      Expiry: {c.rewardExpiration}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </main>
  )
}
