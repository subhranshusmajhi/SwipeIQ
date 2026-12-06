import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { PaymentFlow } from './PaymentFlow'
import { TriptychMark } from './TriptychMark'
import { cardImage } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'
import '../styles/editorial.css'

const navigation = [
  ['#networks', 'Networks'],
  ['#holographic-studio', '3D Cards'],
  ['#connectivity', 'Globe'],
  ['#compare', 'Compare'],
  ['#finder', 'Find a card'],
  ['#faq', 'FAQ'],
] as const

export function Header() {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const closeButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY >= 80)
    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    return () => window.removeEventListener('scroll', updateScroll)
  }, [])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 768px)')
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) dialog.current?.close()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    document.body.classList.add('triptych-menu-open')
    return () => document.body.classList.remove('triptych-menu-open')
  }, [menuOpen])

  function openMenu() {
    dialog.current?.showModal()
    closeButton.current?.focus()
    setMenuOpen(true)
  }

  function goToSection(event: MouseEvent<HTMLAnchorElement>) {
    const target = document.getElementById(event.currentTarget.hash.slice(1))
    dialog.current?.close()
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1')
      window.requestAnimationFrame(() => target.focus({ preventScroll: true }))
    }
  }

  return (
    <header className={`site-header${scrolled ? ' site-header--solid' : ''}`}>
      <div className="container site-header__inner">
        <a className="site-wordmark" href="#top" aria-label="Triptych home"><TriptychMark /></a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map(([destination, label]) => <a key={destination} href={destination}>{label}</a>)}
          <a className="button site-header__cta" href="#compare">Compare cards</a>
        </nav>
        <button className="site-menu-toggle" type="button" onClick={openMenu} aria-controls="mobile-navigation" aria-expanded={menuOpen} aria-haspopup="dialog">Menu</button>
      </div>
      <dialog id="mobile-navigation" className="mobile-nav" ref={dialog} onClose={() => setMenuOpen(false)} aria-label="Navigation menu">
        <div className="container mobile-nav__top">
          <a className="site-wordmark" href="#top" aria-label="Triptych home" onClick={goToSection}><TriptychMark /></a>
          <button ref={closeButton} className="site-menu-toggle" type="button" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <nav className="container mobile-nav__links" aria-label="Mobile navigation">
          {navigation.map(([destination, label]) => <a key={destination} href={destination} onClick={goToSection}>{label}</a>)}
        </nav>
      </dialog>
    </header>
  )
}

const sources = {
  acceptance: 'https://www.psr.org.uk/media/sogjjvl4/mr22-110-card-sp-fees-mr-final-report-publication-redacted-mar-2025-updated.pdf#page=45',
  visa: 'https://www.visa.co.uk/content/dam/VCOM/regional/ve/unitedkingdom/PDF/visa-in-europe/uk-vel-pfmi-2024.pdf#page=8',
  mastercard: 'https://www.mastercard.co.uk/content/mccom/en-gb/frequently-asked-questions.html',
  americanExpress: 'https://www.sec.gov/Archives/edgar/data/4962/000000496226000080/axp-20251231.htm',
}

const networks = [
  {
    scene: 'Scene III · Sapphire architecture',
    name: 'Visa' as const,
    id: 'visa',
    finish: 'Midnight sapphire',
    summary: 'A global four-party payment network engineered for everyday retail and cross-border travel.',
    issuer: 'Banks and building societies.',
    acceptance: 'Broadly accepted across the UK and worldwide. Always check specific merchants when travelling.',
    strengths: 'Ranges from straightforward no-fee everyday cards to zero-foreign-fee travel cards.',
  },
  {
    scene: 'Scene IV · Warm bronze & titanium',
    name: 'Mastercard' as const,
    id: 'mastercard',
    finish: 'Titanium graphite',
    summary: 'A global payment scheme powering consumer credit cards across high-street and digital issuers.',
    issuer: 'Banks, retailers and licensed financial institutions.',
    acceptance: 'Broadly accepted across the UK and worldwide, subject to merchant terminal support.',
    strengths: 'Spans supermarket loyalty points, fee-free overseas spending and tiered cashback programmes.',
  },
  {
    scene: 'Scene V · Platinum daylight gallery',
    name: 'American Express' as const,
    id: 'american-express',
    finish: 'Brushed platinum',
    summary: 'A closed-loop and licensed payment network that also underwrites and issues cards directly.',
    issuer: 'American Express and licensed issuing partners in selected markets.',
    acceptance: 'Accepted by major UK and international merchants, though UK coverage is narrower than Visa or Mastercard.',
    strengths: 'Known for cashback tiers, travel loyalty partnerships and cardmember service benefits.',
  },
]

