import { useEffect, useRef, useState } from 'react'
import { cards, formatFeeWithGst, formatForeignFee, networks, type Network } from '../data/cards'
import { cardFinishes, cardImage, defaultNetworkFinish, type CardFinishId } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'
import type { HolographicControls } from './holographicScene'

const holoHotspots = [
  { label: 'Metallic EMV chip', text: 'Recessed gold-palladium contact pads verify card authenticity at chip-and-PIN terminals across India and abroad.' },
  { label: 'Contactless NFC', text: 'Embedded loop antenna supports tap-to-pay up to ₹5,000 without PIN under RBI contactless guidelines.' },
  { label: 'Masked digits', text: 'Placeholder digits (•••• •••• •••• 1234) and 00/00 expiry protect user privacy—SwipeIQ never collects real PANs or CVVs.' },
  { label: 'Network identifier', text: 'Clean typographic network indicator (RuPay, Visa, Mastercard, Amex) on original SwipeIQ hardware.' },
  { label: 'Bevel & edge foil', text: 'Chamfered 0.76 mm ISO/IEC 7810 ID-1 profile engineered for anisotropic studio light sweep.' },
] as const

const finishOptions: readonly CardFinishId[] = [
  'iridescent-emerald',
  'midnight-sapphire',
  'matte-graphite',
  'pearl-platinum',
  'brushed-titanium',
  'liquid-chrome',
  'frosted-glass',
  'champagne-gold',
]

interface HolographicShowcaseProps {
  onAddToCompare?: (cardId: string) => void
  onToggleFavorite?: (cardId: string) => void
  favoriteIds?: readonly string[]
  compareIds?: readonly string[]
}

