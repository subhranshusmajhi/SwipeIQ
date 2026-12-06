import { useMemo, useState } from 'react'
import { cards, formatFeeWithGst, formatINR, formatISTDate } from '../data/cards'
import { daysSinceVerified, freshnessConfig, freshnessStatus, policyChanges } from '../data/changes'
import { answerSwipeQuery } from '../lib/assistant'
import { optimizeMultiCardSpend, simulateCardRewards, type MonthlyCategorySpend } from '../lib/calculators'
import type { WorkspaceState } from '../lib/workspace'
import { NetworkIdentity } from './NetworkIdentity'

type HubTab = 'battle' | 'reward-map' | 'changes' | 'discovery' | 'workspace' | 'assistant'

const hubTabs: ReadonlyArray<{ id: HubTab; label: string }> = [
  { id: 'battle', label: 'Card Battle' },
  { id: 'reward-map', label: 'Reward Map' },
  { id: 'discovery', label: 'SwipeIQ Discovery' },
  { id: 'changes', label: 'What Changed? & Freshness' },
  { id: 'workspace', label: 'My Wallet Lab' },
  { id: 'assistant', label: 'SwipeIQ Assistant' },
]

const battleProfiles: ReadonlyArray<{ id: string; label: string; spend: MonthlyCategorySpend }> = [
  {
    id: 'online',
    label: 'Online Shopper (₹30k/mo)',
    spend: { onlineShopping: 20000, diningGroceries: 4000, utilitiesBills: 2000, upiMerchants: 2000, fuel: 0, travelPortal: 0, generalOffline: 2000, excludedSpend: 0 },
  },
  {
    id: 'dining-grocery',
    label: 'Dining & Groceries (₹25k/mo)',
    spend: { onlineShopping: 4000, diningGroceries: 15000, utilitiesBills: 2000, upiMerchants: 2000, fuel: 0, travelPortal: 0, generalOffline: 2000, excludedSpend: 0 },
  },
  {
    id: 'upi',
    label: 'UPI Everyday (₹22k/mo)',
    spend: { onlineShopping: 4000, diningGroceries: 3000, utilitiesBills: 2000, upiMerchants: 10000, fuel: 1000, travelPortal: 0, generalOffline: 2000, excludedSpend: 0 },
  },
  {
    id: 'travel',
    label: 'Frequent Flyer (₹60k/mo)',
    spend: { onlineShopping: 10000, diningGroceries: 10000, utilitiesBills: 5000, upiMerchants: 5000, fuel: 3000, travelPortal: 20000, generalOffline: 7000, excludedSpend: 0 },
  },
]

const discoveryJourneys = [
  { title: 'First credit card / Student-accessible', filterHref: '#directory', note: 'FD-backed secured cards like IDFC FIRST WOW! (₹20k FD, 0% forex) & Kotak 811 FD build credit with no salary proof.' },
  { title: 'Everyday online shopping', filterHref: '#directory', note: 'Cashback SBI (5% online capped ₹2,000/mo w.e.f. Apr 2026), Amazon Pay ICICI (LTF 5% Prime), HDFC Millennia (5% 10 partners).' },
  { title: 'UPI merchant payments', filterHref: '#directory', note: 'RuPay credit cards like Tata Neu Infinity, ICICI Coral RuPay, YES BANK Klick Kiwi & SimplySAVE RuPay support P2M QR Scan & Pay.' },
  { title: 'International travel & 0% forex', filterHref: '#directory', note: 'Federal Scapia, AU ixigo, IDFC FIRST Wealth & WOW!, and RBL World Safari carry 0% forex markup (check coin/lounge catches).' },
  { title: 'Fuel savings', filterHref: '#directory', note: 'BPCL SBI Card OCTANE delivers up to 6.25% BPCL points + 1% surcharge waiver (capped at ₹10,000 BPCL fuel/cycle).' },
  { title: 'No annual fee (Lifetime Free)', filterHref: '#directory', note: 'True ₹0 unconditional LTF cards separated clearly from First-Year Free promos and spend-waived cards.' },
] as const

interface DiscoveryHubProps {
  workspace: WorkspaceState
  onToggleFavorite: (id: string) => void
  onLoadComparison: (ids: string[]) => void
  onClearWorkspace: () => void
  onExportWorkspace: () => void
}

