import { useEffect, useRef, useState } from 'react'
import { cards, formatFeeWithGst, formatForeignFee, type Network } from '../data/cards'
import { getSavedQualityTier, saveQualityTier, type QualityTier } from '../lib/webglQuality'
import { cardDesigns, cardImage, formation } from './cardArt'
import type { StudioControls } from './studioScene'
import { NetworkIdentity } from './NetworkIdentity'
import '../styles/studio.css'

const initialNetwork: Network = 'RuPay'

const hotspots = [
  { label: 'Network name', text: 'SwipeIQ displays accurate network text identifiers (RuPay, Visa, Mastercard, Amex) on original metallic models—never copying proprietary bank card art.' },
  { label: 'Metallic chip', text: 'The recessed EMV chip represents cryptographic authentication used for chip-and-PIN and contactless Indian PoS transactions.' },
  { label: 'Contactless NFC', text: 'Under RBI rules, contactless tap-and-pay transactions up to ₹5,000 can be completed without PIN, subject to issuer app toggles.' },
  { label: 'Finish & issuer', text: 'Illustrative emerald, sapphire, graphite, and platinum finishes represent conceptual models. Actual cards are issued by RBI-regulated banks.' },
  { label: 'Security & UPI', text: 'Placeholder numbers (•••• •••• •••• 1234) and 00/00 expiry are strictly illustrative. RuPay credit cards can also link directly to UPI P2M apps.' },
] as const

const qualityTiers: readonly { id: QualityTier; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'performance', label: 'Performance' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'high', label: 'High' },
]

