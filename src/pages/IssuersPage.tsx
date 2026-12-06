import { cards, catalogStats } from '../data/cards'
import { issuers } from '../data/issuers'
import { RouteLink } from '../components/SiteChrome'

export function IssuersPage() {
  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">RBI-Regulated Issuers &amp; Catalog Coverage</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        22 Indian Payment Card Issuers.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '68ch', marginBottom: 24 }}>
        SwipeIQ always identifies the actual RBI-regulated issuing bank or card company rather than treating a fintech distribution
        partner as the issuer. Below is our transparent market audit showing products identified vs currently verified in-catalog.
      </p>

      <div className="sq-detail-kpis" style={{ marginBottom: 28 }}>
        <div className="sq-kpi">
          <span>Issuers Researched</span>
          <strong>{catalogStats.issuersResearched}</strong>
        </div>
        <div className="sq-kpi">
          <span>Products Identified</span>
          <strong>{catalogStats.productsIdentified}</strong>
        </div>
        <div className="sq-kpi">
          <span>Verified in Catalog</span>
          <strong>{cards.length}</strong>
        </div>
        <div className="sq-kpi">
          <span>Awaiting Full MITC Verification</span>
          <strong>{catalogStats.productsAwaitingVerification}</strong>
        </div>
      </div>

      <div className="sq-cards-grid">
        {issuers.map((issuer) => {
          const issuerCards = cards.filter((c) => c.issuerId === issuer.id)
          return (
            <article key={issuer.id} className="sq-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span
                  className="sq-pill sq-pill--slate"
                  style={{ borderLeft: `4px solid ${issuer.accentColor}`, fontWeight: 700 }}
                >
                  {issuer.category}
                </span>
                <span className="sq-muted" style={{ fontSize: 12 }}>
                  {issuerCards.length} on SwipeIQ
                </span>
              </div>
              <h2 style={{ fontSize: 19, margin: '0 0 6px' }}>{issuer.name}</h2>
              <p className="sq-muted" style={{ fontSize: 13, margin: '0 0 12px' }}>
                {issuer.notes}
              </p>

              {issuerCards.length > 0 && (
                <div style={{ marginBottom: 12 }}>
                  <strong style={{ fontSize: 12, display: 'block', marginBottom: 4 }}>Verified on SwipeIQ:</strong>
                  <ul style={{ margin: 0, paddingLeft: '1.15em', fontSize: 13 }}>
                    {issuerCards.map((c) => (
                      <li key={c.id} style={{ marginBottom: 2 }}>
                        <RouteLink to={`/cards/${c.id}`} style={{ display: 'inline-block', paddingBlock: 5 }}>
                          {c.name}
                        </RouteLink>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13, marginTop: 10 }}>
                <a href={issuer.cardsPortalUrl} target="_blank" rel="noopener noreferrer">
                  Cards portal ↗
                </a>
                <a href={issuer.mitcPortalUrl} target="_blank" rel="noopener noreferrer">
                  MITC / fees ↗
                </a>
              </div>
            </article>
          )
        })}
      </div>
    </main>
  )
}