export function HolographicShowcase({
  onAddToCompare,
  onToggleFavorite,
  favoriteIds = [],
  compareIds = [],
}: HolographicShowcaseProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HolographicControls | null>(null)
  const [network, setNetwork] = useState<Network>('RuPay')
  const [finish, setFinish] = useState<CardFinishId>(defaultNetworkFinish.RuPay)
  const [flipped, setFlipped] = useState(false)
  const [hotspot, setHotspot] = useState(0)
  const [ready, setReady] = useState(false)
  const [selectedCardIndex, setSelectedCardIndex] = useState(0)

  const matchingProducts = cards.filter((c) => c.network === network)
  const activeProduct = matchingProducts[selectedCardIndex % Math.max(1, matchingProducts.length)] ?? cards[0]

  useEffect(() => {
    const host = stageRef.current
    if (!host || !('WebGL2RenderingContext' in window) || typeof IntersectionObserver === 'undefined') return
    let cancelled = false
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      void import('./holographicScene').then(({ createHolographicStage }) => {
        if (cancelled) return
        controlsRef.current = createHolographicStage(host, (active) => {
          if (!cancelled) setReady(active)
        })
      }).catch(() => {
        if (!cancelled) setReady(false)
      })
    }, { threshold: 0.01 })
    io.observe(host)
    return () => {
      cancelled = true
      io.disconnect()
      controlsRef.current?.dispose()
      controlsRef.current = null
    }
  }, [])

  useEffect(() => {
    controlsRef.current?.setNetwork(network)
  }, [network])

  useEffect(() => {
    controlsRef.current?.setFinish(finish)
  }, [finish])

  useEffect(() => {
    controlsRef.current?.setFlipped(flipped)
  }, [flipped])

  useEffect(() => {
    controlsRef.current?.setHotspot(hotspot)
  }, [hotspot])

  return (
    <section id="holographic-studio" className="section holo-section" aria-labelledby="holo-heading">
      <div className="container holo-layout">
        <div className="holo-copy">
          <p className="eyebrow">Scene 03 · Interactive 3D Card Showroom</p>
          <h2 id="holo-heading" className="section-title">Inspect every finish,<br />angle and term.</h2>
          <p className="holo-lead">
            Rotate 360°, swap material finishes, flip front to back and connect directly to verified Indian card terms. Illustrative card design; actual issuer artwork may differ.
          </p>

          <fieldset className="holo-networks">
            <legend className="sr-only">Select showroom card network</legend>
            {networks.map((item) => (
              <label key={item}>
                <input
                  type="radio"
                  className="sr-only"
                  name="holo-network"
                  checked={network === item}
                  onChange={() => {
                    setNetwork(item)
                    setFinish(defaultNetworkFinish[item])
                    setSelectedCardIndex(0)
                    setFlipped(false)
                  }}
                />
                <NetworkIdentity network={item} />
              </label>
            ))}
          </fieldset>

          <div className="holo-finishes" role="group" aria-label="Card material finish">
            {finishOptions.map((fid) => (
              <button
                key={fid}
                type="button"
                className="holo-finish-btn"
                aria-pressed={finish === fid}
                onClick={() => setFinish(fid)}
              >
                {cardFinishes[fid].label}
              </button>
            ))}
          </div>

          <div className="holo-toolbar" role="group" aria-label="Holographic card inspection controls">
            <button type="button" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
              {flipped ? 'Show front' : 'Flip to back'}
            </button>
            {ready && (
              <>
                <button type="button" onClick={() => controlsRef.current?.rotate(-1)} aria-label="Rotate showroom card left">↶ Rotate</button>
                <button type="button" onClick={() => controlsRef.current?.rotate(1)} aria-label="Rotate showroom card right">Rotate ↷</button>
                <button type="button" onClick={() => controlsRef.current?.zoom(1)} aria-label="Zoom showroom card in">+ Zoom</button>
                <button type="button" onClick={() => controlsRef.current?.zoom(-1)} aria-label="Zoom showroom card out">− Zoom</button>
                <button type="button" onClick={() => { controlsRef.current?.reset(); setFlipped(false) }}>Reset</button>
              </>
            )}
          </div>

          <div className="holo-hotspots" role="group" aria-label="Holographic card hotspots">
            {holoHotspots.map((item, idx) => (
              <button
                key={item.label}
                type="button"
                aria-pressed={hotspot === idx}
                onClick={() => setHotspot(idx)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="holo-hotspot-detail" aria-live="polite">
            <strong>{holoHotspots[hotspot].label}:</strong> {holoHotspots[hotspot].text}
          </p>

          {activeProduct && (
            <div className="holo-product-card">
              <div className="holo-product-head">
                <div>
                  <span className="eyebrow">Verified {network} product ({(selectedCardIndex % matchingProducts.length) + 1}/{matchingProducts.length})</span>
                  <h3>{activeProduct.name}</h3>
                  <p className="holo-product-meta">
                    {activeProduct.issuer} · {formatFeeWithGst(activeProduct.annualFee, activeProduct.gstApplicable)} · {formatForeignFee(activeProduct.foreignTransactionFee)} forex
                  </p>
                </div>
                <div className="holo-swipe-btns">
                  <button
                    type="button"
                    aria-label="Previous card in network"
                    onClick={() => setSelectedCardIndex((i) => (i - 1 + matchingProducts.length) % matchingProducts.length)}
                  >
                    ← Previous
                  </button>
                  <button
                    type="button"
                    aria-label="Next card in network"
                    onClick={() => setSelectedCardIndex((i) => (i + 1) % matchingProducts.length)}
                  >
                    Next →
                  </button>
                </div>
              </div>
              <p className="holo-product-catch"><strong>Key catch:</strong> {activeProduct.keyCatches[0]}</p>
              <div className="holo-product-actions">
                {onAddToCompare && (
                  <button
                    type="button"
                    className="holo-action-btn"
                    onClick={() => onAddToCompare(activeProduct.id)}
                  >
                    {compareIds.includes(activeProduct.id) ? 'In Comparison Arena ✓' : '+ Add to compare'}
                  </button>
                )}
                {onToggleFavorite && (
                  <button
                    type="button"
                    className="holo-action-btn"
                    aria-pressed={favoriteIds.includes(activeProduct.id)}
                    onClick={() => onToggleFavorite(activeProduct.id)}
                  >
                    {favoriteIds.includes(activeProduct.id) ? '★ Saved' : '☆ Save favourite'}
                  </button>
                )}
                <a className="holo-action-link" href={`#card-${activeProduct.id}`}>Open verified details</a>
                <a className="holo-action-link" href={activeProduct.officialProductUrl} target="_blank" rel="noopener noreferrer">Official issuer page ↗</a>
              </div>
            </div>
          )}
        </div>

        <div className="holo-stage" data-renderer={ready ? 'webgl' : 'static'}>
          <div className="holo-fallback" aria-hidden="true">
            <img src={cardImage(network, flipped, true, finish)} width="1024" height="646" alt="" />
          </div>
          <div className="holo-canvas-host" ref={stageRef} aria-hidden="true" />
          <span className="holo-stage-badge" aria-hidden="true">
            {ready ? `${cardFinishes[finish].label} · Illustrative design` : `${cardFinishes[finish].label} · Illustrative model`}
          </span>
        </div>
      </div>
    </section>
  )
}
