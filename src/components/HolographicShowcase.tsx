import { useEffect, useRef, useState } from 'react'
import { networks, type Network } from '../data/cards'
import { cardImage } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'
import type { HolographicControls } from './holographicScene'

const holoHotspots = [
  { label: 'Metallic EMV chip', text: 'Recessed gold-palladium contact pads verify card authenticity at chip-and-PIN terminals.' },
  { label: 'Contactless NFC', text: 'Embedded loop antenna triggers encrypted tap-to-pay tokens within millimetres of a terminal.' },
  { label: 'Embossed digits', text: 'Raised metallic typography catches directional amber and cyan speculars as you tilt the surface.' },
  { label: 'Network mark', text: 'Authentic payment network identifier used strictly for independent product comparison.' },
  { label: 'Bevel & edge foil', text: 'Chamfered 0.76 mm ISO/IEC 7810 ID-1 metallic profile engineered for anisotropic light sweep.' },
] as const

export function HolographicShowcase() {
  const stageRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<HolographicControls | null>(null)
  const [network, setNetwork] = useState<Network>('American Express')
  const [flipped, setFlipped] = useState(false)
  const [hotspot, setHotspot] = useState(0)
  const [ready, setReady] = useState(false)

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
    }, { threshold: 0.15 })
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
    controlsRef.current?.setFlipped(flipped)
  }, [flipped])

  useEffect(() => {
    controlsRef.current?.setHotspot(hotspot)
  }, [hotspot])

  return (
    <section id="holographic-studio" className="section holo-section" aria-labelledby="holo-heading">
      <div className="container holo-layout">
        <div className="holo-copy">
          <p className="eyebrow">Interactive card reflections</p>
          <h2 id="holo-heading" className="section-title">Every angle shifts<br />the light.</h2>
          <p className="holo-lead">
            Inspect each network model over an iridescent studio plane. Thin-film coatings, brushed anisotropy and raised metallic digits respond to pointer, touch and keyboard controls.
          </p>

          <fieldset className="holo-networks">
            <legend className="sr-only">Select holographic card network</legend>
            {networks.map((item) => (
              <label key={item}>
                <input
                  type="radio"
                  className="sr-only"
                  name="holo-network"
                  checked={network === item}
                  onChange={() => {
                    setNetwork(item)
                    setFlipped(false)
                  }}
                />
                <NetworkIdentity network={item} />
              </label>
            ))}
          </fieldset>

          <div className="holo-toolbar" role="group" aria-label="Holographic card inspection controls">
            <button type="button" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}>
              {flipped ? 'Show front' : 'Flip to back'}
            </button>
            {ready && (
              <>
                <button type="button" onClick={() => controlsRef.current?.rotate(-1)} aria-label="Rotate holographic card left">↶ Rotate</button>
                <button type="button" onClick={() => controlsRef.current?.rotate(1)} aria-label="Rotate holographic card right">Rotate ↷</button>
                <button type="button" onClick={() => controlsRef.current?.zoom(1)} aria-label="Zoom holographic card in">+ Zoom</button>
                <button type="button" onClick={() => controlsRef.current?.zoom(-1)} aria-label="Zoom holographic card out">− Zoom</button>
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
        </div>

        <div className="holo-stage" data-renderer={ready ? 'webgl' : 'static'}>
          <div className="holo-fallback" aria-hidden="true">
            <img src={cardImage(network, flipped)} width="1024" height="646" alt="" />
          </div>
          <div className="holo-canvas-host" ref={stageRef} aria-hidden="true" />
          <span className="holo-stage-badge" aria-hidden="true">
            {ready ? 'Drag or move pointer to shift reflections' : 'Conceptual card finish'}
          </span>
        </div>
      </div>
    </section>
  )
}
