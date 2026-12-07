import { useEffect, useMemo, useState } from 'react'
import { cards, formatFeeWithGst, formatINR, formatISTDate } from '../data/cards'
import { policyChanges } from '../data/changes'
import { calculateFeeWaiverProgress, GST_RATE, optimizeMultiCardSpend, roundINR, type MonthlyCategorySpend } from '../lib/calculators'
import { CardArtwork } from '../components/CardArtwork'
import { RouteLink } from '../components/SiteChrome'

interface WalletPageProps {
  savedIds: readonly string[]
  compareIds: readonly string[]
  onToggleSaved: (cardId: string) => void
  onClearLocalWorkspace: () => void
}

interface WalletNotesMap {
  [cardId: string]: { ytdSpend: number; expiryNote: string; pointsBalance: number }
}

const NOTES_KEY = 'swipeiq-wallet-notes-v1'

export function WalletPage({
  savedIds,
  compareIds,
  onToggleSaved,
  onClearLocalWorkspace,
}: WalletPageProps) {
  const [spend, setSpend] = useState<MonthlyCategorySpend>({
    onlineShopping: 16000,
    diningGroceries: 9000,
    utilitiesBills: 5000,
    upiMerchants: 7000,
    fuel: 3000,
    travelPortal: 6000,
    generalOffline: 4000,
    excludedSpend: 0,
  })
  const [notes, setNotes] = useState<WalletNotesMap>({})
  const [pickerId, setPickerId] = useState(cards[0].id)

  useEffect(() => {
    try {
      const raw = localStorage.getItem(NOTES_KEY)
      if (raw) setNotes(JSON.parse(raw) as WalletNotesMap)
    } catch {
      // Ignore storage read errors
    }
  }, [])

  const updateCardNote = (cardId: string, patch: Partial<{ ytdSpend: number; expiryNote: string; pointsBalance: number }>) => {
    setNotes((prev) => {
      const curr = prev[cardId] ?? { ytdSpend: 60000, expiryNote: '', pointsBalance: 0 }
      const next = { ...prev, [cardId]: { ...curr, ...patch } }
      try {
        localStorage.setItem(NOTES_KEY, JSON.stringify(next))
      } catch {
        // Ignore quota errors
      }
      return next
    })
  }

  const ownedCards = useMemo(() => cards.filter((c) => savedIds.includes(c.id)), [savedIds])
  const portfolioCards = ownedCards.length > 0 ? ownedCards : cards.filter((c) => compareIds.includes(c.id))
  const usingFallback = ownedCards.length === 0

  const totalAnnualFeesWithGst = useMemo(
    () =>
      roundINR(
        portfolioCards.reduce((sum, c) => {
          const base = c.annualFee ?? 0
          return sum + base * (c.gstApplicable ? 1 + GST_RATE : 1)
        }, 0),
      ),
    [portfolioCards],
  )

  const optimization = useMemo(
    () => optimizeMultiCardSpend(portfolioCards.length > 0 ? portfolioCards : [cards[0]], spend),
    [portfolioCards, spend],
  )

  const relevantChanges = useMemo(() => {
    const ownedSet = new Set(portfolioCards.map((c) => c.id))
    return policyChanges.filter((ch) => ch.cardIds.some((id) => ownedSet.has(id)))
  }, [portfolioCards])

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">My Wallet Intelligence · 100% Client-Side Privacy (Zero PAN/CVV)</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Optimize the Cards You Already Carry.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '72ch', marginBottom: 24 }}>
        SwipeIQ helps existing cardholders optimize category routing, track renewal fee waiver progress, and monitor MITC changes
        without pushing unsolicited applications. Everything stays strictly inside your browser&apos;s localStorage.
      </p>

      {/* MANAGE EXISTING CARDS */}
      <section className="sq-panel sq-panel--tint" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'end', gap: 14 }}>
          <label className="sq-field" style={{ flex: '1 1 320px' }}>
            Add an Existing Card to Your Wallet
            <select value={pickerId} onChange={(e) => setPickerId(e.target.value)}>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.issuer})
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="sq-btn"
            onClick={() => {
              if (!savedIds.includes(pickerId)) onToggleSaved(pickerId)
            }}
          >
            Add Selected Card
          </button>
          <button
            type="button"
            className="sq-btn sq-btn--secondary"
            onClick={() => {
              try {
                localStorage.removeItem(NOTES_KEY)
              } catch {
                // Ignore
              }
              setNotes({})
              onClearLocalWorkspace()
            }}
          >
            Clear All Local Data
          </button>
        </div>

        {usingFallback && (
          <p className="sq-catch-box" style={{ marginTop: 14 }}>
            Your personal wallet is currently empty—showing your active Compare shortlist ({portfolioCards.length} cards) as an
            illustrative preview. Add your real cards above anytime!
          </p>
        )}

        <div className="sq-detail-kpis" style={{ marginTop: 18, marginBottom: 0 }}>
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Tracked Cards</span>
            <strong>{portfolioCards.length}</strong>
          </div>
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Total Annual Fees (+18% GST)</span>
            <strong>{formatINR(totalAnnualFeesWithGst)}</strong>
          </div>
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Optimal Wallet Annual Return</span>
            <strong style={{ color: 'var(--emerald)' }}>{formatINR(optimization.totalAnnualReward)}</strong>
          </div>
          <div className="sq-kpi" style={{ background: '#ffffff' }}>
            <span>Net Gain vs Single Best Card</span>
            <strong style={{ color: 'var(--accent)' }}>+{formatINR(optimization.incrementalGainOverSingleBest)}</strong>
          </div>
        </div>
      </section>

      {/* SPEND ROUTER */}
      <section className="sq-panel" style={{ marginBottom: 24 }}>
        <h2 className="sq-h2" style={{ fontSize: 24 }}>
          Best Card per Spend Category Inside Your Wallet
        </h2>
        <div className="sq-filter-bar" style={{ marginTop: 14 }}>
          {(
            [
              ['onlineShopping', 'Online Shopping (₹/mo)'],
              ['diningGroceries', 'Dining & Groceries (₹/mo)'],
              ['utilitiesBills', 'Utilities & Bills (₹/mo)'],
              ['upiMerchants', 'RuPay UPI QR (₹/mo)'],
              ['fuel', 'Fuel (₹/mo)'],
              ['travelPortal', 'Travel & Hotels (₹/mo)'],
              ['generalOffline', 'General Offline (₹/mo)'],
            ] as const
          ).map(([key, label]) => (
            <label key={key} className="sq-field">
              {label}
              <input
                type="number"
                min={0}
                step={500}
                value={spend[key]}
                onChange={(e) => setSpend((p) => ({ ...p, [key]: Math.max(0, Number(e.target.value) || 0) }))}
              />
            </label>
          ))}
        </div>

        <div className="sq-spec-table-wrap">
          <table className="sq-spec-table">
            <thead>
              <tr>
                <th>Spend Category</th>
                <th>Monthly Budget</th>
                <th>Best Owned Card to Swipe</th>
                <th>Est. Monthly Value</th>
              </tr>
            </thead>
            <tbody>
              {optimization.allocations.map((row) => (
                <tr key={row.categoryLabel}>
                  <td>{row.categoryLabel}</td>
                  <td>{formatINR(row.monthlySpend)}</td>
                  <td>
                    <RouteLink to={`/cards/${row.bestCardId}`}>{row.bestCardName}</RouteLink>
                  </td>
                  <td>
                    <strong style={{ color: 'var(--emerald)' }}>{formatINR(row.estimatedMonthlyReward, true)}</strong>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* OWNED CARDS BREAKDOWN WITH FEE WAIVERS & EXPIRY NOTES */}
      <section style={{ marginBottom: 24 }}>
        <h2 className="sq-h2" style={{ fontSize: 24, marginBottom: 14 }}>
          Fee Waivers, Points Expiry &amp; Card Health
        </h2>
        <div className="sq-dir-list">
          {portfolioCards.map((card) => {
            const note = notes[card.id] ?? { ytdSpend: 60000, expiryNote: '', pointsBalance: 0 }
            const annualFeeGst = (card.annualFee ?? 0) * (card.gstApplicable ? 1.18 : 1)
            const waiver = calculateFeeWaiverProgress({
              waiverThresholdInr: card.annualFeeWaiverSpend ?? 0,
              eligibleSpendSoFarInr: note.ytdSpend,
              monthsElapsed: 6,
              annualFeeWithGstInr: annualFeeGst,
              strictGreaterThan: card.annualFeeWaiverRule === 'conflict' || card.annualFeeWaiverRule === 'gt',
              conflictNote: card.annualFeeWaiverConflictNote,
            })
            return (
              <article key={card.id} className="sq-card-listing">
                <CardArtwork card={card} showBackToggle={false} />
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <h3 style={{ margin: '0 0 4px', fontSize: 19 }}>
                      <RouteLink to={`/cards/${card.id}`} style={{ textDecoration: 'none', color: 'var(--text)' }}>
                        {card.name}
                      </RouteLink>
                    </h3>
                    {!usingFallback && (
                      <button type="button" className="sq-btn sq-btn--secondary" onClick={() => onToggleSaved(card.id)}>
                        Remove from Wallet
                      </button>
                    )}
                  </div>
                  <p className="sq-muted" style={{ fontSize: 13, margin: '4px 0 12px' }}>
                    Annual fee: {formatFeeWithGst(card.annualFee, card.gstApplicable)} · Expiry rule: {card.rewardExpiration}
                  </p>

                  <div className="sq-filter-bar" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', padding: 12 }}>
                    <label className="sq-field">
                      Your YTD Qualifying Spend (₹)
                      <input
                        type="number"
                        min={0}
                        step={5000}
                        value={note.ytdSpend}
                        onChange={(e) => updateCardNote(card.id, { ytdSpend: Math.max(0, Number(e.target.value) || 0) })}
                      />
                    </label>
                    <label className="sq-field">
                      Points / Cashback Balance
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={note.pointsBalance}
                        onChange={(e) => updateCardNote(card.id, { pointsBalance: Math.max(0, Number(e.target.value) || 0) })}
                      />
                    </label>
                    <label className="sq-field">
                      Local Expiry Reminder Note
                      <input
                        type="text"
                        placeholder="e.g. Redeem before Mar 2027"
                        value={note.expiryNote}
                        onChange={(e) => updateCardNote(card.id, { expiryNote: e.target.value })}
                      />
                    </label>
                  </div>

                  <p style={{ fontSize: 13.5, margin: '8px 0 0' }}>
                    <strong>Fee Waiver Status:</strong>{' '}
                    {card.annualFeeWaiverSpend === null
                      ? card.annualFee === 0
                        ? 'Lifetime Free (₹0 renewal)'
                        : card.annualFeeWaiver
                      : waiver.waiverAchieved
                        ? 'Waiver Achieved — '
                        : `${waiver.progressPct}% complete (₹${waiver.remainingSpendInr.toLocaleString('en-IN')} remaining) — `}
                    {card.annualFeeWaiverSpend !== null ? waiver.advisoryNote : ''}
                  </p>
                </div>
              </article>
            )
          })}
        </div>
      </section>

      {/* AFFECTED CHANGES */}
      <section className="sq-panel">
        <h2 style={{ fontSize: 20, marginTop: 0 }}>Policy Changes Affecting This Wallet ({relevantChanges.length})</h2>
        {relevantChanges.length === 0 ? (
          <p className="sq-muted" style={{ fontSize: 14, margin: 0 }}>
            No logged devaluations target your currently tracked cards. Check the full <RouteLink to="/changes">Card Change Radar</RouteLink>.
          </p>
        ) : (
          <ul style={{ margin: '10px 0 0', paddingLeft: '1.2em', display: 'grid', gap: 8, fontSize: 14 }}>
            {relevantChanges.map((ch) => (
              <li key={ch.id}>
                <strong>{ch.title}</strong> (Effective {formatISTDate(ch.effectiveDate)}): {ch.summary}{' '}
                <a href={ch.sourceUrl} target="_blank" rel="noopener noreferrer">Source ↗</a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}