export function Networks() {
  return (
    <section id="networks" className="section networks" aria-labelledby="networks-heading">
      <div className="container">
        <div className="chapters-intro">
          <h2 id="networks-heading" className="section-title">Meet the networks.</h2>
          <nav aria-label="Network showcases">
            {networks.map((network) => <a key={network.id} href={'#' + network.id}>{network.name}</a>)}
          </nav>
        </div>
      </div>
      <div className="network-chapters">
        {networks.map((network) => (
          <article className="network-chapter" id={network.id} key={network.name} data-network={network.name}>
            <div className="container network-chapter-inner">
              <div className="network-chapter-copy">
                <p className="eyebrow">{network.scene}</p>
                <h3>
                  <NetworkIdentity
                    network={network.name}
                    variant="wordmark"
                    tone={network.name === 'American Express' ? 'light' : 'auto'}
                  />
                </h3>
                <p className="network__intro">{network.summary}</p>
                <dl>
                  <div><dt>Who issues it</dt><dd>{network.issuer}</dd></div>
                  <div><dt>Acceptance</dt><dd>{network.acceptance}</dd></div>
                  <div><dt>Typical strengths</dt><dd>{network.strengths}</dd></div>
                </dl>
                <a className="network-inspect" href="#top" onClick={() => {
                  document.dispatchEvent(new CustomEvent('triptych:choose-network', { detail: network.name }))
                }}>Inspect the {network.name} model <span aria-hidden="true">↗</span></a>
              </div>
              <div className="network-chapter-art">
                <div className="network-scaffold" aria-hidden="true" />
                <img className="network-artwork" src={cardImage(network.name)} width="1024" height="646" alt="" loading="lazy" decoding="async" />
                <p>{network.finish} <span aria-hidden="true">/</span> Conceptual model</p>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="container">
        <p className="network-source">See the <a href={sources.acceptance}>Payment Systems Regulator's review of UK card acceptance</a>.</p>
      </div>
    </section>
  )
}

export function HowItWorks() {
  return (
    <section id="payment-flow" className="section how-it-works" aria-labelledby="how-it-works-heading">
      <div className="container how-it-works__inner">
        <p className="eyebrow">Scene VII · Payment architecture</p>
        <h2 id="how-it-works-heading" className="section-title">The network moves the money.<br />The issuer lends it.</h2>
        <div className="how-it-works__body">
          <div className="how-it-works__copy">
            <p>A payment network routes encrypted messages between the merchant’s acquirer and your card issuer. For a credit card, the issuer underwrites the credit limit, sets the interest rate and defines most fees and rewards.</p>
            <p>Banks and building societies issue Visa and Mastercard products. American Express operates its network and issues cards directly in the UK, alongside licensed partners globally.</p>
            <p>Authorisation verifies funds in real time at checkout, whereas clearing and settlement transfer net funds between institutions afterward.</p>
          </div>
          <div>
            <PaymentFlow />
            <p className="network-source">See the network disclosures from <a href={sources.visa}>Visa</a>, <a href={sources.mastercard}>Mastercard</a> and <a href={sources.americanExpress}>American Express</a>.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function MobileCompareBar() {
  return (
    <div className="mobile-compare-bar">
      <a className="button" href="#compare">Compare cards</a>
    </div>
  )
}
