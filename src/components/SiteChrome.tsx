import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent, ReactNode } from 'react'
import { cards, formatISTDate } from '../data/cards'
import { getCopy, type LocaleCode } from '../i18n'
import { navigate, type RouteKind } from '../lib/router'
import { SwipeIQMark } from './SwipeIQMark'

interface NavLinkProps {
  to: string
  children: ReactNode
  className?: string
  style?: CSSProperties
  ariaLabel?: string
  ariaCurrent?: 'page' | undefined
  onClick?: () => void
}

export function RouteLink({ to, children, className, style, ariaLabel, ariaCurrent, onClick }: NavLinkProps) {
  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
    e.preventDefault()
    onClick?.()
    navigate(to)
  }

  return (
    <a href={to} className={className} style={style} aria-label={ariaLabel} aria-current={ariaCurrent} onClick={handleClick}>
      {children}
    </a>
  )
}

const primaryLinks = [
  { to: '/cards', label: 'Cards', match: 'directory' },
  { to: '/compare', label: 'Compare', match: 'compare' },
  { to: '/swipe', label: 'What Should I Swipe?', match: 'swipe' },
  { to: '/calculators', label: 'Calculators', match: 'calculators' },
  { to: '/xray', label: 'Card X-Ray', match: 'xray' },
  { to: '/changes', label: 'Changes', match: 'changes' },
  { to: '/learn', label: 'Learn', match: 'learn' },
] as const

export function SiteHeader({ route, compareCount }: { route: RouteKind; compareCount: number }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1061px)')
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) dialog.current?.close()
    }
    desktop.addEventListener('change', onChange)
    return () => desktop.removeEventListener('change', onChange)
  }, [])

  function openMenu() {
    dialog.current?.showModal()
    closeBtn.current?.focus()
    setMenuOpen(true)
  }

  function closeMenu() {
    dialog.current?.close()
    setMenuOpen(false)
  }

  return (
    <header className="sq-header">
      <div className="sq-container sq-header__inner">
        <RouteLink
          to="/"
          className="sq-brand"
          ariaCurrent={route.name === 'home' ? 'page' : undefined}
        >
          <span className="sr-only">SwipeIQ Home</span>
          <SwipeIQMark onLight />
          <span className="sq-brand__tag">Know the value of every swipe.</span>
        </RouteLink>

        <nav className="sq-nav" aria-label="Main navigation">
          {primaryLinks.map((item) => (
            <RouteLink
              key={item.to}
              to={item.to}
              ariaCurrent={route.name === item.match ? 'page' : undefined}
            >
              {item.label}
            </RouteLink>
          ))}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <RouteLink to="/compare" className="sq-header__cta">
            Arena ({compareCount}/4)
          </RouteLink>
          <button
            type="button"
            className="sq-menu-btn"
            onClick={openMenu}
            aria-controls="mobile-navigation"
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
          >
            Menu
          </button>
        </div>
      </div>

      <dialog
        id="mobile-navigation"
        className="mobile-nav"
        ref={dialog}
        onClose={() => setMenuOpen(false)}
        aria-label="Navigation menu"
      >
        <div className="sq-container mobile-nav__top">
          <RouteLink to="/" className="sq-brand" onClick={closeMenu}>
            <span className="sr-only">SwipeIQ Home</span>
            <SwipeIQMark onLight />
          </RouteLink>
          <button ref={closeBtn} type="button" className="sq-menu-btn" style={{ display: 'inline-flex' }} onClick={closeMenu}>
            Close
          </button>
        </div>
        <nav className="sq-container mobile-nav__links" aria-label="Mobile navigation">
          <RouteLink to="/" onClick={closeMenu}>Home</RouteLink>
          {primaryLinks.map((item) => (
            <RouteLink key={item.to} to={item.to} onClick={closeMenu}>
              {item.label}
            </RouteLink>
          ))}
          <RouteLink to="/merchants" onClick={closeMenu}>Merchant Intelligence</RouteLink>
          <RouteLink to="/wallet" onClick={closeMenu}>Wallet Intelligence</RouteLink>
          <RouteLink to="/issuers" onClick={closeMenu}>Issuers Registry (22)</RouteLink>
        </nav>
      </dialog>
    </header>
  )
}

