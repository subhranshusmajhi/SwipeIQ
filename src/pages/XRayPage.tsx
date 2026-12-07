import { useEffect, useRef, useState } from 'react'
import { cards, formatFeeWithGst, formatForeignFeeWithGst } from '../data/cards'
import { getCardVisualProfile } from '../data/cardVisuals'
import type { IndianCard } from '../data/types'
import { XRAY_LAYERS } from '../data/xrayLayers'
import { CardArtwork } from '../components/CardArtwork'
import { IssuerIdentity } from '../components/IssuerIdentity'
import type { XRaySceneControls } from '../components/cardXRayScene'
import { RouteLink } from '../components/SiteChrome'

function getLayerDetails(card: IndianCard, layerIndex: number): { heading: string; bullets: string[]; takeaway: string } {
  switch (layerIndex) {
    case 0:
      return {
        heading: '1. Identity Layer — Regulated Issuer, Network & Product Classification',
        bullets: [
          `Card Product: ${card.name}`,
          `Regulated Issuer: ${card.issuer} (${card.productCategory.toUpperCase()})`,
          `Payment Network: ${card.network} · Variant: ${card.cardVariant}`,
        ],
        takeaway: 'SwipeIQ distinguishes credit cards, debit cards, charge cards, and forex cards strictly by legal liability.',
      }
    case 1:
      return {
        heading: '2. Annual Fees — Pre-GST Quote + Mandatory 18% GST Outflow',
        bullets: [
          `Joining Fee: ${formatFeeWithGst(card.joiningFee, card.gstApplicable)}`,
          `Renewal Fee: ${formatFeeWithGst(card.annualFee, card.gstApplicable)}`,
          `Waiver Condition: ${card.annualFeeWaiver}`,
        ],
        takeaway: 'Unless Lifetime Free (₹0), multiply quoted fees by 1.18x to know your actual billed debit.',
      }
    case 2:
      return {
        heading: '3. Rewards Engine — Base Rate, Accelerated Tiers & Valuation',
        bullets: [
          `Base Rate: ${card.baseRewardRatePct !== null ? `${card.baseRewardRatePct}%` : 'Not disclosed'} (${card.rewardStyle})`,
          ...card.acceleratedRewards.slice(0, 3).map((r) => `${r.category}: ${r.rateText}`),
        ],
        takeaway: card.rewardsSummary,
      }
    case 3:
      return {
        heading: '4. Caps & Exclusions — Where Rewards Stop Counting',
        bullets: [
          `Monthly Cap: ${card.monthlyRewardCap}`,
          `Annual Cap: ${card.annualRewardCap}`,
          `Excluded Categories: ${card.excludedCategories.slice(0, 5).join(', ')}`,
        ],
        takeaway: card.keyCatches[0] ?? 'Always check whether rent, utilities, fuel, and wallets are excluded.',
      }
    case 4:
      return {
        heading: '5. Lounge Benefits — Membership vs Spend-Gated Access',
        bullets: [
          `Domestic Airport: ${card.domesticAirportLounge.visitsPerYear ?? 0} visits/yr — Spend condition: ${card.domesticAirportLounge.spendCondition}`,
          `International Airport: ${card.internationalAirportLounge.visitsPerYear ?? 0} visits/yr (${card.internationalAirportLounge.programme})`,
          `Railway Lounge: ${card.railwayLounge}`,
        ],
        takeaway: card.domesticAirportLounge.notes,
      }
    case 5:
      return {
        heading: '6. UPI Support — NPCI RuPay Credit / Debit Scan & Pay',
        bullets: [
          `UPI Support: ${card.rupayUpiSupport ? 'Yes — Verified UPI QR P2M eligible' : 'No — Cannot link on UPI'}`,
          `UPI Rules: ${card.upiRewardRules}`,
          `UPI Limits: ${card.upiLimitsAndFees}`,
        ],
        takeaway: card.upiMerchantEligibility,
      }
    case 6:
      return {
        heading: '7. Foreign Spending — Markup Rate + 18% GST on Markup',
        bullets: [
          `Foreign Currency Markup: ${formatForeignFeeWithGst(card.foreignTransactionFee)}`,
          card.foreignTransactionFee !== null
            ? `Effective Foreign Cost w/ 18% GST: ${(card.foreignTransactionFee * 1.18).toFixed(2)}%`
            : 'Forex markup disclosure pending MITC PDF check.',
        ],
        takeaway: 'Never accept terminal Dynamic Currency Conversion (DCC) to pay in INR abroad; pay in local currency.',
      }
    default:
      return {
        heading: '8. Finance Charges & Grace Period — Revolving Interest & MAD Trap',
        bullets: [
          `Monthly Finance Charge: ${card.monthlyFinanceCharge !== null ? `${card.monthlyFinanceCharge}%/month` : 'Check MITC schedule'} (${card.annualizedFinanceCharge !== null ? `${card.annualizedFinanceCharge}% p.a.` : 'N/A'})`,
          `Grace Period: ${card.interestFreePeriodDays}`,
          `Late Payment Fee: ${card.latePaymentCharges}`,
        ],
        takeaway: 'Paying anything less than Total Amount Due (TAD) voids your interest-free window on fresh swipes too.',
      }
  }
}

