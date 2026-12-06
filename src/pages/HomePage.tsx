import { useMemo, useState } from 'react'
import { cards, catalogStats, formatFeeWithGst, formatINR, formatISTDate } from '../data/cards'
import { policyChanges } from '../data/changes'
import { educationTopics } from '../data/education'
import { computeRealValue } from '../lib/realValueEngine'
import { navigate } from '../lib/router'
import { searchCardsWithTolerance } from '../lib/search'
import { CardArtwork } from '../components/CardArtwork'
import { Hero3DWidget } from '../components/Hero3DWidget'
import { RouteLink } from '../components/SiteChrome'

const spendingQuickLinks = [
  { label: 'Online Shopping', slug: '/cards?feat=shopping', desc: 'Amazon, Flipkart & 5% online MCC cards' },
  { label: 'RuPay Credit on UPI', slug: '/cards?feat=rupay-upi', desc: 'Verified P2M Scan & Pay cards' },
  { label: 'Dining & Food Delivery', slug: '/cards?feat=dining', desc: 'Swiggy, Zomato & grocery multipliers' },
  { label: 'Travel & Zero Forex', slug: '/cards?feat=zero-forex', desc: '0% markup & airmile cards' },
  { label: 'Lifetime Free (₹0)', slug: '/cards?feat=lifetime-free', desc: 'Zero joining & zero renewal fee' },
  { label: 'FD-Backed Secured', slug: '/cards?feat=secured-fd', desc: 'Starter & student cards backed by FD' },
  { label: 'Business & GST', slug: '/cards?feat=business', desc: 'Commercial cards for SME & tax bills' },
]

const popularComparisons = [
  {
    title: 'Online Cashback Showdown',
    ids: ['sbi-cashback', 'hdfc-millennia', 'icici-amazon-pay'],
    summary: 'SBI Cashback (5% capped at ₹2k online) vs Millennia vs Amazon Pay ICICI LTF.',
  },
  {
    title: 'Zero-Forex Travel Matchup',
    ids: ['federal-scapia', 'au-ixigo', 'idfc-first-wealth'],
    summary: '0% forex LTF cards compared on lounge spend gates (₹20k/mo vs ₹1k txn vs ₹20k/qtr).',
  },
  {
    title: 'RuPay UPI Everyday Pairings',
    ids: ['hdfc-tata-neu-infinity', 'icici-coral-rupay', 'yes-klick-rupay'],
    summary: 'P2M QR reward rates, NeuCoins ecosystem lock-in vs Kiwi cashback.',
  },
]

