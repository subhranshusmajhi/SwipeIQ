import { useEffect, useRef, useState } from 'react'
import { cards, formatFeeWithGst, formatForeignFee } from '../data/cards'
import { getCardVisualProfile } from '../data/cardVisuals'
import type { Network } from '../data/types'
import { getSavedQualityTier, saveQualityTier, type QualityTier } from '../lib/webglQuality'
import { formation, productCardImage } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'
import { RouteLink } from './SiteChrome'
import type { Product3DControls } from './product3DScene'

const qualityOptions: ReadonlyArray<{ id: QualityTier; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'performance', label: 'Perf' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'high', label: 'High' },
]

export function Hero3DWidget() {
  const canvasHost = useRef<HTMLDivElement>(null)
  const controls = useRef<Product3DControls | null>(null)
  const [selected, setSelected] = useState<Network>('RuPay')
  const [back, setBack] = useState(false)
  const [ready, setReady] = useState(false)
  const [quality, setQuality] = useState<QualityTier>('auto')

  const featuredProducts = cards.filter((c) => c.network === selected && c.availabilityStatus === 'active')
  const [productId, setProductId] = useState('hdfc-tata-neu-infinity')
  const product = featuredProducts.find((p) => p.id === productId) ?? featuredProducts[0] ?? cards[0]
  const visual = getCardVisualProfile(product)

  useEffect(() => {
    setQuality(getSavedQualityTier())
  }, [])

  useEffect(() => {
    const host = canvasHost.current
    if (!host || typeof window === 'undefined' || !('WebGL2RenderingContext' in window)) return
    let cancelled = false
    const start = async () => {
      try {
        const { createProduct3DStage } = await import('./product3DScene')
        if (cancelled || !host) return
        controls.current = createProduct3DStage(host, product, (active) => {
          if (!cancelled) setReady(active)
        })
      } catch {
        if (!cancelled) setReady(false)
      }
    }
    const id = window.setTimeout(start, 40)
    return () => {
      cancelled = true
      window.clearTimeout(id)
      controls.current?.dispose()
      controls.current = null
    }
    // Mount 3D engine once; swap product geometries & textures dynamically below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    controls.current?.setProduct(product)
  }, [product])

  useEffect(() => {
    controls.current?.setFlipped(back)
  }, [back])

  return (
    <div className="sq-hero-3d-frame">
      <div
        className="sq-hero-3d-stage studio-stage"
        data-network={selected}
        data-renderer={ready ? 'webgl' : 'static'}
        style={{ height: 'clamp(260px, 27vw, 350px)', position: 'relative' }}
      >
        {!ready && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              padding: 18,
            }}
          >
            <img
              src={productCardImage(product, back)}
              alt={`Original illustrative representation for ${product.name}`}
              style={{
                maxHeight: '88%',
                maxWidth: '88%',
                width: 'auto',
                height: 'auto',
                borderRadius: 12,
                boxShadow: '0 16px 36px rgba(0,0,0,0.45)',
              }}
            />
          </div>
        )}
        <div ref={canvasHost} aria-hidden="true" style={{ width: '100%', height: '100%' }} />
      </div>

      <div className="sq-hero-3d-dock">
        <div className="sq-hero-3d-row">
          <span style={{ fontSize: 12.5, color: '#cbd5e1', letterSpacing: '0.04em' }}>
            {visual.productHeadline} · {visual.orientation} · {visual.material}
          </span>
          <div role="group" aria-label="3D quality mode" style={{ display: 'flex', gap: 4 }}>
            {qualityOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className="sq-chip-btn"
                style={{ minHeight: 28, fontSize: 11, padding: '2px 8px' }}
                aria-pressed={quality === opt.id}
                onClick={() => {
                  setQuality(opt.id)
                  saveQualityTier(opt.id)
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <fieldset
          style={{
            border: 0,
            margin: 0,
            padding: 0,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 6,
            alignItems: 'center',
          }}
        >
          <legend className="sr-only">Choose Indian payment network</legend>
          {formation.map((network) => (
            <label
              key={network}
              className="sq-chip-btn"
              data-active={selected === network}
              style={{ display: 'inline-flex', alignItems: 'center' }}
            >
              <input
                type="radio"
                className="sr-only"
                name="hero-3d-network"
                checked={selected === network}
                onChange={() => {
                  setSelected(network)
                  setBack(false)
                }}
              />
              <NetworkIdentity network={network} tone={selected === network ? 'light' : 'dark'} />
            </label>
          ))}
          <button
            type="button"
            className="sq-chip-btn"
            aria-pressed={back}
            onClick={() => setBack((prev) => !prev)}
          >
            {back ? 'Show front' : 'Flip card'}
          </button>
          {ready && (
            <button
              type="button"
              className="sq-chip-btn"
              onClick={() => {
                controls.current?.reset()
                setBack(false)
              }}
            >
              Reset
            </button>
          )}
        </fieldset>

        {product && (
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.14)', paddingTop: 10, display: 'grid', gap: 6 }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', justifyContent: 'space-between' }}>
              <label htmlFor="hero-card-preview" className="sr-only">Preview verified {selected} card</label>
              <select
                id="hero-card-preview"
                value={product.id}
                onChange={(e) => setProductId(e.target.value)}
                style={{
                  background: '#1e293b',
                  color: '#f8fafc',
                  border: '1px solid rgba(255,255,255,0.22)',
                  borderRadius: 6,
                  padding: '6px 9px',
                  fontSize: 13,
                  maxWidth: '100%',
                  minWidth: 0,
                  flex: 1,
                }}
              >
                {featuredProducts.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <RouteLink
                to={`/cards/${product.id}`}
                style={{ color: '#5eead4', fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                Inspect full terms →
              </RouteLink>
            </div>
            <p style={{ fontSize: 12, color: '#cbd5e1', margin: 0 }}>
              {formatFeeWithGst(product.annualFee, product.gstApplicable)} · {formatForeignFee(product.foreignTransactionFee)} forex · Original illustrative model
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