interface SiteFooterProps {
  locale: LocaleCode
  onChangeLocale: (next: LocaleCode) => void
}

export function SiteFooter({ locale, onChangeLocale }: SiteFooterProps) {
  const copy = getCopy(locale)
  const verifiedDates = [...new Set(cards.map((c) => c.lastVerified))].sort()
  const latest = verifiedDates[verifiedDates.length - 1]

  return (
    <footer className="sq-footer">
      <div className="sq-container">
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
          <RouteLink to="/" className="sq-brand">
            <span className="sr-only">SwipeIQ Home</span>
            <SwipeIQMark onLight={false} />
          </RouteLink>

          <div className="footer-lang-switch" role="group" aria-label="Language architecture">
            <button type="button" aria-pressed={locale === 'en-IN'} onClick={() => onChangeLocale('en-IN')}>
              English (India)
            </button>
            <button type="button" aria-pressed={locale === 'hi-IN'} onClick={() => onChangeLocale('hi-IN')}>
              हिन्दी (Preview)
            </button>
          </div>
        </div>

        <p style={{ marginTop: 18, fontSize: 13.5, lineHeight: 1.6, color: '#cbd5e1', maxWidth: '92ch' }}>
          SwipeIQ is an independent financial information and comparison platform. It is not affiliated with, endorsed by, or sponsored by NPCI/RuPay, Visa, Mastercard, American Express, or any bank or card issuer unless explicitly disclosed. Information is provided for educational and informational purposes only and does not constitute financial advice. Card terms may change. Always verify official issuer information and applicable MITC before applying.
        </p>
        <p style={{ marginTop: 6, fontSize: 12.5, color: '#94a3b8' }}>
          {copy.footerDisclosure} Original illustrative representation. Actual issuer artwork and materials may differ. Last source sweep: <time dateTime={latest}>{formatISTDate(latest)}</time> (IST).
        </p>

        <div className="sq-footer__grid">
          <div>
            <h2 style={{ fontSize: 15, color: '#ffffff', marginBottom: 10 }}>Intelligence Tools</h2>
            <nav className="sq-footer__nav" aria-label="Platform tools">
              <RouteLink to="/cards">Card Directory</RouteLink>
              <RouteLink to="/compare">Comparison Arena</RouteLink>
              <RouteLink to="/swipe">What Should I Swipe?</RouteLink>
              <RouteLink to="/merchants">Merchant Intelligence</RouteLink>
              <RouteLink to="/wallet">Wallet Intelligence</RouteLink>
              <RouteLink to="/calculators">Calculators</RouteLink>
              <RouteLink to="/xray">Card X-Ray 3D</RouteLink>
              <RouteLink to="/changes">Change Radar</RouteLink>
              <RouteLink to="/lounges">Lounge Guide</RouteLink>
              <RouteLink to="/points">Points Value</RouteLink>
            </nav>
          </div>

          <div>
            <h2 style={{ fontSize: 15, color: '#ffffff', marginBottom: 10 }}>Policies &amp; Governance</h2>
            <nav className="sq-footer__nav" aria-label="Legal policies">
              <RouteLink to="/privacy">Privacy Policy (DPDP)</RouteLink>
              <RouteLink to="/terms">Terms of Use</RouteLink>
              <RouteLink to="/disclaimer">Financial &amp; Trademark Disclaimer</RouteLink>
              <RouteLink to="/methodology">Comparison Methodology</RouteLink>
              <RouteLink to="/editorial-policy">Editorial &amp; Affiliate Policy</RouteLink>
              <RouteLink to="/data-correction">Report Data Correction</RouteLink>
              <RouteLink to="/contact">Contact &amp; Ombudsman</RouteLink>
            </nav>
          </div>

          <div>
            <h2 style={{ fontSize: 15, color: '#ffffff', marginBottom: 10 }}>Authoritative Coverage</h2>
            <p style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.55 }}>
              {cards.length} verified &amp; partially verified products across 22 Indian banks and NBFC card subsidiaries. Affiliate/ad slots remain disabled until authorized. Zero PAN, Aadhaar, card numbers, CVVs, or OTPs collected.
            </p>
            <p style={{ marginTop: 8, fontSize: 13 }}>
              <RouteLink to="/issuers">Inspect 22-Issuer Registry →</RouteLink>
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}
