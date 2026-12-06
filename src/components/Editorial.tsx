import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { PaymentFlow } from './PaymentFlow'
import { SwipeIQMark } from './SwipeIQMark'
import { cardImage } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'
import '../styles/editorial.css'

const navigation = [
  ['#networks', 'Networks'],
  ['#holographic-studio', '3D Showroom'],
  ['#directory', 'Cards'],
  ['#compare', 'Compare'],
  ['#calculators', 'Calculators'],
  ['#finder', 'Finder'],
  ['#education', 'Learn'],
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
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) dialog.current?.close()
    }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [])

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
        <a className="site-wordmark" href="#top" aria-label="SwipeIQ home"><SwipeIQMark /></a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {navigation.map(([destination, label]) => <a key={destination} href={destination}>{label}</a>)}
          <a className="button site-header__cta" href="#compare">Compare cards</a>
        </nav>
        <button
          className="site-menu-toggle"
          type="button"
          onClick={openMenu}
          aria-controls="mobile-navigation"
          aria-expanded={menuOpen}
          aria-haspopup="dialog"
        >
          Menu
        </button>
      </div>
      <dialog
        id="mobile-navigation"
        className="mobile-nav"
        ref={dialog}
        onClose={() => setMenuOpen(false)}
        aria-label="Navigation menu"
      >
        <div className="container mobile-nav__top">
          <a className="site-wordmark" href="#top" aria-label="SwipeIQ home" onClick={goToSection}><SwipeIQMark /></a>
          <button ref={closeButton} className="site-menu-toggle" type="button" onClick={() => dialog.current?.close()}>Close</button>
        </div>
        <nav className="container mobile-nav__links" aria-label="Mobile navigation">
          {navigation.map(([destination, label]) => <a key={destination} href={destination} onClick={goToSection}>{label}</a>)}
          <a href="#discovery-hub" onClick={goToSection}>Lab &amp; Workspace</a>
        </nav>
      </dialog>
    </header>
  )
}

const sources = {
  rbi: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
  npci: 'https://www.npci.org.in/',
  amex: 'https://www.americanexpress.com/in/credit-cards/',
}

const networks = [
  {
    scene: 'Scene 04 · India’s Domestic & UPI Network',
    name: 'RuPay' as const,
    id: 'rupay',
    finish: 'Iridescent emerald',
    summary: 'Operated by NPCI, RuPay is India’s domestic payment network—and the only credit card rail currently supporting direct QR payments on UPI.',
    issuer: 'Indian public-sector, private, and small finance banks (HDFC, SBI Card, ICICI, Axis, Kotak, YES BANK, AU, PNB, BOBCARD).',
    acceptance: 'Ubiquitous across Indian PoS, ATMs, e-commerce, and P2M UPI QR codes (P2P transfers blocked); international via Discover/Diners/JCB.',
    strengths: 'RuPay Credit Card on UPI convenience, zero-MDR exemption up to ₹2,000 at small merchants, and RuPay Select wellness/lounge perks.',
  },
  {
    scene: 'Scene 04B · Global Four-Party Network',
    name: 'Visa' as const,
    id: 'visa',
    finish: 'Midnight sapphire',
    summary: 'A global four-party payment network powering India’s widest range of cashback, zero-forex travel, debit, and super-premium cards.',
    issuer: 'Indian private, public, and foreign banks (HDFC, SBI Card, ICICI, Axis, IDFC FIRST, Federal, AU, HSBC).',
    acceptance: 'Broadly accepted across India and worldwide at online gateways and physical terminals.',
    strengths: 'Broadest tier ladder from lifetime-free zero-forex cards to Visa Infinite concierge and Priority Pass travel programmes.',
  },
  {
    scene: 'Scene 04C · Global Payment & Rewards Network',
    name: 'Mastercard' as const,
    id: 'mastercard',
    finish: 'Matte graphite',
    summary: 'A global four-party scheme issuing co-branded shopping, dining, debit, and World/World Elite travel cards across India.',
    issuer: 'Licensed Indian banks (HDFC, Axis, ICICI, RBL, Standard Chartered, Kotak).',
    acceptance: 'Widely accepted across Indian and international merchants, subject to terminal support.',
    strengths: 'Strong dining/grocery co-brands (Swiggy HDFC), zero-forex travel options (RBL World Safari), and Priceless merchant offers.',
  },
  {
    scene: 'Scene 04D · Closed-Loop & Charge Card Network',
    name: 'American Express' as const,
    id: 'american-express',
    finish: 'Pearl platinum',
    summary: 'A closed-loop network in India that directly underwrites credit & charge cards (plus select licensed bank dual-variants like ICICI Sapphiro).',
    issuer: 'American Express Banking Corp. (India) and select licensed bank co-issuers.',
    acceptance: 'Strong online and metro merchant coverage; narrower offline acceptance in Tier-2/3 towns compared to RuPay, Visa, or Mastercard.',
    strengths: 'Disciplined monthly milestone rewards (MRCC, Gold Charge, Platinum Travel), non-expiring points, and 1:1 Marriott Bonvoy transfers.',
  },
]

