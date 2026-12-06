import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { networks, type Network } from '../data/types'
import { NetworkIdentity } from './NetworkIdentity'
import type { GlobeControls, GlobeEndpoint, GlobeMode } from './globeScene'
import '../styles/connectivity.css'

const zoomLevels = [0.8, 1, 1.14, 1.28] as const
const modes: ReadonlyArray<{ id: GlobeMode; label: string }> = [
  { id: 'corridors', label: 'Corridors' },
  { id: 'telemetry', label: 'Orbital grid' },
  { id: 'hubs', label: 'India & global hubs' },
]

const scenarios: Record<Network, { title: string; plate: string; endpoints: readonly GlobeEndpoint[]; paths: readonly string[] }> = {
  RuPay: {
    title: 'Conceptual India UPI & RuPay corridors',
    plate: 'triptych-earth-pacific.webp',
    endpoints: ['Mumbai', 'Bengaluru', 'Delhi NCR', 'GIFT City', 'Singapore', 'Dubai'],
    paths: ['M445 280Q465 310 472 340', 'M445 280Q470 230 472 220', 'M445 280Q390 250 355 245', 'M472 340Q515 335 555 375'],
  },
  Visa: {
    title: 'Conceptual India & global Visa corridors',
    plate: 'triptych-earth-disk.webp',
    endpoints: ['Mumbai', 'Bengaluru', 'Singapore', 'Dubai', 'London', 'New York', 'Tokyo', 'Sydney'],
    paths: ['M158 248Q265 100 386 258Q467 178 596 300', 'M158 248Q284 267 204 491', 'M386 258Q511 175 654 408', 'M386 258Q431 339 609 427'],
  },
  Mastercard: {
    title: 'Conceptual India & Atlantic Mastercard corridors',
    plate: 'triptych-earth-atlantic.webp',
    endpoints: ['Mumbai', 'Delhi NCR', 'Dubai', 'London', 'Toronto', 'New York', 'São Paulo', 'Cape Town'],
    paths: ['M173 237Q241 133 548 239', 'M187 251Q316 260 332 537', 'M548 239Q407 280 332 537', 'M332 537Q504 530 624 512'],
  },
  'American Express': {
    title: 'Conceptual Asia-Pacific & global Amex map',
    plate: 'triptych-earth-pacific.webp',
    endpoints: ['Mumbai', 'Delhi NCR', 'Tokyo', 'Singapore', 'Sydney', 'Dubai', 'San Francisco', 'New York'],
    paths: ['M501 239Q402 129 230 335', 'M501 239Q612 333 566 525', 'M376 401Q476 368 566 525', 'M501 239Q651 139 737 282'],
  },
}

function StaticGlobe({ network }: { network: Network }) {
  const scenario = scenarios[network]
  return (
    <div className="connectivity-globe-drawing" aria-hidden="true">
      <img src={import.meta.env.BASE_URL + 'images/' + scenario.plate} decoding="async" width="780" height="780" alt="" />
      <svg viewBox="0 0 780 780" focusable="false">
        <defs>
          <radialGradient id="connectivity-signal">
            <stop stopColor="#fff3db" />
            <stop offset=".28" stopColor="#ffd5a1" />
            <stop offset="1" stopColor="#ffa66e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill="none" stroke="currentColor">
          {scenario.paths.map((path) => <path key={path} d={path} strokeWidth="6" strokeOpacity=".19" />)}
          {scenario.paths.map((path) => <path key={path} d={path} strokeWidth="2.4" strokeOpacity=".85" />)}
        </g>
        {scenario.paths.map((path) => {
          const [x, y] = path.slice(1).split('Q')[0].split(' ')
          return <circle key={path} cx={x} cy={y} r="9" fill="url(#connectivity-signal)" />
        })}
      </svg>
    </div>
  )
}