export function XRayPage() {
  const hostRef = useRef<HTMLDivElement>(null)
  const ctrlRef = useRef<XRaySceneControls | null>(null)
  const [cardId, setCardId] = useState('sbi-cashback')
  const [explode, setExplode] = useState(0.75)
  const [activeLayer, setActiveLayer] = useState(0)
  const [mode, setMode] = useState<'3d' | 'html'>('3d')
  const [ready3d, setReady3d] = useState(false)

  const selectedCard = cards.find((c) => c.id === cardId) ?? cards[0]
  const visual = getCardVisualProfile(selectedCard)
  const details = getLayerDetails(selectedCard, activeLayer)

  useEffect(() => {
    if (mode !== '3d') return
    const host = hostRef.current
    if (!host || typeof window === 'undefined' || !('WebGL2RenderingContext' in window)) return
    let cancelled = false
    void import('../components/cardXRayScene')
      .then(({ createXRayStage }) => {
        if (cancelled) return
        const ctrl = createXRayStage(
          host,
          selectedCard.name,
          selectedCard.issuer,
          (ok) => {
            if (!cancelled) setReady3d(ok)
          },
          (idx) => {
            if (!cancelled) setActiveLayer(idx)
          },
        )
        ctrl.setCardTitle(
          selectedCard.name,
          selectedCard.issuer,
          visual.dominantColor,
          visual.accentColor,
          visual.orientation !== 'landscape',
        )
        ctrlRef.current = ctrl
      })
      .catch(() => {
        if (!cancelled) setReady3d(false)
      })
    return () => {
      cancelled = true
      ctrlRef.current?.dispose()
      ctrlRef.current = null
    }
  }, [mode])

  useEffect(() => {
    ctrlRef.current?.setCardTitle(
      selectedCard.name,
      selectedCard.issuer,
      visual.dominantColor,
      visual.accentColor,
      visual.orientation !== 'landscape',
    )
  }, [selectedCard, visual])

  useEffect(() => {
    ctrlRef.current?.setExplode(explode)
  }, [explode])

  useEffect(() => {
    ctrlRef.current?.setSelectedLayer(activeLayer)
  }, [activeLayer])

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Signature 3D Experience · 8-Layer Conceptual Term Anatomy</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Card X-Ray: Inspect How Terms Stack.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '72ch', marginBottom: 18 }}>
        Conceptual educational visualization showing how Indian payment card fees, GST, rewards, exclusions, lounges, UPI, forex
        markup, and finance charges interact—not physical hardware or chip disassembly.
      </p>

      <div className="sq-panel sq-panel--tint" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 18 }}>
          <CardArtwork card={selectedCard} />
          <div style={{ flex: '1 1 340px', display: 'grid', gap: 12 }}>
            <IssuerIdentity card={selectedCard} />
            <label className="sq-field">
              Inspect Verified Indian Card in X-Ray
              <select value={cardId} onChange={(e) => setCardId(e.target.value)}>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.issuer})
                  </option>
                ))}
              </select>
            </label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="sq-btn sq-btn--secondary" aria-pressed={mode === '3d'} onClick={() => setMode('3d')}>
                Interactive 3D X-Ray
              </button>
              <button type="button" className="sq-btn sq-btn--secondary" aria-pressed={mode === 'html'} onClick={() => setMode('html')}>
                Plain-HTML Layer View
              </button>
              <RouteLink to={`/cards/${selectedCard.id}`} className="sq-btn">
                Full Card Page →
              </RouteLink>
            </div>
          </div>
        </div>
      </div>

      {mode === '3d' && (
        <section className="sq-hero-3d-frame" aria-label="Interactive 3D 8-layer card X-Ray canvas" style={{ marginBottom: 24 }}>
          <div className="sq-hero-3d-row" style={{ marginBottom: 10 }}>
            <div>
              <strong style={{ fontSize: 15 }}>8-Layer Exploded Stack — {selectedCard.name}</strong>
              <div style={{ fontSize: 12, color: '#cbd5e1' }}>
                Click any floating slab in 3D or drag to orbit · Select layer 1–8 below
              </div>
            </div>
            <button type="button" className="sq-chip-btn" onClick={() => ctrlRef.current?.resetView()}>
              Reset view
            </button>
          </div>

          <div
            className="sq-hero-3d-stage"
            style={{ height: 'clamp(310px, 34vw, 430px)', position: 'relative' }}
            role="region"
            aria-label="3D WebGL2 exploded 8-layer card X-Ray stack"
          >
            <div ref={hostRef} style={{ width: '100%', height: '100%' }} />
            {!ready3d && (
              <div style={{ position: 'absolute', inset: 0, padding: 24, color: '#cbd5e1', fontSize: 14 }}>
                Initializing 3D X-Ray stack… Switch to &ldquo;Plain-HTML Layer View&rdquo; anytime if WebGL2 is unavailable.
              </div>
            )}
          </div>

          <div className="sq-hero-3d-dock">
            <div className="sq-hero-3d-row">
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#e2e8f0', flex: '1 1 260px' }}>
                Layer Separation:
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={explode}
                  onChange={(e) => setExplode(Number(e.target.value))}
                  style={{ flex: 1, maxWidth: 240 }}
                />
                <strong>{Math.round(explode * 100)}%</strong>
              </label>
              <span style={{ fontSize: 12, color: '#94a3b8' }}>
                Conceptual anatomy only · Not physical chip teardown
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ACCESSIBLE 8-LAYER INTERACTIVE TABS + DETAIL CARD (ALWAYS AVAILABLE IN HTML) */}
      <section className="sq-panel" aria-label="8 conceptual card term layers">
        <div className="sq-tablist" role="tablist" aria-label="Select X-Ray conceptual layer">
          {XRAY_LAYERS.map((layer) => (
            <button
              key={layer.index}
              type="button"
              role="tab"
              className="sq-tab"
              aria-selected={activeLayer === layer.index}
              onClick={() => setActiveLayer(layer.index)}
            >
              {layer.title}
            </button>
          ))}
        </div>

        <h2 className="sq-h2" style={{ fontSize: 24, marginTop: 4 }}>
          {details.heading}
        </h2>
        <ul style={{ margin: '12px 0 14px', paddingLeft: '1.25em', fontSize: 15 }}>
          {details.bullets.map((b) => (
            <li key={b} style={{ marginBottom: 6 }}>
              {b}
            </li>
          ))}
        </ul>
        <div className="sq-catch-box" style={{ marginTop: 8 }}>
          <strong>Practical Consumer Takeaway</strong>
          {details.takeaway}
        </div>
      </section>
    </main>
  )
}
