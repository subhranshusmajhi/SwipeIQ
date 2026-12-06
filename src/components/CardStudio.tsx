import { useEffect, useRef, useState } from 'react'
import { cards, formatForeignFee, formatGBP, type Network } from '../data/cards'
import { cardDesigns, cardImage, formation } from './cardArt'
import type { StudioControls } from './studioScene'
import { NetworkIdentity } from './NetworkIdentity'
import '../styles/studio.css'

const initialNetwork: Network = 'American Express'

const hotspots = [
  { label: 'Network name', text: 'The network carries payment messages between financial institutions. This illustration displays the network identifier on Triptych’s independent model.' },
  { label: 'Metallic chip', text: 'The chip represents the circuit that helps authenticate transactions when you insert or tap a physical card.' },
  { label: 'Contactless symbol', text: 'The curved NFC wave marks where contactless tap-to-pay communicates with compatible payment readers.' },
  { label: 'Finish and issuer', text: 'Triptych designed these sapphire, graphite and platinum finishes for network comparison. Real cards are issued by licensed institutions.' },
  { label: 'Security details', text: 'The model shows a masked number and a conceptual reverse side, without real cardholder data or security codes.' },
] as const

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
    const element = stage.current
    if (!element || !('WebGL2RenderingContext' in window)) return

    let cancelled = false
    let idle: number
    let introEnd: number
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let visited = false
    try {
      visited = sessionStorage.getItem('triptych-premiere-seen') === '1'
      sessionStorage.setItem('triptych-premiere-seen', '1')
    } catch {
      // Browsing modes that block storage can still play or skip the intro.
    }
    element.dataset.skipIntro = String(visited || reduced)
    const chooseNetwork = (event: Event) => {
      const network: unknown = (event as CustomEvent<unknown>).detail
      if (formation.some((candidate) => candidate === network)) selectNetwork(network as Network)
    }
    document.addEventListener('triptych:choose-network', chooseNetwork)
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
            if (!cancelled) {
              selectNetwork(network)
            }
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
      document.removeEventListener('triptych:choose-network', chooseNetwork)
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
          <p className="eyebrow">Independent UK card comparison</p>
          <h1 id="hero-heading">Three networks.<br />One clear comparison.</h1>
          <p className="studio-intro">A clearer perspective on the world of payments.</p>
          <div className="studio-links">
            <a className="button" href="#compare">Compare cards</a>
            <a className="studio-secondary" href="#holographic-studio">Inspect 3D reflections <span aria-hidden="true">↘</span></a>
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
              {showIntroControl && <button type="button" className="studio-skip" onClick={() => {
                scene.current?.finishIntro()
                setShowIntroControl(false)
              }}>Skip intro</button>}
            </div>
            <div className="studio-controls">
              <fieldset className="studio-select">
                <legend className="sr-only">Choose a network illustration</legend>
                {formation.map((network) => (
                  <label key={network}>
                    <input type="radio" className="sr-only" name="studio-network" checked={selected === network} onChange={() => selectNetwork(network)} />
                    <NetworkIdentity network={network} />
                  </label>
                ))}
              </fieldset>
              <button type="button" className="studio-flip" aria-pressed={back} onClick={() => { setInspected(true); setBack(!back) }}>Flip card</button>
            </div>
            <p className="studio-disclosure">Illustrative network cards. {ready && 'Drag to rotate. '}Triptych is independent.</p>
            <details className="studio-hotspots">
              <summary>Inspect card details</summary>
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
                  <button className="studio-flip" type="button" key={item.label} aria-pressed={index === hotspot} onClick={() => setHotspot(index)}>{item.label}</button>
                ))}
              </div>
              <p className="studio-disclosure" aria-live="polite">{hotspots[hotspot].text}</p>
              {product && (
                <div className="studio-product">
                  <label htmlFor="studio-product">Explore a verified {selected} product</label>
                  <select id="studio-product" value={product.id} onChange={(event) => setProductId(event.target.value)}>
                    {products.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}
                  </select>
                  <p>{product.issuer} · {formatGBP(product.annualFee)} annual fee · {formatForeignFee(product.foreignTransactionFee)} foreign purchase fee</p>
                  <a href={'#card-' + product.id}>See verified benefits and terms</a>
                </div>
              )}
            </details>
          </div>
        </div>
      </div>
    </section>
  )
}
