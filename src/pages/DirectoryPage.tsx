import { useEffect, useMemo, useState } from 'react'
import { cards, formatFeeWithGst, formatForeignFee, formatINR, formatISTDate, networks } from '../data/cards'
import { issuers } from '../data/issuers'
import type { Network, ProductCategory } from '../data/types'
import { searchCardsWithTolerance } from '../lib/search'
import { CardArtwork } from '../components/CardArtwork'
import { IssuerIdentity } from '../components/IssuerIdentity'
import { NetworkIdentity } from '../components/NetworkIdentity'
import { RouteLink } from '../components/SiteChrome'

type DirectoryCategory =
  | 'all'
  | 'credit'
  | 'debit'
  | 'secured-fd'
  | 'rupay-upi'
  | 'business'
  | 'charge'
  | 'prepaid-forex'

const categoryTabs: ReadonlyArray<{ id: DirectoryCategory; label: string; notice: string }> = [
  { id: 'all', label: 'All Verified', notice: 'Note: Credit, Debit, Charge, and Forex cards follow distinct RBI rules and repayment obligations.' },
  { id: 'credit', label: 'Credit Cards', notice: 'Unsecured & FD-backed revolving credit lines regulated by RBI.' },
  { id: 'debit', label: 'Debit Cards', notice: 'Account-linked cards spending directly from your bank balance (not comparable as revolving credit).' },
  { id: 'secured-fd', label: 'Secured FD Cards', notice: 'Fixed-deposit backed credit cards accessible without prior CIBIL score.' },
  { id: 'rupay-upi', label: 'RuPay UPI Credit', notice: 'NPCI RuPay credit cards verified for Scan & Pay merchant UPI transactions.' },
  { id: 'business', label: 'Business Cards', notice: 'Commercial credit cards tailored for MSME, GST/IT payments, and business expenses.' },
  { id: 'charge', label: 'Charge Cards', notice: '100% statement due monthly; revolving credit is disallowed.' },
  { id: 'prepaid-forex', label: 'Forex & Prepaid', notice: 'Pre-funded multi-currency travel cards; cannot be used for domestic INR transactions.' },
]

interface DirectoryPageProps {
  compareIds: readonly string[]
  favoriteIds: readonly string[]
  onToggleCompare: (cardId: string) => void
  onToggleFavorite: (cardId: string) => void
}