export function Connectivity() {
  const [network, setNetwork] = useState<Network>('RuPay')
  const [mode, setMode] = useState<GlobeMode>('corridors')
  const [zoomIndex, setZoomIndex] = useState(1)
  const [ready, setReady] = useState(false)
  const [fallbackRotation, setFallbackRotation] = useState(0)
  const [endpoint, setEndpoint] = useState<GlobeEndpoint | null>(null)
  const stage = useRef<HTMLDivElement>(null)
  const controls = useRef<GlobeControls | null>(null)
  const configuration = useRef({ network, zoomIndex, mode })
  const scenario = scenarios[network]

  useEffect(() => {
    configuration.current = { network, zoomIndex, mode }
    controls.current?.setAppearance(network, zoomLevels[zoomIndex], mode)
  }, [network, zoomIndex, mode])

  useEffect(() => {
    const element = stage.current
    if (!element || typeof IntersectionObserver === 'undefined') return
    let cancelled = false
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()

      void import('./globeScene').then(({ createGlobe }) => {
        if (cancelled) return
        controls.current = createGlobe(element, (available) => {
          if (!cancelled) setReady(available)
        })
        const current = configuration.current
        controls.current?.setAppearance(current.network, zoomLevels[current.zoomIndex], current.mode)
      }).catch(() => {
        if (!cancelled) setReady(false)
      })
    }, { threshold: 0.01 })
    observer.observe(element.parentElement ?? element)
    return () => {
      cancelled = true
      observer.disconnect()
      controls.current?.dispose()
      controls.current = null
    }
  }, [])

  function select(name: Network) {
    setEndpoint(null)
    setFallbackRotation(0)
    setNetwork(name)
  }

  function rotate(direction: -1 | 1) {
    controls.current?.rotate(direction)
    setFallbackRotation((angle) => angle + direction * 24)
    setEndpoint(null)
  }

  return (
    <section id="connectivity" className="section connectivity" data-network={network} aria-labelledby="connectivity-heading">
      <div className="container connectivity-layout">
        <div className="connectivity-copy">
          <p className="eyebrow">Scene 10 · India &amp; Global Payments Map</p>
          <h2 className="section-title" id="connectivity-heading">From Mumbai QR<br />to global checkout.</h2>
          <p>
            India’s payment ecosystem bridges NPCI domestic switches (RuPay &amp; UPI) in Mumbai, Bengaluru, Delhi NCR, and GIFT City with international Visa, Mastercard, and American Express rails.
          </p>

          <fieldset className="connectivity-networks">
            <legend className="sr-only">Globe lighting</legend>
            {networks.map((name) => (
              <label key={name}>
                <input className="sr-only" type="radio" name="globe-network" checked={network === name} onChange={() => select(name)} />
                <NetworkIdentity network={name} />
              </label>
            ))}
          </fieldset>

          <div className="connectivity-modes" role="group" aria-label="Globe visualization mode">
            {modes.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={mode === item.id}
                onClick={() => setMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <p className="connectivity-disclosure">
            <strong>Conceptual visualization:</strong> Routes and city hubs are illustrative only. SwipeIQ does not display live transaction volumes or real-time merchant acceptance maps.
          </p>

          <details className="connectivity-endpoints">
            <summary>Inspect Indian &amp; international hubs</summary>
            <div role="group" aria-label="Example route endpoints">
              {scenario.endpoints.map((city) => (
                <button
                  key={city}
                  type="button"
                  aria-pressed={endpoint === city}
                  onClick={() => {
                    setEndpoint(city)
                    controls.current?.focus(city)
                  }}
                >
                  {city}
                </button>
              ))}
            </div>
          </details>
        </div>

        <figure className="connectivity-exhibit">
          <div
            className="connectivity-stage"
            data-renderer={ready ? 'webgl' : 'static'}
            style={{ '--globe-scale': zoomLevels[zoomIndex], '--globe-turn': fallbackRotation + 'deg' } as CSSProperties}
          >
            <div className="connectivity-fallback"><StaticGlobe network={network} /></div>
            <div className="connectivity-canvas" aria-hidden="true" ref={stage} />
            <div className="connectivity-active" aria-hidden="true">
              <span className="connectivity-signal" />
              <span>{scenario.title}</span>
            </div>
            {endpoint && <span className="connectivity-endpoint-tooltip" role="status">{endpoint} · Conceptual hub</span>}
          </div>
          <figcaption className="connectivity-stage-caption">
            <div className="connectivity-controls" role="group" aria-label="Globe orientation and zoom">
              <button type="button" onClick={() => rotate(-1)} aria-label="Rotate globe left">↶</button>
              <button type="button" onClick={() => rotate(1)} aria-label="Rotate globe right">↷</button>
              <span className="connectivity-gesture">{ready ? 'Drag globe to rotate' : 'Conceptual globe'}</span>
              <button type="button" onClick={() => setZoomIndex(Math.max(0, zoomIndex - 1))} disabled={zoomIndex === 0} aria-label="Zoom globe out">−</button>
              <output aria-label="Globe zoom">{Math.round(zoomLevels[zoomIndex] * 100)}%</output>
              <button type="button" onClick={() => setZoomIndex(Math.min(zoomLevels.length - 1, zoomIndex + 1))} disabled={zoomIndex === zoomLevels.length - 1} aria-label="Zoom globe in">+</button>
            </div>
            <p className="connectivity-credits">
              Night imagery from <a href="https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/" target="_blank" rel="noopener noreferrer">NASA Black Marble</a>. Coastlines from <a href="https://www.naturalearthdata.com/downloads/110m-physical-vectors/" target="_blank" rel="noopener noreferrer">Natural Earth</a>.
            </p>
          </figcaption>
        </figure>
      </div>
    </section>
  )
}
