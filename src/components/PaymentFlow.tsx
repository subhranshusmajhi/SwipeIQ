import { useEffect, useRef, useState } from 'react'
import type { Network } from '../data/cards'
import { formation } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'
import type { PaymentFlowScene } from './paymentFlowScene'

const roles = [
  {
    name: 'Cardholder',
    title: 'You initiate the purchase',
    request: 'You tap, insert or enter a card at checkout. The terminal or gateway captures tokenised card credentials.',
    response: 'You see approval or decline at checkout and a receipt is generated.',
    settlement: 'The transaction appears as pending, then posts to your statement once cleared.',
  },
  {
    name: 'Merchant',
    title: 'The merchant requests authorisation',
    request: 'The merchant’s checkout sends an authorisation message and transaction amount to its payment provider.',
    response: 'The merchant receives the decision and releases the goods or service.',
    settlement: 'At batch close, the merchant submits captured transactions for clearing and receives funds minus merchant service charges.',
  },
  {
    name: 'Acquirer',
    title: 'The acquirer routes to the scheme',
    request: 'The merchant’s acquiring bank packages the message and forwards it to the relevant payment network.',
    response: 'The acquirer relays the issuer’s cryptogram and response code back to the merchant.',
    settlement: 'During clearing, the acquirer receives net funds from the issuer via network settlement and credits the merchant.',
  },
  {
    name: 'Network',
    title: 'The payment network switches & clears',
    request: 'The scheme identifies the issuing bank from the BIN, runs network fraud scoring and routes the request.',
    response: 'The scheme returns the issuer’s decision to the acquirer in milliseconds.',
    settlement: 'Separate from real-time authorisation, the scheme nets clearing files across participating banks and coordinates settlement.',
  },
  {
    name: 'Issuer',
    title: 'The issuer authorises & settles',
    request: 'Your card issuer verifies PIN/cryptogram, available balance or credit limit and risk controls before deciding.',
    response: 'The issuer issues an authorisation code (or decline) back through the network.',
    settlement: 'The issuer posts the charge to your card account and settles the net funds (less interchange) with the acquirer.',
  },
] as const

export function PaymentFlow() {
  const [step, setStep] = useState(0)
  const [returning, setReturning] = useState(false)
  const [phase, setPhase] = useState<'authorisation' | 'settlement'>('authorisation')
  const [network, setNetwork] = useState<Network>('Visa')
  const [ready, setReady] = useState(false)
  const hostRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<PaymentFlowScene | null>(null)

  const selected = roles[step]
  const ordered = returning ? [...roles].reverse() : roles
  const complete = returning ? step === 0 : step === roles.length - 1

  useEffect(() => {
    const host = hostRef.current
    if (!host || !('WebGL2RenderingContext' in window) || typeof IntersectionObserver === 'undefined') return
    let cancelled = false
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      io.disconnect()
      void import('./paymentFlowScene').then(({ createPaymentFlowScene }) => {
        if (cancelled) return
        sceneRef.current = createPaymentFlowScene(host)
        setReady(true)
      }).catch(() => {
        if (!cancelled) setReady(false)
      })
    }, { threshold: 0.15 })
    io.observe(host)
    return () => {
      cancelled = true
      io.disconnect()
      sceneRef.current?.dispose()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => {
    sceneRef.current?.configure(step, returning, network)
  }, [step, returning, network])

  return (
    <div className="flow-demo" data-network={network} data-phase={phase}>
      <div className="flow-visual" data-renderer={ready ? 'webgl' : 'static'}>
        <div className="flow-visual-host" ref={hostRef} aria-hidden="true" />
        <svg viewBox="0 0 660 220" aria-hidden="true" focusable="false">
          <path d="M74 118 Q 160 66 202 118 T 330 118 T 458 118 T 586 118" fill="none" stroke="currentColor" strokeWidth="2" strokeOpacity="0.4" />
          {roles.map((r, idx) => {
            const cx = 74 + idx * 128
            const active = idx === step
            return (
              <g key={r.name} transform={`translate(${cx} 118)`}>
                <circle r={active ? 22 : 16} fill={active ? 'currentColor' : '#182235'} stroke="currentColor" strokeWidth="2" />
                <text y="44" textAnchor="middle" fill="#e9f1ff" fontSize="12" fontWeight="600">{r.name}</text>
              </g>
            )
          })}
        </svg>
      </div>

      <div className="flow-toolbar">
        <fieldset className="flow-networks">
          <legend>Example network</legend>
          {formation.map((name) => (
            <label key={name}>
              <input type="radio" name="flow-network" checked={network === name} onChange={() => setNetwork(name)} />
              <NetworkIdentity network={name} />
            </label>
          ))}
        </fieldset>
        <div className="flow-phase-controls">
          <button
            type="button"
            className="flow-toggle"
            aria-pressed={phase === 'settlement'}
            onClick={() => setPhase(phase === 'authorisation' ? 'settlement' : 'authorisation')}
          >
            {phase === 'authorisation' ? 'Compare settlement' : 'Back to authorisation'}
          </button>
          <button
            type="button"
            className="flow-toggle"
            aria-pressed={returning}
            onClick={() => {
              setPhase('authorisation')
              setReturning(!returning)
              setStep(returning ? 0 : roles.length - 1)
            }}
          >
            Show response path
          </button>
        </div>
      </div>

      <ol className="flow-track" aria-label={returning ? 'Response path' : 'Authorisation path'}>
        {ordered.map((role) => {
          const roleIndex = roles.indexOf(role)
          return (
            <li key={role.name}>
              <button type="button" aria-pressed={roleIndex === step} onClick={() => setStep(roleIndex)}>
                {role.name}
              </button>
            </li>
          )
        })}
      </ol>

      <div className="flow-detail">
        <div aria-live="polite">
          <span className="flow-phase-pill">
            {phase === 'settlement'
              ? 'Clearing & settlement (batch)'
              : returning
                ? 'Real-time authorisation response'
                : 'Real-time authorisation request'}
          </span>
          <h3>{selected.title}</h3>
          <p>{phase === 'settlement' ? selected.settlement : (returning ? selected.response : selected.request)}</p>
          {step === 3 && <p className="flow-network-note">Example network: <NetworkIdentity network={network} /></p>}
        </div>
        <button
          type="button"
          className="flow-toggle"
          onClick={() => {
            if (complete) {
              setReturning(!returning)
              return
            }
            setStep(step + (returning ? -1 : 1))
          }}
        >
          {complete ? (returning ? 'Trace request' : 'Trace response') : 'Next step'}
        </button>
      </div>

      <p className="disclosure flow-note">
        Authorisation happens in seconds at checkout; clearing and settlement take place later between acquiring and issuing banks. One institution can fill multiple roles.
      </p>
      <p className="network-source">
        <a href="https://www.mastercard.com/us/en/for-the-world/prosperity/financial-inclusion-products-and-solutions/masteryourcard/resource-center/how-credit-card-transactions-work.html">Card transaction roles and authorisation</a>
      </p>
    </div>
  )
}
