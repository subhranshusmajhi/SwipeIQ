import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  cards,
  catalogStats,
  formatFeeWithGst,
  formatForeignFee,
  formatINR,
  formatISTDate,
  networks,
} from '../data/cards'
import { fintechPartnerDisclosure, issuers } from '../data/issuers'
import { freshnessStatus } from '../data/changes'
import type { CardSubCategory, IndianCard, Network, ProductCategory } from '../data/types'
import { cardImage } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'

type DirectoryTab = ProductCategory | 'issuers'

const categoryTabs: ReadonlyArray<{ id: DirectoryTab; label: string; description: string }> = [
  { id: 'credit', label: 'Credit Cards', description: 'Unsecured & FD-backed revolving credit lines regulated by RBI.' },
  { id: 'debit', label: 'Debit Cards', description: 'Account-linked cards spending directly from your bank balance (never compared as identical to credit cards).' },
  { id: 'prepaid-forex', label: 'Forex & Prepaid', description: 'Pre-loaded multi-currency travel cards with locked load-time exchange rates.' },
  { id: 'charge', label: 'Charge Cards', description: 'Cards with no preset limit requiring 100% monthly repayment (revolving credit disallowed).' },
  { id: 'issuers', label: 'Issuers Registry (22)', description: 'Public, private, small finance, foreign & card-subsidiary issuers researched across India.' },
]

const featureFilters: ReadonlyArray<{ id: CardSubCategory | 'all' | 'zero-forex' | 'lounge'; label: string }> = [
  { id: 'all', label: 'All features' },
  { id: 'lifetime-free', label: 'Lifetime Free (₹0)' },
  { id: 'rupay-upi', label: 'RuPay on UPI' },
  { id: 'cashback', label: 'Cashback' },
  { id: 'travel', label: 'Travel & Miles' },
  { id: 'shopping', label: 'Online Shopping' },
  { id: 'dining', label: 'Dining & Grocery' },
  { id: 'fuel', label: 'Fuel' },
  { id: 'zero-forex', label: '0% Forex Markup' },
  { id: 'lounge', label: 'Airport Lounge' },
  { id: 'secured-fd', label: 'FD-Backed Secured' },
  { id: 'student-accessible', label: 'Student-Accessible' },
]

const sortOptions = [
  { id: 'featured', label: 'Verified default' },
  { id: 'fee-asc', label: 'Annual fee: low to high' },
  { id: 'reward-desc', label: 'Base reward rate: high to low' },
  { id: 'forex-asc', label: 'Forex markup: low to high' },
] as const

type SortId = (typeof sortOptions)[number]['id']

function issuerBadge(issuerId: string): { code: string; color: string } {
  const match = issuers.find((i) => i.id === issuerId)
  return match ? { code: match.shortCode, color: match.accentColor } : { code: 'IN', color: '#334155' }
}

function feeLabelBadge(card: IndianCard): { text: string; tone: 'ltf' | 'waiver' | 'paid' | 'linked' } {
  if (card.feeStructure === 'lifetime-free') return { text: 'Lifetime Free (₹0)', tone: 'ltf' }
  if (card.feeStructure === 'first-year-free-promo') return { text: 'First-Year Free Promo', tone: 'waiver' }
  if (card.feeStructure === 'account-linked') return { text: 'Account-Linked', tone: 'linked' }
  if (card.annualFeeWaiverSpend) return { text: `Waived at ${formatINR(card.annualFeeWaiverSpend)}/yr`, tone: 'waiver' }
  return { text: 'No Spend Waiver', tone: 'paid' }
}

interface CardDirectoryProps {
  compareIds: readonly string[]
  favoriteIds: readonly string[]
  onToggleCompare: (cardId: string) => void
  onToggleFavorite: (cardId: string) => void
  onInspectCard: (cardId: string) => void
}

