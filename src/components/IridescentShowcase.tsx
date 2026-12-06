import { useEffect, useRef, useState } from 'react'
import type { RibbonMood, RibbonStageControls } from './ribbonSculpture'

const moods: ReadonlyArray<{ id: RibbonMood; label: string; description: string }> = [
  { id: 'emerald', label: 'Emerald UPI', description: 'Iridescent teal and cyan highlights mirror India’s instant RuPay & UPI payment rails.' },
  { id: 'spectrum', label: 'Obsidian Spectrum', description: 'Thin-film interference sweeps champagne gold, violet and cyan across dark liquid metal.' },
  { id: 'champagne', label: 'Champagne Gold', description: 'Warm amber highlights glide along sculpted bevels with copper rim reflections.' },
  { id: 'sapphire', label: 'Sapphire Prism', description: 'Cool cyan and deep indigo reflections trace the folded crests in real time.' },
]

export function IridescentShowcase() {
  const stageRef = useRef<HTMLDivElement>(null)
  const controlsRef = useRef<RibbonStageControls | null>(null)
  const [mood, setMood] = useState<RibbonMood>('emerald')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const host = stageRef.current
    if (!host || !('WebGL2RenderingContext' in window) || typeof IntersectionObserver === 'undefined') return
    let cancelled = false
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      void import('./ribbonSculpture').then(({ createRibbonStage }) => {
        if (cancelled) return
        controlsRef.current = createRibbonStage(host, (active) => {
          if (!cancelled) setReady(active)
        })
        controlsRef.current?.setMood('emerald')
      }).catch(() => {
        if (!cancelled) setReady(false)
      })
    }, { threshold: 0.15 })
    observer.observe(host)
    return () => {
      cancelled = true
      observer.disconnect()
      controlsRef.current?.dispose()
      controlsRef.current = null
    }
  }, [])

  useEffect(() => {
    controlsRef.current?.setMood(mood)
  }, [mood])

  const activeMood = moods.find((m) => m.id === mood) ?? moods[0]

  return (
    <section id="iridescence" className="section ribbon-showcase" data-mood={mood} aria-labelledby="ribbon-heading">
      <div className="ribbon-stage" data-renderer={ready ? 'webgl' : 'static'}>
        <div className="ribbon-fallback" aria-hidden="true" />
        <div className="ribbon-canvas-host" ref={stageRef} aria-hidden="true" />
      </div>
      <div className="container ribbon-layout">
        <div className="ribbon-copy">
          <p className="eyebrow">Scene 02 · Liquid-metal materials</p>
          <h2 id="ribbon-heading" className="section-title">Liquid light.<br />Four payment rails.</h2>
          <p className="ribbon-lead">
            As India’s four card networks diverge—from domestic RuPay-on-UPI to global travel lines—each environment shifts to reflect its architecture.
          </p>
          <div className="ribbon-moods" role="group" aria-label="Lighting spectrum presets">
            {moods.map((item) => (
              <button
                key={item.id}
                type="button"
                className="ribbon-mood-btn"
                aria-pressed={mood === item.id}
                onClick={() => setMood(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="ribbon-caption" aria-live="polite">
            {activeMood.description} {ready ? 'Move pointer or scroll to deform the surface.' : ''}
          </p>
        </div>
      </div>
    </section>
  )
}