export function HomePage() {
  const [searchQuery, setSearchQuery] = useState('')
  const [monthlySpend, setMonthlySpend] = useState(35000)
  const [previewCardId, setPreviewCardId] = useState('sbi-cashback')

  const hits = useMemo(() => {
    if (!searchQuery.trim()) return []
    return searchCardsWithTolerance(cards, searchQuery).slice(0, 6)
  }, [searchQuery])

  const previewCard = cards.find((c) => c.id === previewCardId) ?? cards[0]
  const realValue = useMemo(
    () =>
      computeRealValue(previewCard, {
        monthlySpend: {
          onlineShopping: Math.round(monthlySpend * 0.4),
          diningGroceries: Math.round(monthlySpend * 0.25),
          utilitiesBills: Math.round(monthlySpend * 0.1),
          upiMerchants: Math.round(monthlySpend * 0.15),
          fuel: 0,
          travelPortal: Math.round(monthlySpend * 0.1),
          generalOffline: 0,
          excludedSpend: 0,
        },
        annualForeignSpendInr: 25000,
      }),
    [previewCard, monthlySpend],
  )

  return (
    <>
      <section className="sq-hero" aria-labelledby="hero-h1">
        <div className="sq-container sq-hero__grid">
          <div>
            <span className="sq-eyebrow">Independent Indian Card Intelligence · INR + 18% GST</span>
            <h1 id="hero-h1" className="sq-h1">
              Find your card.<br />Know its real value.
            </h1>
            <p className="sq-hero__lead">
              Explore Indian payment cards, compare verified benefits and discover what your everyday spending could actually earn.
            </p>

            <div className="sq-search-wrap" role="search" aria-label="Universal Indian card search">
              <form
                className="sq-search-form"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (hits.length > 0) navigate(`/cards/${hits[0].card.id}`)
                  else navigate(`/cards${searchQuery.trim() ? `?q=${encodeURIComponent(searchQuery.trim())}` : ''}`)
                }}
              >
                <label htmlFor="hero-universal-search" className="sr-only">
                  Search Indian credit, debit, secured, business or forex cards
                </label>
                <input
                  id="hero-universal-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cards, banks, perks (e.g. SBI Cashback, RuPay UPI, Swiggy, LTF)..."
                />
                <button type="submit" className="sq-btn">Search cards</button>
              </form>

              {hits.length > 0 && (
                <div className="sq-search-dropdown" role="region" aria-label="Search suggestions">
                  {hits.map(({ card }) => (
                    <RouteLink key={card.id} to={`/cards/${card.id}`} className="sq-search-hit">
                      <span>
                        <strong>{card.name}</strong>
                        <small>{card.issuer} · {card.network} · {card.productCategory.toUpperCase()}</small>
                      </span>
                      <span className="sq-pill sq-pill--cobalt">{formatINR(card.annualFee)}/yr</span>
                    </RouteLink>
                  ))}
                </div>
              )}
            </div>

            <div className="sq-hero__actions">
              <RouteLink to="/cards" className="sq-btn">Explore cards ({cards.length})</RouteLink>
              <RouteLink to="/compare" className="sq-btn sq-btn--secondary">Compare cards</RouteLink>
              <RouteLink to="/swipe" className="sq-btn sq-btn--secondary">What Should I Swipe?</RouteLink>
              <RouteLink to="/calculators" className="sq-btn sq-btn--ghost">Rewards calculator →</RouteLink>
            </div>

            <div className="sq-hero__trust">
              <span><strong>{catalogStats.issuersResearched}</strong> issuers researched</span>
              <span><strong>{cards.length}</strong> verified &amp; MITC-linked cards</span>
              <span><strong>0</strong> PAN / CIBIL / telecalling traps</span>
            </div>
          </div>

          <Hero3DWidget />
        </div>
      </section>

      {/* Discover cards by spending category */}
      <section className="sq-section sq-section--white" aria-labelledby="cat-discovery-title">
        <div className="sq-container">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 24 }}>
            <div>
              <span className="sq-eyebrow">Discover Cards</span>
              <h2 id="cat-discovery-title" className="sq-h2">Start with how you actually spend.</h2>
            </div>
            <RouteLink to="/cards" className="sq-btn sq-btn--secondary">Browse all {cards.length} verified cards →</RouteLink>
          </div>

          <div className="sq-cards-grid">
            {spendingQuickLinks.map((cat) => (
              <RouteLink
                key={cat.slug}
                to={cat.slug}
                className="sq-panel"
                style={{ textDecoration: 'none', color: 'inherit', display: 'grid', gap: 6 }}
              >
                <strong style={{ fontSize: 17, color: 'var(--accent-strong)' }}>{cat.label} →</strong>
                <span className="sq-muted" style={{ fontSize: 14 }}>{cat.desc}</span>
              </RouteLink>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Comparisons + Featured Cards with Product-Specific Artwork */}
      <section className="sq-section" aria-labelledby="popular-compare-title">
        <div className="sq-container">
          <span className="sq-eyebrow">Side-by-Side Comparison</span>
          <h2 id="popular-compare-title" className="sq-h2">Popular Indian card comparisons.</h2>
          <p className="sq-muted" style={{ maxWidth: '68ch', marginBottom: 24 }}>
            Open pre-built lineups inside the 4-card arena—or swap in any verified card from your wallet to recalculate net rewards after GST and caps.
          </p>

          <div className="sq-cards-grid" style={{ marginBottom: 28 }}>
            {popularComparisons.map((cmp) => (
              <div key={cmp.title} className="sq-panel" style={{ display: 'grid', gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 19 }}>{cmp.title}</h3>
                <p className="sq-muted" style={{ fontSize: 14, margin: 0 }}>{cmp.summary}</p>
                <RouteLink to={`/compare?cmp=${cmp.ids.join(',')}`} className="sq-btn sq-btn--secondary">
                  Compare in Arena →
                </RouteLink>
              </div>
            ))}
          </div>

          <div className="sq-cards-grid">
            {['sbi-cashback', 'hdfc-swiggy', 'idfc-first-wealth'].map((id) => {
              const card = cards.find((c) => c.id === id)
              if (!card) return null
              return (
                <article key={card.id} className="sq-panel" style={{ display: 'grid', gap: 14 }}>
                  <CardArtwork card={card} showBackToggle={false} />
                  <div>
                    <span className="sq-pill sq-pill--cobalt">{card.network}</span>
                    <h3 style={{ margin: '8px 0 4px', fontSize: 18 }}>
                      <RouteLink to={`/cards/${card.id}`} style={{ textDecoration: 'none', color: 'var(--text)' }}>
                        {card.name}
                      </RouteLink>
                    </h3>
                    <p className="sq-muted" style={{ fontSize: 13.5, margin: '0 0 8px' }}>
                      Annual fee: <strong>{formatFeeWithGst(card.annualFee, card.gstApplicable)}</strong>
                    </p>
                    <p style={{ fontSize: 13.5, margin: 0 }}>{card.comparisonPerk}</p>
                    <div className="sq-catch-box">
                      <strong>Key Restriction</strong>
                      {card.keyCatches[0]}
                    </div>
                  </div>
                  <RouteLink to={`/cards/${card.id}`} className="sq-btn sq-btn--secondary">
                    View verified MITC &amp; terms →
                  </RouteLink>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* Merchant Intelligence & What Should I Swipe Preview */}
      <section className="sq-section sq-section--white" aria-labelledby="merchant-preview-title">
        <div className="sq-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 24 }}>
          <div className="sq-panel sq-panel--tint" style={{ display: 'grid', gap: 12 }}>
            <span className="sq-eyebrow" style={{ marginBottom: 0 }}>Signature Tool · What Should I Swipe?</span>
            <h2 id="merchant-preview-title" className="sq-h2" style={{ fontSize: 28 }}>Pick the right card at checkout.</h2>
            <p className="sq-muted" style={{ margin: 0 }}>
              Want to spend ₹10,000 on Amazon, Swiggy, flights, or a UPI merchant QR? Compare only cards in your wallet by channel, remaining monthly cap, and MCC exclusions.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <RouteLink to="/swipe" className="sq-btn">Open What Should I Swipe? →</RouteLink>
              <RouteLink to="/merchants" className="sq-btn sq-btn--secondary">Merchant Intelligence</RouteLink>
            </div>
          </div>

          <div className="sq-panel" style={{ display: 'grid', gap: 12 }}>
            <span className="sq-eyebrow" style={{ marginBottom: 0 }}>Real Value Engine Preview</span>
            <h2 style={{ fontSize: 24, margin: 0 }}>First-year vs Year-2+ net value</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <label className="sq-field">
                <span>Card</span>
                <select value={previewCardId} onChange={(e) => setPreviewCardId(e.target.value)}>
                  {cards.filter((c) => c.productCategory === 'credit').map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </label>
              <label className="sq-field">
                <span>Monthly spend (₹)</span>
                <input
                  type="number"
                  min={2000}
                  max={500000}
                  step={1000}
                  value={monthlySpend}
                  onChange={(e) => setMonthlySpend(Math.max(0, Number(e.target.value) || 0))}
                />
              </label>
            </div>
            <div className="sq-detail-kpis" style={{ marginBlock: 4, gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <div className="sq-kpi">
                <span>Gross Rewards/yr</span>
                <strong>{formatINR(realValue.grossAnnualRewardsInr)}</strong>
              </div>
              <div className="sq-kpi">
                <span>Year-1 Net Value</span>
                <strong>{formatINR(realValue.firstYearNetValueInr)}</strong>
              </div>
              <div className="sq-kpi">
                <span>Year-2+ Net Value</span>
                <strong>{formatINR(realValue.subsequentYearNetValueInr)}</strong>
              </div>
            </div>
            <RouteLink to="/calculators" className="sq-btn sq-btn--ghost" style={{ width: 'fit-content' }}>
              Open all 11 deterministic INR calculators →
            </RouteLink>
          </div>
        </div>
      </section>

      {/* Recently Verified Financial Changes */}
      <section className="sq-section" aria-labelledby="changes-preview-title">
        <div className="sq-container">
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 20 }}>
            <div>
              <span className="sq-eyebrow">Card Change Radar</span>
              <h2 id="changes-preview-title" className="sq-h2">Recently verified policy &amp; fee updates.</h2>
            </div>
            <RouteLink to="/changes" className="sq-btn sq-btn--secondary">View full Change Radar →</RouteLink>
          </div>
          <div className="sq-cards-grid">
            {policyChanges.slice(0, 3).map((ch) => (
              <article key={ch.id} className="sq-panel" style={{ display: 'grid', gap: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span className={`sq-pill ${ch.impact === 'negative' ? 'sq-pill--orange' : ch.impact === 'positive' ? 'sq-pill--emerald' : 'sq-pill--slate'}`}>
                    {ch.category} · {ch.impact}
                  </span>
                  <span className="sq-muted" style={{ fontSize: 12 }}>Effective {formatISTDate(ch.effectiveDate)}</span>
                </div>
                <h3 style={{ margin: 0, fontSize: 17 }}>{ch.title}</h3>
                <p className="sq-muted" style={{ fontSize: 13.5, margin: 0 }}>{ch.summary}</p>
                <a href={ch.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 13 }}>
                  {ch.sourceLabel} (Verified {formatISTDate(ch.verifiedDate)}) ↗
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Selective Dark Focal Accent — Explore the 3D Card X-Ray + Education */}
      <section className="sq-section sq-section--dark-pedestal" aria-labelledby="xray-teaser-title">
        <div className="sq-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 28, alignItems: 'center' }}>
          <div>
            <span className="sq-eyebrow" style={{ color: '#5eead4' }}>Signature 3D Experience · 20% Hardware Focus</span>
            <h2 id="xray-teaser-title" className="sq-h2">Inspect all 8 layers inside Card X-Ray.</h2>
            <p className="sq-muted" style={{ maxWidth: '52ch', marginBottom: 20 }}>
              Deconstruct an original payment card spatially across 8 conceptual layers—Identity, Annual Fees, Rewards, Restrictions, Lounge Gates, UPI Support, Forex Costs, and Finance Charges—plus an accessible plain-HTML view.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <RouteLink to="/xray" className="sq-btn">Launch 3D Card X-Ray →</RouteLink>
              <RouteLink to="/learn" className="sq-btn sq-btn--secondary">Read {educationTopics.length} Guides</RouteLink>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10, background: 'rgba(255,255,255,0.05)', padding: 20, borderRadius: 12, border: '1px solid rgba(255,255,255,0.14)' }}>
            {[
              ['Layer 01–02', 'Card Identity & Annual Fee w/ 18% GST'],
              ['Layer 03–04', 'Accelerated Rewards, Monthly Caps & Exclusions'],
              ['Layer 05–06', 'Quarterly Lounge Gates & RuPay P2M UPI Rules'],
              ['Layer 07–08', 'Forex Markup + GST & Finance Charge APR'],
            ].map(([lbl, desc]) => (
              <div key={lbl} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 8, fontSize: 13.5 }}>
                <strong style={{ color: '#5eead4' }}>{lbl}</strong>
                <span style={{ color: '#e2e8f0', textAlign: 'right' }}>{desc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
