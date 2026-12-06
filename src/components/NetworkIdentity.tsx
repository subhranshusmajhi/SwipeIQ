import type { Network } from '../data/cards'

interface NetworkIdentityProps {
  network: Network
  variant?: 'badge' | 'emblem' | 'wordmark'
  tone?: 'auto' | 'light' | 'dark'
  className?: string
}

function VisaLogo({ tone }: { tone: 'auto' | 'light' | 'dark' }) {
  const fill = tone === 'light' ? '#1434CB' : 'currentColor'
  const wing = '#F7B600'
  return (
    <svg className="network-mark network-mark--visa" viewBox="0 0 88 28" width="52" height="17" aria-hidden="true" focusable="false">
      <path d="M37.4 2.2 31.6 25.8h-5.3L32.1 2.2h5.3Zm24.3 15.2 2.8-7.7 1.6 7.7h-4.4Zm5.9 8.4h4.9L68.2 2.2h-4.5c-1 0-1.9.6-2.3 1.5l-8.1 22.1h5.6l1.1-3.1h6.8l.8 3.1Zm-14.1-7.7c0-6.2-8.6-6.6-8.5-9.4 0-.8.8-1.7 2.6-1.9.9-.1 3.3-.2 6.1 1.1l1.1-5.1C53.3 2 51.3 1.5 48.8 1.5c-5.3 0-9 2.8-9 6.8 0 3 2.7 4.6 4.7 5.6 2.1 1 2.8 1.7 2.8 2.6 0 1.4-1.7 2-3.3 2-2.8 0-4.4-.7-5.7-1.3l-1 5.3c1.3.6 3.7 1.1 6.2 1.1 5.6.1 9.3-2.7 10-5.5ZM26.4 2.2 17.8 25.8h-5.7L7.9 7c-.3-1-.5-1.4-1.3-1.8C5.4 4.5 3.4 3.8 1.6 3.4l.1-1.2h9.1c1.2 0 2.2.8 2.5 2.1l2.2 12 5.5-14.1h5.4Z" fill={fill} />
      <path d="M1.7 2.2h8.9c1.2 0 2.1.7 2.4 1.8l1 5.2C11.7 6 7.4 3.8 1.7 2.2Z" fill={wing} />
    </svg>
  )
}

function MastercardLogo() {
  return (
    <svg className="network-mark network-mark--mc" viewBox="0 0 46 28" width="32" height="20" aria-hidden="true" focusable="false">
      <circle cx="16.5" cy="14" r="11" fill="#EB001B" />
      <circle cx="29.5" cy="14" r="11" fill="#F79E1B" />
      <path d="M23 5.5a11 11 0 0 0 0 17 11 11 0 0 0 0-17Z" fill="#FF5F00" />
    </svg>
  )
}

function AmexLogo() {
  return (
    <svg className="network-mark network-mark--amex" viewBox="0 0 36 28" width="26" height="20" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="34" height="26" rx="3.5" fill="#006FCF" stroke="#8AC6FF" strokeWidth="1.2" />
      <rect x="3.5" y="3.5" width="29" height="21" rx="2" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.7" />
      <text x="18" y="13" textAnchor="middle" fill="#FFFFFF" fontFamily="Inter Variable, Inter, Arial, sans-serif" fontSize="6.7" fontWeight="800" letterSpacing="0.5">AM</text>
      <text x="18" y="21" textAnchor="middle" fill="#FFFFFF" fontFamily="Inter Variable, Inter, Arial, sans-serif" fontSize="6.7" fontWeight="800" letterSpacing="0.5">EX</text>
    </svg>
  )
}

export function NetworkIdentity({ network, variant = 'badge', tone = 'auto', className = '' }: NetworkIdentityProps) {
  const classes = ['network-identity', `network-identity--${variant}`, className].filter(Boolean).join(' ')
  return (
    <span className={classes} data-network={network}>
      {network === 'Visa' && <VisaLogo tone={tone} />}
      {network === 'Mastercard' && <MastercardLogo />}
      {network === 'American Express' && <AmexLogo />}
      <span className={variant === 'wordmark' ? 'network-identity__label network-identity__label--prominent' : network === 'Visa' ? 'sr-only' : 'network-identity__label'}>
        {network}
      </span>
    </span>
  )
}
