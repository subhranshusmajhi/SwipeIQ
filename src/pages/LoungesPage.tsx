import { useMemo, useState } from 'react'
import { cards, formatFeeWithGst, formatForeignFee } from '../data/cards'
import { RouteLink } from '../components/SiteChrome'

type LoungeFilter = 'all' | 'domestic' | 'international' | 'railway' | 'no-spend-gate' | 'spend-gated' | 'zero-forex'

function isSpendGatedCondition(cond: string): boolean {
  if (!cond || cond === 'None') return false
  if (/^(none|unconditional)/i.test(cond) || /no prior spend|without spend/i.test(cond)) return false
  return true
}

export function LoungesPage() {
  const [filter, setFilter] = useState<LoungeFilter>('all')

  const loungeCards = useMemo(() => {
    const relevant = cards.filter(
      (c) =>
        (c.domesticAirportLounge.visitsPerYear ?? 0) > 0 ||
        (c.internationalAirportLounge.visitsPerYear ?? 0) > 0 ||
        !/not|none/i.test(c.railwayLounge) ||
        c.foreignTransactionFee === 0,
    )

    return relevant.filter((c) => {
      const domVisits = c.domesticAirportLounge.visitsPerYear ?? 0
      const intlVisits = c.internationalAirportLounge.visitsPerYear ?? 0
      const hasSpendGate = isSpendGatedCondition(c.domesticAirportLounge.spendCondition)

      switch (filter) {
        case 'domestic':
          return domVisits > 0
        case 'international':
          return intlVisits > 0
        case 'railway':
          return !/not|none/i.test(c.railwayLounge)
        case 'no-spend-gate':
          return (domVisits > 0 || intlVisits > 0) && !hasSpendGate
        case 'spend-gated':
          return (domVisits > 0 || intlVisits > 0) && hasSpendGate
        case 'zero-forex':
          return c.foreignTransactionFee === 0
        default:
          return true
      }
    })
  }, [filter])

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Lounge &amp; Travel Intelligence · Membership vs Spend-Gated Access</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Airport Lounges, Railway Lounges &amp; Spend Conditions.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '74ch', marginBottom: 20 }}>
        Many Indian bank cards advertise complimentary lounge access that actually unlocks only after spending ₹10,000–₹75,000
        per month or quarter. Filter clearly below to separate direct membership access from spend-gated privileges.
      </p>

      <div className="sq-tablist" role="tablist" aria-label="Filter travel and lounge rules">
        {(
          [
            ['all', 'All Lounge & Travel Cards'],
            ['no-spend-gate', 'Direct / Membership (No Spend Gate)'],
            ['spend-gated', 'Spend-Conditioned Lounges'],
            ['domestic', 'Domestic Airport'],
            ['international', 'International Priority Pass / LoungeKey'],
            ['railway', 'Railway Lounge'],
            ['zero-forex', '0% Forex Markup'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            className="sq-tab"
            aria-selected={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="sq-muted" style={{ fontSize: 13.5, marginBottom: 14 }}>
        Showing <strong>{loungeCards.length}</strong> verified products matching filter.
      </p>

      <div className="sq-spec-table-wrap">
        <table className="sq-spec-table">
          <thead>
            <tr>
              <th>Card Product</th>
              <th>Fee (+18% GST)</th>
              <th>Domestic Airport Lounge</th>
              <th>International Lounge &amp; Railway</th>
              <th>Forex Markup</th>
            </tr>
          </thead>
          <tbody>
            {loungeCards.map((c) => {
              const spendGated = isSpendGatedCondition(c.domesticAirportLounge.spendCondition)
              return (
                <tr key={c.id}>
                  <td>
                    <RouteLink to={`/cards/${c.id}`} style={{ fontWeight: 700 }}>
                      {c.name}
                    </RouteLink>
                    <div className="sq-muted" style={{ fontSize: 12 }}>
                      {c.issuer} · {c.network}
                    </div>
                  </td>
                  <td>{formatFeeWithGst(c.annualFee, c.gstApplicable)}</td>
                  <td>
                    <span className={`sq-pill ${spendGated ? 'sq-pill--amber' : 'sq-pill--emerald'}`}>
                      {c.domesticAirportLounge.visitsPerYear !== null
                        ? `${c.domesticAirportLounge.visitsPerYear}/yr`
                        : '0'}
                      {spendGated ? ' · Spend-Gated' : ' · Membership'}
                    </span>
                    <div style={{ fontSize: 12.5, marginTop: 4 }}>
                      {c.domesticAirportLounge.spendCondition !== 'None'
                        ? `Requires: ${c.domesticAirportLounge.spendCondition}`
                        : c.domesticAirportLounge.notes}
                    </div>
                  </td>
                  <td>
                    <div>
                      <strong>Intl:</strong>{' '}
                      {c.internationalAirportLounge.visitsPerYear !== null
                        ? `${c.internationalAirportLounge.visitsPerYear}/yr (${c.internationalAirportLounge.programme})`
                        : 'Not included'}
                    </div>
                    <div className="sq-muted" style={{ fontSize: 12, marginTop: 4 }}>
                      <strong>Railway:</strong> {c.railwayLounge}
                    </div>
                  </td>
                  <td>{formatForeignFee(c.foreignTransactionFee)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </main>
  )
}