export function DiscoveryHub({
  workspace,
  onToggleFavorite,
  onLoadComparison,
  onClearWorkspace,
  onExportWorkspace,
}: DiscoveryHubProps) {
  const [activeTab, setActiveTab] = useState<HubTab>('battle')

  // Battle state
  const creditCards = useMemo(() => cards.filter((c) => c.productCategory === 'credit' || c.productCategory === 'charge'), [])
  const [cardAId, setCardAId] = useState('sbi-cashback')
  const [cardBId, setCardBId] = useState('hdfc-millennia')
  const cardA = creditCards.find((c) => c.id === cardAId) ?? creditCards[0]
  const cardB = creditCards.find((c) => c.id === cardBId) ?? creditCards[1]

  // Assistant state
  const [query, setQuery] = useState('Which verified cards support RuPay credit card payments on UPI?')
  const assistantReply = useMemo(() => answerSwipeQuery(query, workspace.spendingProfile), [query, workspace.spendingProfile])

  // Wallet lab portfolio
  const walletCards = useMemo(
    () => creditCards.filter((c) => workspace.favoriteCardIds.includes(c.id)),
    [creditCards, workspace.favoriteCardIds],
  )
  const walletAnalysis = useMemo(
    () => optimizeMultiCardSpend(walletCards.length ? walletCards : creditCards.slice(0, 3), workspace.spendingProfile),
    [walletCards, creditCards, workspace.spendingProfile],
  )

  return (
    <section id="discovery-hub" className="section discovery-hub" aria-labelledby="hub-title">
      <div className="container">
        <p className="eyebrow">Phase 18 · Interactive Discovery &amp; Intelligence</p>
        <h2 className="section-title" id="hub-title">Battle cards, track policy changes &amp; test your wallet.</h2>

        <div className="calc-tabs" role="tablist" aria-label="SwipeIQ interactive intelligence tools">
          {hubTabs.map((t) => (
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
          {activeTab === 'battle' && (
            <div>
              <div className="battle-selectors">
                <label className="lab-field">
                  <span>Contender A</span>
                  <select value={cardAId} onChange={(e) => setCardAId(e.target.value)}>
                    {creditCards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <span className="battle-vs" aria-hidden="true">VS</span>
                <label className="lab-field">
                  <span>Contender B</span>
                  <select value={cardBId} onChange={(e) => setCardBId(e.target.value)}>
                    {creditCards.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
              </div>
              <div className="battle-grid">
                {battleProfiles.map((prof) => {
                  const simA = simulateCardRewards(cardA, prof.spend)
                  const simB = simulateCardRewards(cardB, prof.spend)
                  const feeA = (cardA.annualFee ?? 0) * (cardA.gstApplicable ? 1.18 : 1)
                  const feeB = (cardB.annualFee ?? 0) * (cardB.gstApplicable ? 1.18 : 1)
                  const netA = Math.round(simA.annualRewards - feeA)
                  const netB = Math.round(simB.annualRewards - feeB)
                  const lead = netA === netB ? 'Tie' : netA > netB ? cardA.name : cardB.name
                  return (
                    <article key={prof.id} className="battle-card">
                      <h4>{prof.label}</h4>
                      <p><strong>{cardA.name}:</strong> {formatINR(netA)}/yr net ({formatINR(simA.annualRewards)} rewards)</p>
                      <p><strong>{cardB.name}:</strong> {formatINR(netB)}/yr net ({formatINR(simB.annualRewards)} rewards)</p>
                      <p className="battle-winner">Higher net estimate in this profile: <strong>{lead}</strong></p>
                    </article>
                  )
                })}
              </div>
            </div>
          )}

          {activeTab === 'reward-map' && (
            <div className="reward-map-wrap">
              <p className="directory-category-note">
                Headline reward rates across Indian spending categories (caps, minimum slabs &amp; MCC exclusions apply—never assume rewards are uncapped).
              </p>
              <div className="arena-scroll" tabIndex={0} role="region" aria-label="Category reward map across Indian credit cards">
                <table className="arena-table">
                  <thead>
                    <tr>
                      <th scope="col">Card</th>
                      <th scope="col">Online</th>
                      <th scope="col">Dining / Grocery</th>
                      <th scope="col">UPI QR</th>
                      <th scope="col">Fuel</th>
                      <th scope="col">Forex Markup</th>
                    </tr>
                  </thead>
                  <tbody>
                    {creditCards.slice(0, 12).map((c) => (
                      <tr key={c.id}>
                        <th scope="row">
                          <NetworkIdentity network={c.network} /> {c.name}
                        </th>
                        <td>{c.acceleratedRewards.find((r) => /online|amazon|flipkart/i.test(r.category))?.rateText ?? `${c.baseRewardRatePct ?? 0}%`}</td>
                        <td>{c.acceleratedRewards.find((r) => /dining|swiggy|grocer/i.test(r.category))?.rateText ?? `${c.baseRewardRatePct ?? 0}%`}</td>
                        <td>{c.rupayUpiSupport ? 'UPI Eligible' : '—'}</td>
                        <td>{c.id === 'sbi-bpcl-octane' ? '25 RPs/₹100 BPCL' : '1% waiver only'}</td>
                        <td>{c.foreignTransactionFee === 0 ? '0%' : `${c.foreignTransactionFee}% + GST`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'discovery' && (
            <div className="discovery-grid">
              {discoveryJourneys.map((j) => (
                <article key={j.title} className="battle-card">
                  <h4>{j.title}</h4>
                  <p>{j.note}</p>
                  <a href={j.filterHref}>Explore in directory →</a>
                </article>
              ))}
            </div>
          )}

          {activeTab === 'changes' && (
            <div className="changes-panel">
              <div className="freshness-banner" role="status">
                <strong>Data Freshness Engine Status:</strong> Automated background cron workers are <strong>inactive in static hosting</strong> (`automatedWorkerStatus: cli-on-demand`). Run <code>npm run verify:sources</code> to execute live link &amp; hash diff checks. Review targets: {freshnessConfig.dailyCriticalWindowDays}d critical · {freshnessConfig.weeklyActiveReviewDays}d active · {freshnessConfig.monthlyCatalogReviewDays}d catalogue.
              </div>
              <div className="changes-list">
                {policyChanges.map((ch) => (
                  <article key={ch.id} className={`change-card change-card--${ch.impact}`}>
                    <div className="change-meta">
                      <span className="change-badge">{ch.category}</span>
                      <span>Effective {formatISTDate(ch.effectiveDate)}</span>
                      <span>Issuer: {ch.issuer}</span>
                    </div>
                    <h4>{ch.title}</h4>
                    <p>{ch.summary}</p>
                    <div className="change-links">
                      <a href={ch.sourceUrl} target="_blank" rel="noopener noreferrer">{ch.sourceLabel} ↗</a>
                      <span>Verified {formatISTDate(ch.verifiedDate)}</span>
                    </div>
                  </article>
                ))}
              </div>
              <details className="admin-review-box">
                <summary>Internal Data Freshness &amp; Admin Review Queue (Read-Only Public View)</summary>
                <p>
                  Administrative mutations (approving diff changes, editing MITC fields, marking cards discontinued) require server-side token authentication and are disabled in static builds so no secrets are exposed in client bundles.
                </p>
                <p>
                  Current stale check against {freshnessConfig.referenceTodayIso}:{' '}
                  {cards.filter((c) => freshnessStatus(c.lastVerified) === 'stale').length} stale record(s),{' '}
                  {cards.filter((c) => c.verificationStatus === 'partially-verified').length} partial/bot-protected MITC record(s) queued for manual verification (max age {Math.max(...cards.map((c) => daysSinceVerified(c.lastVerified)))} day(s)).
                </p>
              </details>
            </div>
          )}

          {activeTab === 'workspace' && (
            <div className="workspace-panel">
              <div className="workspace-head">
                <div>
                  <h3>My Wallet Lab &amp; Saved Workspace</h3>
                  <p>Stored 100% locally in your browser—no bank login, no registration, no sensitive card numbers.</p>
                </div>
                <div className="workspace-actions">
                  <button type="button" className="dir-btn-secondary" onClick={onExportWorkspace}>Export JSON</button>
                  <button type="button" className="dir-btn-secondary" onClick={onClearWorkspace}>Clear all saved data</button>
                </div>
              </div>

              <div className="workspace-grid">
                <div className="battle-card">
                  <h4>Saved Favourite Cards ({workspace.favoriteCardIds.length})</h4>
                  {workspace.favoriteCardIds.length === 0 ? (
                    <p>Click “☆ Save” on any card in the Directory or 3D Showroom to simulate your personal wallet here.</p>
                  ) : (
                    <ul>
                      {workspace.favoriteCardIds.map((id) => {
                        const c = cards.find((item) => item.id === id)
                        if (!c) return null
                        return (
                          <li key={id} className="ws-row">
                            <a href={`#card-${c.id}`}>{c.name}</a>
                            <button type="button" onClick={() => onToggleFavorite(c.id)}>Remove</button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>

                <div className="battle-card">
                  <h4>Wallet Portfolio Estimate</h4>
                  <p>
                    {walletCards.length > 0
                      ? `Simulating your ${walletCards.length} saved card(s) against your spending profile:`
                      : 'Showing sample 3-card portfolio (save favourite cards to customize):'}
                  </p>
                  <p><strong>Annual rewards:</strong> {formatINR(walletAnalysis.totalAnnualReward)}</p>
                  <p><strong>Total annual fees (incl. GST):</strong> {formatINR(walletAnalysis.totalAnnualFeesWithGst)}</p>
                  <p><strong>Net annual wallet value:</strong> {formatINR(walletAnalysis.netAnnualPortfolioValue)}</p>
                </div>

                <div className="battle-card">
                  <h4>Saved Comparisons ({workspace.savedComparisons.length})</h4>
                  {workspace.savedComparisons.length === 0 ? (
                    <p>Save a side-by-side lineup from the Card Comparison Arena to revisit it anytime.</p>
                  ) : (
                    <ul>
                      {workspace.savedComparisons.map((sc) => (
                        <li key={sc.id} className="ws-row">
                          <span>{sc.name} ({sc.cardIds.length} cards)</span>
                          <button type="button" onClick={() => onLoadComparison(sc.cardIds)}>Load in Arena</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="battle-card">
                  <h4>Recently Explored ({workspace.recentlyExploredIds.length})</h4>
                  {workspace.recentlyExploredIds.length === 0 ? (
                    <p>Open any card’s MITC details to track recently explored products.</p>
                  ) : (
                    <ul>
                      {workspace.recentlyExploredIds.map((id) => {
                        const c = cards.find((item) => item.id === id)
                        return c ? <li key={id}><a href={`#card-${c.id}`}>{c.name}</a></li> : null
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'assistant' && (
            <div className="assistant-panel">
              <p className="directory-category-note">
                Retrieval-grounded financial information assistant powered strictly by SwipeIQ’s verified card database and deterministic calculators—no paid external AI API required and no invented data.
              </p>
              <div className="assistant-prompts" role="group" aria-label="Sample questions">
                {[
                  'Which verified cards support RuPay credit card payments on UPI?',
                  'Which verified cards are genuinely lifetime free?',
                  'What are the latest verified lounge and SBI Cashback changes?',
                  'Which card has the highest estimated net rewards for my spending?',
                  'What happens when I do not repay my credit card in full?',
                ].map((sample) => (
                  <button key={sample} type="button" className="dir-btn-secondary" onClick={() => setQuery(sample)}>
                    {sample}
                  </button>
                ))}
              </div>
              <label className="assistant-input-row">
                <span className="sr-only">Ask SwipeIQ a verified card question</span>
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Ask about RuPay UPI, fees, lounge rules, or interest..."
                />
              </label>
              <div className="assistant-reply" aria-live="polite">
                <p><strong>{assistantReply.answer}</strong></p>
                {assistantReply.bullets.length > 0 && (
                  <ul>{assistantReply.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                )}
                {assistantReply.limitationNote && <p className="disclosure">{assistantReply.limitationNote}</p>}
                {assistantReply.citations.length > 0 && (
                  <div className="assistant-citations">
                    <span>Verified sources:</span>
                    {assistantReply.citations.map((cit) => (
                      <a key={cit.label + cit.url} href={cit.url} target="_blank" rel="noopener noreferrer">
                        {cit.label} (Verified {formatISTDate(cit.lastVerified)}) ↗
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
