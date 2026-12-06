import { CARD_BRAND_ASSET_REGISTRY, ISSUER_BRAND_REGISTRY, NETWORK_BRAND_REGISTRY } from '../data/brandRegistry'
import { cards, catalogStats, formatISTDate } from '../data/cards'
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
        partner as the issuer. Below is our transparent market audit plus our Centralized Brand &amp; Artwork Asset Rights Registry.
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

      <div className="sq-cards-grid" style={{ marginBottom: 44 }}>
        {issuers.map((issuer) => {
          const issuerCards = cards.filter((c) => c.issuerId === issuer.id)
          const brandInfo = ISSUER_BRAND_REGISTRY.find((b) => b.issuerId === issuer.id)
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
                {brandInfo && (
                  <a href={brandInfo.officialMediaOrBrandPortal} target="_blank" rel="noopener noreferrer">
                    Media / Brand terms ↗
                  </a>
                )}
              </div>
            </article>
          )
        })}
      </div>

      {/* CENTRALIZED BRAND & ARTWORK ASSET RIGHTS REGISTRY */}
      <section id="brand-registry" aria-labelledby="brand-registry-title" style={{ borderTop: '1px solid var(--line)', paddingTop: 36 }}>
        <span className="sq-eyebrow">Trademark, Logo &amp; Artwork Rights Transparency</span>
        <h2 id="brand-registry-title" className="sq-h2">
          Centralized Branding &amp; Visual Asset Registry ({CARD_BRAND_ASSET_REGISTRY.length} Cards · 5 Networks)
        </h2>
        <p className="sq-muted" style={{ maxWidth: '76ch', marginBottom: 20 }}>
          SwipeIQ does not scrape copyrighted issuer product JPEGs or recreate proprietary bank/network SVG trademarks without written
          permission. Every card renders as an independently engineered illustration grounded in researched colours and physical
          orientations, paired with factual text and official brand portal provenance.
        </p>

        <h3 style={{ fontSize: 18, marginBottom: 10 }}>Payment Network Trademark Registry</h3>
        <div className="sq-spec-table-wrap" style={{ marginBottom: 28 }}>
          <table className="sq-spec-table">
            <thead>
              <tr>
                <th>Network</th>
                <th>Usage Rights Status</th>
                <th>SwipeIQ Placement Policy</th>
                <th>Trademark Disclosure</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(NETWORK_BRAND_REGISTRY).map((net) => (
                <tr key={net.network}>
                  <td>
                    <strong>{net.network}</strong>
                    <div>
                      <a href={net.brandCenterUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12 }}>
                        Official portal ↗
                      </a>
                    </div>
                  </td>
                  <td style={{ fontSize: 12.5 }}>{net.logoUsageRights}</td>
                  <td style={{ fontSize: 13 }}>{net.placementPolicy}</td>
                  <td style={{ fontSize: 12.5 }} className="sq-muted">{net.trademarkDisclosure}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 style={{ fontSize: 18, marginBottom: 10 }}>Product-Specific Visual Asset &amp; Colour Registry</h3>
        <div className="sq-spec-table-wrap">
          <table className="sq-spec-table">
            <thead>
              <tr>
                <th>Product &amp; Issuer</th>
                <th>Network Variant</th>
                <th>Verified Colours &amp; Format</th>
                <th>Logo &amp; Artwork Rights Status</th>
                <th>Verified Date &amp; Official Source</th>
              </tr>
            </thead>
            <tbody>
              {CARD_BRAND_ASSET_REGISTRY.map((entry) => (
                <tr key={entry.cardId}>
                  <td>
                    <RouteLink to={`/cards/${entry.cardId}`} style={{ fontWeight: 700, display: 'inline-block', paddingBlock: 4 }}>
                      {entry.productName}
                    </RouteLink>
                    <div className="sq-muted" style={{ fontSize: 12 }}>{entry.issuerName}</div>
                  </td>
                  <td style={{ fontSize: 13 }}>{entry.networkVariant}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                      {entry.verifiedDominantColors.map((hex, i) => (
                        <span
                          key={`${entry.cardId}-${hex}-${i}`}
                          title={hex}
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: 4,
                            background: hex,
                            border: '1px solid rgba(15,23,42,0.2)',
                            display: 'inline-block',
                          }}
                        />
                      ))}
                      <code style={{ fontSize: 11 }}>{entry.verifiedDominantColors[0]}</code>
                    </div>
                    <div className="sq-muted" style={{ fontSize: 12 }}>
                      {entry.orientation} · {entry.material}
                    </div>
                  </td>
                  <td style={{ fontSize: 12 }}>
                    <div><strong>Logos:</strong> {entry.logoUsageRights}</div>
                    <div><strong>Artwork:</strong> {entry.cardArtworkUsageRights}</div>
                    <div className="sq-muted" style={{ fontSize: 11 }}>{entry.originalIllustrationAsset}</div>
                  </td>
                  <td style={{ fontSize: 12.5 }}>
                    <time dateTime={entry.lastVisualVerificationDate}>{formatISTDate(entry.lastVisualVerificationDate)}</time>
                    <div>
                      <a href={entry.officialAssetSource} target="_blank" rel="noopener noreferrer">
                        Official page ↗
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