export function Networks() {
  return (
    <section id="networks" className="section networks" aria-labelledby="networks-heading">
      <div className="container">
        <div className="chapters-intro">
          <p className="eyebrow">Scene 02B · Four networks in India</p>
          <h2 id="networks-heading" className="section-title">Meet India’s four networks.</h2>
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
                  <div><dt>Who issues it in India</dt><dd>{network.issuer}</dd></div>
                  <div><dt>Acceptance</dt><dd>{network.acceptance}</dd></div>
                  <div><dt>Typical strengths</dt><dd>{network.strengths}</dd></div>
                </dl>
                <a
                  className="network-inspect"
                  href="#top"
                  onClick={() => {
                    document.dispatchEvent(new CustomEvent('swipeiq:choose-network', { detail: network.name }))
                  }}
                >
                  Inspect the {network.name} 3D model <span aria-hidden="true">↗</span>
                </a>
              </div>
              <div className="network-chapter-art">
                <div className="network-scaffold" aria-hidden="true" />
                <img className="network-artwork" src={cardImage(network.name)} width="1024" height="646" alt="" loading="lazy" decoding="async" />
                <p>{network.finish} <span aria-hidden="true">/</span> Illustrative card design</p>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="container">
        <p className="network-source">
          See official regulatory &amp; scheme documentation from{' '}
          <a href={sources.rbi} target="_blank" rel="noopener noreferrer">RBI Master Directions</a>,{' '}
          <a href={sources.npci} target="_blank" rel="noopener noreferrer">NPCI (RuPay &amp; UPI)</a>, and{' '}
          <a href={sources.amex} target="_blank" rel="noopener noreferrer">American Express India</a>.
        </p>
      </div>
    </section>
  )
}

export function HowItWorks() {
  return (
    <section id="payment-flow" className="section how-it-works" aria-labelledby="how-it-works-heading">
      <div className="container how-it-works__inner">
        <p className="eyebrow">Scene 04 · RuPay on UPI &amp; Payment Architecture</p>
        <h2 id="how-it-works-heading" className="section-title">NPCI &amp; networks route the payment.<br />The issuing bank sets the terms.</h2>
        <div className="how-it-works__body">
          <div className="how-it-works__copy">
            <p>
              Whether you tap a Visa/Mastercard card or scan a merchant QR using a RuPay credit card on UPI, the payment network switches encrypted authorisation between the merchant’s acquirer and your issuing bank.
            </p>
            <p>
              For RuPay Credit Card on UPI, NPCI permits Person-to-Merchant (P2M) transactions authenticated via your UPI PIN—while blocking P2P transfers and cash withdrawals. Small merchants (turnover ≤₹20L) pay 0% MDR up to ₹2,000, whereas larger transactions carry credit card MDR.
            </p>
            <p>
              Your RBI-regulated issuer (never a fintech app alone) underwrites the credit limit, sets the 36%–45%+ p.a. finance rate, enforces reward caps, and governs RBI 7-day card closure rules.
            </p>
          </div>
          <div>
            <PaymentFlow />
            <p className="network-source">
              Grounded in <a href={sources.rbi} target="_blank" rel="noopener noreferrer">RBI Card Conduct Directions</a> &amp; <a href={sources.npci} target="_blank" rel="noopener noreferrer">NPCI RuPay-on-UPI rules</a>.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function MobileCompareBar() {
  return (
    <div className="mobile-compare-bar">
      <a className="button" href="#directory">Browse cards</a>
      <a className="button button--secondary" href="#compare">Compare</a>
    </div>
  )
}
