import { useEffect, useRef, useState } from 'react'
import type { Network } from '../data/types'
import { formation } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'
import type { PaymentFlowScene } from './paymentFlowScene'

const roles = [
  {
    name: 'Cardholder',
    title: 'You tap, swipe or scan UPI QR',
    request: 'You tap NFC (PIN-free up to ₹5,000), enter tokenized card details, or scan a merchant QR with a linked RuPay credit card using your UPI PIN.',
    response: 'Checkout displays instant approval or decline based on issuer risk & limit checks.',
    settlement: 'The spend appears as pending, then posts to your monthly statement cycle.',
  },
  {
    name: 'Merchant',
    title: 'The merchant requests authorisation',
    request: 'The merchant PoS, gateway, or BharatQR/UPI app sends the amount and Merchant Category Code (MCC) to its acquiring bank.',
    response: 'Merchant receives approval and completes your order or dine-in bill.',
    settlement: 'At batch close, captured funds are credited minus applicable MDR (0% up to ₹2,000 for eligible small merchants on RuPay-on-UPI).',
  },
  {
    name: 'Acquirer',
    title: 'Acquiring bank routes the transaction',
    request: 'The merchant’s acquirer packages the ISO-8583 / UPI switch payload and forwards it to NPCI (RuPay/UPI), Visa, Mastercard, or Amex.',
    response: 'Relays the cryptogram and authorisation code back to the merchant terminal.',
    settlement: 'Receives net settlement from the issuing bank via the payment scheme.',
  },
  {
    name: 'Network',
    title: 'NPCI / Card Scheme switches & clears',
    request: 'Identifies the issuing bank via BIN/VPA, applies network fraud scoring, and routes the real-time authorisation.',
    response: 'Returns the issuer’s decision in milliseconds.',
    settlement: 'Separately nets clearing files across participating Indian & global banks for settlement.',
  },
  {
    name: 'Issuer',
    title: 'Your RBI-regulated bank authorises',
    request: 'Your issuing bank verifies PIN/cryptogram, available credit limit (or savings balance for debit), and 24h RuPay UPI cooling limits.',
    response: 'Approves or declines and posts the transaction; applies MCC-based rewards or exclusions.',
    settlement: 'Pays net funds (less interchange) to the acquirer and bills you on your statement date.',
  },
] as const

export function PaymentFlow() {
  const [step, setStep] = useState(0)
  const [returning, setReturning] = useState(false)
  const [phase, setPhase] = useState<'authorisation' | 'settlement'>('authorisation')
  const [network, setNetwork] = useState<Network>('RuPay')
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
        Authorisation occurs in milliseconds at checkout or UPI QR scan; clearing and settlement occur later between acquiring and issuing banks.
      </p>
    </div>
  )
}