export function CardStudio() {
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef<StudioControls | null>(null)
  const [selected, setSelected] = useState<Network>(initialNetwork)
  const [hovered, setHovered] = useState<Network | null>(null)
  const [back, setBack] = useState(false)
  const [ready, setReady] = useState(false)
  const [showIntroControl, setShowIntroControl] = useState(false)
  const [inspected, setInspected] = useState(false)
  const [productId, setProductId] = useState('')
  const [hotspot, setHotspot] = useState(0)
  const [qualityTier, setQualityTier] = useState<QualityTier>('auto')

  const products = cards.filter((card) => card.network === selected)
  const product = products.find((card) => card.id === productId) ?? products[0]
  const displayed = hovered ?? selected

  function selectNetwork(network: Network) {
    setSelected(network)
    setBack(false)
    setHovered(null)
    setInspected(true)
  }

  useEffect(() => {
    setQualityTier(getSavedQualityTier())
  }, [])

  useEffect(() => {
    const element = stage.current
    if (!element || !('WebGL2RenderingContext' in window)) return

    let cancelled = false
    let idle: number
    let introEnd: number
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let visited = false
    try {
      visited = sessionStorage.getItem('swipeiq-premiere-seen') === '1'
      sessionStorage.setItem('swipeiq-premiere-seen', '1')
    } catch {
      // Browsing modes without session storage still play or skip intro.
    }
    element.dataset.skipIntro = String(visited || reduced)
    const chooseNetwork = (event: Event) => {
      const network: unknown = (event as CustomEvent<unknown>).detail
      if (formation.some((candidate) => candidate === network)) selectNetwork(network as Network)
    }
    document.addEventListener('swipeiq:choose-network', chooseNetwork)

    const start = async () => {
      try {
        const { createStudio } = await import('./studioScene')
        if (cancelled) return
        scene.current = createStudio(element, {
          onReady: (active) => {
            if (!cancelled) {
              setReady(active)
              if (!active) setHovered(null)
              if (active && element.dataset.skipIntro !== 'true') {
                element.dataset.skipIntro = 'true'
                setShowIntroControl(true)
                introEnd = window.setTimeout(() => setShowIntroControl(false), 1800)
              }
            }
          },
          onSelect: (network) => {
            if (!cancelled) selectNetwork(network)
          },
          onHover: (network) => {
            if (!cancelled) setHovered(network)
          },
        })
      } catch {
        if (!cancelled) setReady(false)
      }
    }

    if (typeof window.requestIdleCallback === 'function') {
      idle = window.requestIdleCallback(start, { timeout: 240 })
    } else {
      idle = window.setTimeout(start, 60)
    }

    return () => {
      cancelled = true
      if (typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle)
      else window.clearTimeout(idle)
      window.clearTimeout(introEnd)
      document.removeEventListener('swipeiq:choose-network', chooseNetwork)
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  useEffect(() => {
    scene.current?.configure(selected, back)
  }, [selected, back, ready])

  return (
    <section id="top" className="studio-hero" data-network={displayed} aria-labelledby="hero-heading" tabIndex={-1}>
      <div className="container studio-layout">
        <div className="studio-copy">
          <p className="eyebrow">Scene 01 · SwipeIQ India</p>
          <h1 id="hero-heading">Every swipe.<br />A smarter choice.</h1>
          <p className="studio-intro">
            Explore India’s payment cards across RuPay, Visa, Mastercard and American Express. Discover the real rewards, understand the costs and compare with confidence.
          </p>
          <div className="studio-links">
            <a className="button" href="#directory">Explore cards</a>
            <a className="button button--outline" href="#finder">Find my card</a>
            <a className="studio-secondary" href="#holographic-studio">3D Showroom <span aria-hidden="true">↘</span></a>
          </div>
        </div>
        <div className="studio-object">
          <div className="studio-stage" data-network={displayed} data-renderer={ready ? 'webgl' : 'static'} data-inspected={inspected}>
            <div className="studio-fallback" aria-hidden="true">
              <div className="studio-fallback-photo" />
              {formation.map((network, index) => (
                <img
                  key={network}
                  data-position={index}
                  data-active={selected === network}
                  src={cardImage(network, selected === network && back)}
                  width="1024"
                  height="646"
                  alt=""
                  draggable={false}
                />
              ))}
            </div>
            <div aria-hidden="true" className="studio-canvas" ref={stage} />
          </div>
          <div className="studio-dock">
            <div className="studio-dock-top">
              <span className="studio-stage-id">{displayed} · {cardDesigns[displayed].finish}</span>
              <div className="studio-quality-group" role="group" aria-label="3D rendering quality">
                {qualityTiers.map((tier) => (
                  <button
                    key={tier.id}
                    type="button"
                    className="studio-quality-btn"
                    aria-pressed={qualityTier === tier.id}
                    onClick={() => {
                      setQualityTier(tier.id)
                      saveQualityTier(tier.id)
                    }}
                  >
                    {tier.label}
                  </button>
                ))}
              </div>
              {showIntroControl && (
                <button
                  type="button"
                  className="studio-skip"
                  onClick={() => {
                    scene.current?.finishIntro()
                    setShowIntroControl(false)
                  }}
                >
                  Skip intro
                </button>
              )}
            </div>
            <div className="studio-controls">
              <fieldset className="studio-select">
                <legend className="sr-only">Choose a network illustration</legend>
                {formation.map((network) => (
                  <label key={network} data-selected={selected === network ? 'true' : undefined}>
                    <input
                      type="radio"
                      className="sr-only"
                      name="studio-network"
                      checked={selected === network}
                      onChange={() => selectNetwork(network)}
                    />
                    <NetworkIdentity network={network} />
                  </label>
                ))}
              </fieldset>
              <button
                type="button"
                className="studio-flip"
                aria-pressed={back}
                onClick={() => {
                  setInspected(true)
                  setBack(!back)
                }}
              >
                Flip card
              </button>
            </div>
            <p className="studio-disclosure">
              Illustrative card design. Actual issuer artwork may differ. {ready && 'Drag to rotate. '}SwipeIQ is independent.
            </p>
            <details className="studio-hotspots">
              <summary>Inspect card details &amp; 3D controls</summary>
              {ready && (
                <div className="studio-actions" role="group" aria-label="3D camera controls">
                  <button className="studio-flip" type="button" onClick={() => scene.current?.rotate(-1)}>Rotate left</button>
                  <button className="studio-flip" type="button" onClick={() => scene.current?.rotate(1)}>Rotate right</button>
                  <button className="studio-flip" type="button" onClick={() => scene.current?.zoom(1)}>Zoom in</button>
                  <button className="studio-flip" type="button" onClick={() => scene.current?.zoom(-1)}>Zoom out</button>
                  <button className="studio-flip" type="button" onClick={() => { scene.current?.reset(); setBack(false) }}>Reset view</button>
                </div>
              )}
              <div className="studio-actions" role="group" aria-label="Card features">
                {hotspots.map((item, index) => (
                  <button
                    className="studio-flip"
                    type="button"
                    key={item.label}
                    aria-pressed={index === hotspot}
                    onClick={() => setHotspot(index)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="studio-disclosure" aria-live="polite">{hotspots[hotspot].text}</p>
              {product && (
                <div className="studio-product">
                  <label htmlFor="studio-product">Explore a verified Indian {selected} product</label>
                  <select id="studio-product" value={product.id} onChange={(event) => setProductId(event.target.value)}>
                    {products.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}
                  </select>
                  <p>{product.issuer} · {formatFeeWithGst(product.annualFee, product.gstApplicable)} annual fee · {formatForeignFee(product.foreignTransactionFee)} forex</p>
                  <a href={'#card-' + product.id}>See verified terms &amp; catches</a>
                </div>
              )}
            </details>
          </div>
        </div>
      </div>
    </section>
  )
}