function CardFlipArt({ card }: { card: IndianCard }) {
  const [back, setBack] = useState(false)
  return (
    <figure className="sample-artwork-wrap">
      <button
        type="button"
        className="sample-artwork-toggle"
        aria-label={`Flip illustrative card for ${card.name}`}
        aria-pressed={back}
        onClick={() => setBack((prev) => !prev)}
      >
        <span className="sample-artwork-turn" aria-hidden="true">
          <img src={cardImage(card.network, false)} alt="" width="1024" height="646" loading="lazy" decoding="async" />
          <img src={cardImage(card.network, true)} alt="" width="1024" height="646" loading="lazy" decoding="async" />
        </span>
      </button>
      <figcaption className="sample-artwork-caption">Illustrative card design. Actual issuer artwork may differ.</figcaption>
    </figure>
  )
}

export function CardDirectory({
  compareIds,
  favoriteIds,
  onToggleCompare,
  onToggleFavorite,
  onInspectCard,
}: CardDirectoryProps) {
  const [activeTab, setActiveTab] = useState<DirectoryTab>('credit')
  const [query, setQuery] = useState('')
  const [networkFilter, setNetworkFilter] = useState<Network | 'all'>('all')
  const [issuerFilter, setIssuerFilter] = useState<string>('all')
  const [featureFilter, setFeatureFilter] = useState<string>('all')
  const [maxFee, setMaxFee] = useState<string>('all')
  const [sortBy, setSortBy] = useState<SortId>('featured')
  const [shareNote, setShareNote] = useState('')

  // Read shareable filter parameters from URL on client mount
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search)
      const cat = params.get('cat')
      const net = params.get('net')
      const feat = params.get('feat')
      const q = params.get('q')
      if (cat && categoryTabs.some((t) => t.id === cat)) setActiveTab(cat as DirectoryTab)
      if (net && networks.includes(net as Network)) setNetworkFilter(net as Network)
      if (feat && featureFilters.some((f) => f.id === feat)) setFeatureFilter(feat)
      if (q) setQuery(q)
    } catch {
      // Ignore malformed query strings.
    }
  }, [])

  const categoryCards = useMemo(
    () => (activeTab === 'issuers' ? [] : cards.filter((c) => c.productCategory === activeTab)),
    [activeTab],
  )

  const filteredCards = useMemo(() => {
    const qLower = query.trim().toLowerCase()
    const feeLimit = maxFee === 'all' ? Number.POSITIVE_INFINITY : Number(maxFee)

    const list = categoryCards.filter((card) => {
      if (networkFilter !== 'all' && card.network !== networkFilter) return false
      if (issuerFilter !== 'all' && card.issuerId !== issuerFilter) return false
      if (card.annualFee !== null && card.annualFee > feeLimit) return false

      if (featureFilter === 'zero-forex' && card.foreignTransactionFee !== 0) return false
      else if (
        featureFilter === 'lounge' &&
        card.domesticAirportLounge.visitsPerYear !== null &&
        (card.domesticAirportLounge.visitsPerYear ?? 0) === 0
      ) {
        return false
      } else if (
        featureFilter !== 'all' &&
        featureFilter !== 'zero-forex' &&
        featureFilter !== 'lounge' &&
        !card.subCategories.includes(featureFilter as CardSubCategory)
      ) {
        return false
      }

      if (qLower) {
        const hay = `${card.name} ${card.issuer} ${card.coBrandPartner ?? ''} ${card.rewardsSummary} ${card.network} ${card.subCategories.join(' ')}`.toLowerCase()
        if (!hay.includes(qLower)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'fee-asc') return (a.annualFee ?? 999999) - (b.annualFee ?? 999999)
      if (sortBy === 'reward-desc') return (b.baseRewardRatePct ?? 0) - (a.baseRewardRatePct ?? 0)
      if (sortBy === 'forex-asc') return (a.foreignTransactionFee ?? 99) - (b.foreignTransactionFee ?? 99)
      return 0
    })
  }, [categoryCards, query, networkFilter, issuerFilter, featureFilter, maxFee, sortBy])

  function copyShareLink() {
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('cat', activeTab)
      if (networkFilter !== 'all') url.searchParams.set('net', networkFilter)
      else url.searchParams.delete('net')
      if (featureFilter !== 'all') url.searchParams.set('feat', featureFilter)
      else url.searchParams.delete('feat')
      if (query.trim()) url.searchParams.set('q', query.trim())
      else url.searchParams.delete('q')
      url.hash = 'directory'
      window.history.replaceState({}, '', url.toString())
      navigator.clipboard?.writeText(url.toString())
      setShareNote('Filter link updated & copied.')
    } catch {
      setShareNote('Filter URL updated in address bar.')
    }
  }

  return (
    <section className="section sample-section" id="directory" aria-labelledby="directory-title">
      <div className="container">
        <div className="directory-header">
          <div>
            <p className="eyebrow">Scene 05 · Verified Indian Card Directory</p>
            <h2 className="section-title" id="directory-title">Explore India’s verified cards &amp; issuers.</h2>
            <p className="directory-lead">
              Credit cards, debit cards, charge cards, and forex cards are separated by product category so obligations are never conflated.
            </p>
          </div>
          <div className="directory-coverage-pill" aria-label="Database verification coverage">
            <span><strong>{catalogStats.issuersResearched}</strong> issuers researched</span>
            <span><strong>{catalogStats.productsIdentified}</strong> products tracked</span>
            <span><strong>{catalogStats.productsVerified}</strong> fully verified · <strong>{catalogStats.productsPartiallyVerified}</strong> partial MITC</span>
          </div>
        </div>

        <div className="directory-tabs" role="tablist" aria-label="Product categories">
          {categoryTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className="directory-tab"
              onClick={() => {
                setActiveTab(tab.id)
                setFeatureFilter('all')
              }}
            >
              {tab.label}
              {tab.id !== 'issuers' && (
                <span className="directory-tab-count">
                  {cards.filter((c) => c.productCategory === tab.id).length}
                </span>
              )}
            </button>
          ))}
        </div>

        <p className="directory-category-note">
          {categoryTabs.find((t) => t.id === activeTab)?.description}
        </p>

        {activeTab === 'issuers' ? (
          <div className="issuers-panel">
            <div className="fintech-disclosure-box">
              <h3>Fintech Co-brand Transparency</h3>
              <p>{fintechPartnerDisclosure.summary}</p>
              <ul className="fintech-partner-grid">
                {fintechPartnerDisclosure.examples.map((ex) => (
                  <li key={ex.distributor}>
                    <strong>{ex.distributor}</strong> → Regulated issuer: <span>{ex.actualIssuer}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="issuers-grid">
              {issuers.map((iss) => (
                <article key={iss.id} className="issuer-card">
                  <div className="issuer-card-top">
                    <span className="sample-issuer-badge" style={{ '--issuer-tone': iss.accentColor } as CSSProperties} aria-hidden="true">
                      {iss.shortCode}
                    </span>
                    <div>
                      <h4>{iss.name}</h4>
                      <p className="issuer-meta">{iss.category} · <code>{iss.officialDomain}</code></p>
                    </div>
                  </div>
                  <p className="issuer-notes">{iss.notes}</p>
                  <div className="issuer-stats">
                    <span>Identified: {iss.productsIdentifiedCount}</span>
                    <span>Verified in SwipeIQ: {iss.productsVerifiedCount}</span>
                    <span className={`issuer-status issuer-status--${iss.researchStatus}`}>
                      {iss.researchStatus.replace(/-/g, ' ')}
                    </span>
                  </div>
                  <div className="issuer-links">
                    <a href={iss.cardsPortalUrl} target="_blank" rel="noopener noreferrer">Official Cards Portal ↗</a>
                    <a href={iss.mitcPortalUrl} target="_blank" rel="noopener noreferrer">MITC / Terms ↗</a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="directory-filters" role="search" aria-label="Filter payment cards">
              <label className="dir-field">
                <span>Search cards, perks or banks</span>
                <input
                  type="search"
                  placeholder="e.g. RuPay UPI, Swiggy, zero forex, FD"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              <label className="dir-field">
                <span>Network</span>
                <select value={networkFilter} onChange={(e) => setNetworkFilter(e.target.value as Network | 'all')}>
                  <option value="all">All 4 networks</option>
                  {networks.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </label>
              <label className="dir-field">
                <span>Issuer</span>
                <select value={issuerFilter} onChange={(e) => setIssuerFilter(e.target.value)}>
                  <option value="all">All issuers</option>
                  {issuers
                    .filter((iss) => categoryCards.some((c) => c.issuerId === iss.id))
                    .map((iss) => <option key={iss.id} value={iss.id}>{iss.name}</option>)}
                </select>
              </label>
              <label className="dir-field">
                <span>Feature / segment</span>
                <select value={featureFilter} onChange={(e) => setFeatureFilter(e.target.value)}>
                  {featureFilters.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
                </select>
              </label>
              <label className="dir-field">
                <span>Max annual fee</span>
                <select value={maxFee} onChange={(e) => setMaxFee(e.target.value)}>
                  <option value="all">Any fee</option>
                  <option value="0">₹0 (Lifetime Free)</option>
                  <option value="1000">Up to ₹1,000 + GST</option>
                  <option value="3000">Up to ₹3,000 + GST</option>
                </select>
              </label>
              <label className="dir-field">
                <span>Sort by</span>
                <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortId)}>
                  {sortOptions.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              </label>
            </div>

            <div className="directory-status-bar">
              <p role="status" aria-live="polite">
                Showing <strong>{filteredCards.length}</strong> of {categoryCards.length} verified {activeTab} product(s).
              </p>
              <div className="directory-status-actions">
                <button type="button" className="dir-btn-secondary" onClick={copyShareLink}>Share filter link</button>
                <button
                  type="button"
                  className="dir-btn-secondary"
                  onClick={() => {
                    setQuery('')
                    setNetworkFilter('all')
                    setIssuerFilter('all')
                    setFeatureFilter('all')
                    setMaxFee('all')
                    setSortBy('featured')
                    setShareNote('')
                  }}
                >
                  Clear filters
                </button>
                {shareNote && <span className="dir-share-note" aria-live="polite">{shareNote}</span>}
              </div>
            </div>

            {filteredCards.length === 0 ? (
              <div className="directory-empty">
                <p>No cards in this category match those filters. Try widening the fee cap or clearing feature filters.</p>
              </div>
            ) : (
              <div className="sample-list">
                {filteredCards.map((card) => {
                  const badge = issuerBadge(card.issuerId)
                  const feeBadge = feeLabelBadge(card)
                  const fresh = freshnessStatus(card.lastVerified)
                  const inCompare = compareIds.includes(card.id)
                  const isFav = favoriteIds.includes(card.id)

                  return (
                    <article
                      className="sample-card"
                      id={`card-${card.id}`}
                      key={card.id}
                      data-network={card.network}
                      tabIndex={-1}
                    >
                      <CardFlipArt card={card} />

                      <div className="sample-card-copy">
                        <div className="sample-badge-row">
                          <p className="eyebrow sample-network"><NetworkIdentity network={card.network} /></p>
                          <span className={`fee-pill fee-pill--${feeBadge.tone}`}>{feeBadge.text}</span>
                          {card.rupayUpiSupport && <span className="fee-pill fee-pill--upi">UPI Enabled</span>}
                          <span className={`verify-pill verify-pill--${card.verificationStatus}`}>
                            {card.verificationStatus === 'verified' ? 'Official MITC Verified' : 'Partial MITC / Protected'}
                          </span>
                        </div>

                        <h3>{card.name}</h3>
                        <p className="sample-issuer">
                          <span className="sample-issuer-badge" style={{ '--issuer-tone': badge.color } as CSSProperties} aria-hidden="true">
                            {badge.code}
                          </span>
                          <span>{card.issuer}{card.coBrandPartner ? ` · Co-brand: ${card.coBrandPartner}` : ''}</span>
                        </p>

                        <dl className="sample-facts">
                          <div>
                            <dt>Finance charge</dt>
                            <dd>
                              {card.monthlyFinanceCharge === null
                                ? card.productCategory === 'charge'
                                  ? 'N/A (Full monthly payment)'
                                  : 'N/A (Debit / Prepaid)'
                                : `${card.monthlyFinanceCharge}%/mo (${card.annualizedFinanceCharge}% p.a.)`}
                            </dd>
                          </div>
                          <div>
                            <dt>Forex markup</dt>
                            <dd>{formatForeignFee(card.foreignTransactionFee)}{card.foreignTransactionFee ? ' + 18% GST' : ''}</dd>
                          </div>
                          <div className="sample-rewards">
                            <dt>Rewards &amp; caps</dt>
                            <dd>{card.rewardsSummary}</dd>
                          </div>
                        </dl>

                        <div className="sample-catches" aria-label="Material restrictions and catches">
                          <p className="sample-catches-title">What’s the catch? (Always visible)</p>
                          <ul>
                            {card.keyCatches.map((item) => <li key={item}>{item}</li>)}
                          </ul>
                        </div>

                        <details className="sample-details" onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) onInspectCard(card.id) }}>
                          <summary>Full MITC fee schedule, lounge rules, UPI &amp; eligibility</summary>
                          <div className="sample-details-grid">
                            <div>
                              <h4>Fees &amp; Charges</h4>
                              <ul>
                                <li>Joining fee: {formatFeeWithGst(card.joiningFee, card.gstApplicable)}</li>
                                <li>Annual fee: {formatFeeWithGst(card.annualFee, card.gstApplicable)}</li>
                                <li>Waiver: {card.annualFeeWaiver}</li>
                                <li>Late payment: {card.latePaymentCharges}</li>
                                <li>Cash advance: {card.cashAdvanceFee}</li>
                                <li>Interest-free window: {card.interestFreePeriodDays}</li>
                                {card.atmWithdrawalLimitDaily && <li>ATM limit: {card.atmWithdrawalLimitDaily}</li>}
                                {card.posOnlineLimitDaily && <li>PoS/Online limit: {card.posOnlineLimitDaily}</li>}
                              </ul>
                            </div>
                            <div>
                              <h4>Lounge, UPI &amp; Eligibility</h4>
                              <ul>
                                <li>Domestic lounge: {card.domesticAirportLounge.spendCondition}</li>
                                <li>International lounge: {card.internationalAirportLounge.spendCondition}</li>
                                <li>RuPay UPI: {card.rupayUpiSupport ? `${card.upiEligibleApps} — ${card.upiRewardRules}` : 'Not supported'}</li>
                                <li>Exclusions: {card.excludedCategories.join(', ')}</li>
                                <li>Min age / Income: {card.minAge} · {card.incomeRequirement}</li>
                                {card.fdRequirement !== 'Not required' && <li>FD Requirement: {card.fdRequirement}</li>}
                              </ul>
                            </div>
                          </div>
                          {card.verificationNote && <p className="disclosure">Verification note: {card.verificationNote}</p>}
                        </details>
                      </div>

                      <div className="sample-card-action">
                        <div>
                          <p className="eyebrow">Annual fee</p>
                          <p className="sample-fee">{formatINR(card.annualFee)}</p>
                          <p className="sample-note">
                            {card.annualFee === 0 ? '₹0 annual fee' : card.gstApplicable ? '+ 18% GST' : 'Incl. tax'}
                          </p>
                        </div>

                        <button
                          type="button"
                          className="button sample-compare-btn"
                          aria-pressed={inCompare}
                          onClick={() => onToggleCompare(card.id)}
                        >
                          {inCompare ? 'In Arena ✓' : '+ Compare'}
                        </button>

                        <button
                          type="button"
                          className="sample-fav-btn"
                          aria-pressed={isFav}
                          onClick={() => onToggleFavorite(card.id)}
                        >
                          {isFav ? '★ Saved' : '☆ Save'}
                        </button>

                        <a
                          className="button sample-apply"
                          href={card.applicationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Official Page for ${card.name} (opens in a new tab)`}
                        >
                          Official Page ↗
                        </a>

                        <div className="sample-source">
                          <a href={card.officialProductUrl} target="_blank" rel="noopener noreferrer">Official Product Page</a>
                          {card.mitcUrl ? (
                            <a href={card.mitcUrl} target="_blank" rel="noopener noreferrer">Official MITC / Terms</a>
                          ) : (
                            <span className="stale-warning">Official MITC link unavailable</span>
                          )}
                          <p>
                            Last Verified: <time dateTime={card.lastVerified}>{formatISTDate(card.lastVerified)}</time>
                            {fresh === 'stale' && <span className="stale-warning"> · Review overdue</span>}
                          </p>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