export function DirectoryPage({
  compareIds,
  favoriteIds,
  onToggleCompare,
  onToggleFavorite,
}: DirectoryPageProps) {
  const [cat, setCat] = useState<DirectoryCategory>('all')
  const [query, setQuery] = useState('')
  const [network, setNetwork] = useState<Network | 'all'>('all')
  const [issuerId, setIssuerId] = useState('all')
  const [maxAnnualFee, setMaxAnnualFee] = useState('all')
  const [joiningFreeOnly, setJoiningFreeOnly] = useState(false)
  const [benefitFilter, setBenefitFilter] = useState('all')
  const [eligibilityFilter, setEligibilityFilter] = useState('all')
  const [forexFilter, setForexFilter] = useState('all')
  const [sortBy, setSortBy] = useState<'verified' | 'fee-asc' | 'forex-asc'>('verified')
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list')

  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search)
      const q = p.get('q')
      const feat = p.get('feat')
      const tab = p.get('cat')
      if (q) setQuery(q)
      if (tab && categoryTabs.some((t) => t.id === tab)) setCat(tab as DirectoryCategory)
      if (feat === 'rupay-upi') setCat('rupay-upi')
      else if (feat === 'secured-fd') setCat('secured-fd')
      else if (feat === 'business') setCat('business')
      else if (feat === 'lifetime-free') setMaxAnnualFee('0')
      else if (feat === 'zero-forex') setForexFilter('0')
      else if (feat) setBenefitFilter(feat)
    } catch {
      // Ignore query params errors
    }
  }, [])

  const filtered = useMemo(() => {
    const baseHits = searchCardsWithTolerance(cards, query)
    return baseHits
      .map((h) => h.card)
      .filter((c) => {
        if (cat === 'credit' && c.productCategory !== 'credit') return false
        if (cat === 'debit' && c.productCategory !== 'debit') return false
        if (cat === 'charge' && c.productCategory !== 'charge') return false
        if (cat === 'prepaid-forex' && c.productCategory !== 'prepaid-forex') return false
        if (cat === 'secured-fd' && !c.subCategories.includes('secured-fd')) return false
        if (cat === 'rupay-upi' && !c.rupayUpiSupport) return false
        if (cat === 'business' && !c.subCategories.includes('business')) return false

        if (network !== 'all' && c.network !== network) return false
        if (issuerId !== 'all' && c.issuerId !== issuerId) return false
        if (joiningFreeOnly && c.joiningFee !== 0) return false
        if (maxAnnualFee !== 'all' && (c.annualFee === null || c.annualFee > Number(maxAnnualFee))) return false
        if (forexFilter === '0' && c.foreignTransactionFee !== 0) return false

        if (benefitFilter === 'lounge' && c.domesticAirportLounge.visitsPerYear === 0) return false
        if (benefitFilter !== 'all' && benefitFilter !== 'lounge' && !c.subCategories.includes(benefitFilter as never)) {
          return false
        }

        if (eligibilityFilter === 'no-income-fd' && c.fdRequirement === 'Not required') return false
        if (eligibilityFilter === 'student' && !c.subCategories.includes('student-accessible')) return false

        return true
      })
      .sort((a, b) => {
        if (sortBy === 'fee-asc') return (a.annualFee ?? 99999) - (b.annualFee ?? 99999)
        if (sortBy === 'forex-asc') return (a.foreignTransactionFee ?? 99) - (b.foreignTransactionFee ?? 99)
        return 0
      })
  }, [cat, query, network, issuerId, maxAnnualFee, joiningFreeOnly, benefitFilter, eligibilityFilter, forexFilter, sortBy])

  const activeCategoryMeta = categoryTabs.find((t) => t.id === cat) ?? categoryTabs[0]

  return (
    <div className="sq-container" style={{ paddingBlock: '36px 64px' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 20 }}>
        <div>
          <span className="sq-eyebrow">Indian Payment Card Directory · Official MITC Linked</span>
          <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 3.6vw, 48px)', marginBottom: 8 }}>
            Verified Indian Payment Cards
          </h1>
          <p className="sq-muted" style={{ maxWidth: '64ch', margin: 0 }}>
            Credit cards, debit cards, charge cards, business cards, FD-backed cards, and forex cards are separated so terms are never misrepresented.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="sq-btn sq-btn--secondary"
            aria-pressed={viewMode === 'list'}
            onClick={() => setViewMode('list')}
          >
            List View
          </button>
          <button
            type="button"
            className="sq-btn sq-btn--secondary"
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
          >
            Grid View
          </button>
        </div>
      </header>

      <div className="sq-tablist" role="tablist" aria-label="Product category separation tabs">
        {categoryTabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            className="sq-tab"
            aria-selected={cat === t.id}
            onClick={() => setCat(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <p className="sq-muted" style={{ fontSize: 13.5, marginBottom: 16 }}>{activeCategoryMeta.notice}</p>

      <div className="sq-filter-bar" role="search" aria-label="Filter Indian cards">
        <label className="sq-field">
          <span>Search (typo-tolerant)</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g. sbi cashbak, upi, swigy..."
          />
        </label>

        <label className="sq-field">
          <span>Issuer Bank / NBFC</span>
          <select value={issuerId} onChange={(e) => setIssuerId(e.target.value)}>
            <option value="all">All verified issuers</option>
            {issuers
              .filter((iss) => cards.some((c) => c.issuerId === iss.id))
              .map((iss) => (
                <option key={iss.id} value={iss.id}>{iss.name}</option>
              ))}
          </select>
        </label>

        <label className="sq-field">
          <span>Payment Network</span>
          <select value={network} onChange={(e) => setNetwork(e.target.value as Network | 'all')}>
            <option value="all">All 4 networks</option>
            {networks.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>

        <label className="sq-field">
          <span>Max Annual Fee (excl. GST)</span>
          <select value={maxAnnualFee} onChange={(e) => setMaxAnnualFee(e.target.value)}>
            <option value="all">Any fee tier</option>
            <option value="0">₹0 (Lifetime Free)</option>
            <option value="500">Up to ₹500</option>
            <option value="1500">Up to ₹1,500</option>
            <option value="5000">Up to ₹5,000</option>
          </select>
        </label>

        <label className="sq-field">
          <span>Benefit Focus</span>
          <select value={benefitFilter} onChange={(e) => setBenefitFilter(e.target.value)}>
            <option value="all">All benefits</option>
            <option value="cashback">Cashback</option>
            <option value="travel">Travel &amp; Miles</option>
            <option value="shopping">Online Shopping</option>
            <option value="dining">Dining &amp; Grocery</option>
            <option value="fuel">Fuel Surcharge Waiver</option>
            <option value="lounge">Airport Lounge Access</option>
          </select>
        </label>

        <label className="sq-field">
          <span>Forex Markup</span>
          <select value={forexFilter} onChange={(e) => setForexFilter(e.target.value)}>
            <option value="all">Any forex fee</option>
            <option value="0">0% Zero Forex Markup</option>
          </select>
        </label>

        <label className="sq-field">
          <span>Eligibility / Requirement</span>
          <select value={eligibilityFilter} onChange={(e) => setEligibilityFilter(e.target.value)}>
            <option value="all">All eligibility rules</option>
            <option value="no-income-fd">FD-Backed (No Income Proof)</option>
            <option value="student">Student-Accessible</option>
          </select>
        </label>

        <label className="sq-field">
          <span>Sort By</span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as 'verified' | 'fee-asc' | 'forex-asc')}>
            <option value="verified">Verified default</option>
            <option value="fee-asc">Annual fee: Low to high</option>
            <option value="forex-asc">Forex markup: Low to high</option>
          </select>
        </label>

        <label style={{ gridColumn: '1 / -1', display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 13.5, cursor: 'pointer' }}>
          <input type="checkbox" checked={joiningFreeOnly} onChange={(e) => setJoiningFreeOnly(e.target.checked)} />
          <span>₹0 Joining Fee only</span>
        </label>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, fontSize: 14 }}>
        <p role="status" aria-live="polite" style={{ margin: 0 }}>
          Showing <strong>{filtered.length}</strong> of {cards.length} verified Indian products.
        </p>
        <button
          type="button"
          className="sq-btn sq-btn--ghost"
          onClick={() => {
            setCat('all')
            setQuery('')
            setNetwork('all')
            setIssuerId('all')
            setMaxAnnualFee('all')
            setJoiningFreeOnly(false)
            setBenefitFilter('all')
            setEligibilityFilter('all')
            setForexFilter('all')
          }}
        >
          Reset all filters
        </button>
      </div>

      <div className={viewMode === 'grid' ? 'sq-dir-grid' : 'sq-dir-list'}>
        {filtered.map((card) => {
          const inCompare = compareIds.includes(card.id)
          const isSaved = favoriteIds.includes(card.id)

          return (
            <article key={card.id} id={`dir-card-${card.id}`} className="sq-card-listing">
              <CardArtwork card={card} />

              <div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  <span className="sq-pill sq-pill--cobalt"><NetworkIdentity network={card.network} /></span>
                  <span className="sq-pill sq-pill--slate">{card.productCategory.toUpperCase()}</span>
                  {card.rupayUpiSupport && <span className="sq-pill sq-pill--emerald">RuPay UPI Ready</span>}
                  <span className={`sq-pill ${card.verificationStatus === 'verified' ? 'sq-pill--emerald' : 'sq-pill--amber'}`}>
                    {card.verificationStatus === 'verified' ? 'MITC Verified' : 'Partial MITC'}
                  </span>
                </div>

                <h2 style={{ fontFamily: 'var(--serif)', fontSize: 22, margin: '0 0 6px' }}>
                  <RouteLink to={`/cards/${card.id}`} style={{ textDecoration: 'none', color: 'var(--text)' }}>
                    {card.name}
                  </RouteLink>
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px 12px', marginBottom: 10 }}>
                  <IssuerIdentity card={card} compact />
                  <span className="sq-muted" style={{ fontSize: 13 }}>
                    Joining: <strong>{formatFeeWithGst(card.joiningFee, card.gstApplicable)}</strong> · Annual: <strong>{formatFeeWithGst(card.annualFee, card.gstApplicable)}</strong> · Forex: <strong>{formatForeignFee(card.foreignTransactionFee)}</strong>
                  </span>
                </div>

                <p style={{ fontSize: 14, margin: '0 0 10px' }}>{card.rewardsSummary}</p>

                <div className="sq-catch-box">
                  <strong>Important Restrictions &amp; Catches</strong>
                  <ul>
                    {card.keyCatches.slice(0, 2).map((c) => <li key={c}>{c}</li>)}
                  </ul>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <RouteLink to={`/cards/${card.id}`} className="sq-btn">
                      View details →
                    </RouteLink>
                    <button
                      type="button"
                      className="sq-btn sq-btn--secondary"
                      aria-pressed={inCompare}
                      onClick={() => onToggleCompare(card.id)}
                    >
                      {inCompare ? 'In Compare ✓' : '+ Compare'}
                    </button>
                    <button
                      type="button"
                      className="sq-btn sq-btn--ghost"
                      aria-pressed={isSaved}
                      onClick={() => onToggleFavorite(card.id)}
                    >
                      {isSaved ? '★ Saved' : '☆ Save'}
                    </button>
                  </div>

                  <span className="sq-muted" style={{ fontSize: 12 }}>
                    Last Verified: <time dateTime={card.lastVerified}>{formatISTDate(card.lastVerified)}</time> · Checked: {formatISTDate(card.lastChecked ?? card.lastVerified)}
                  </span>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
