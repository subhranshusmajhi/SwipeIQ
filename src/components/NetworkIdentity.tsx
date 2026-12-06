import type { Network } from '../data/types'

interface NetworkIdentityProps {
  network: Network
  variant?: 'badge' | 'emblem' | 'wordmark'
  tone?: 'auto' | 'light' | 'dark'
  className?: string
}

// Original geometric network indicators paired with accurate text identifiers.
// SwipeIQ does not reproduce proprietary network trademarks without permission.
function RuPayIndicator() {
  return (
    <svg className="network-mark network-mark--rupay" viewBox="0 0 28 24" width="22" height="19" aria-hidden="true" focusable="false">
      <polygon points="3,4 16,4 11,12 16,20 3,20 8,12" fill="#14B8A6" />
      <polygon points="14,4 25,12 14,20 18.5,12" fill="#F59E0B" />
    </svg>
  )
}

function VisaIndicator({ tone }: { tone: 'auto' | 'light' | 'dark' }) {
  const main = tone === 'light' ? '#1D4ED8' : '#7AA8FF'
  return (
    <svg className="network-mark network-mark--visa" viewBox="0 0 28 24" width="22" height="19" aria-hidden="true" focusable="false">
      <path d="M3 5h7l5 14h-4.5L6 8.5 3 5Z" fill="#F59E0B" />
      <path d="M12.5 5H25l-7 14h-4.5l5.2-10.5H14L12.5 5Z" fill={main} />
    </svg>
  )
}

function MastercardIndicator() {
  return (
    <svg className="network-mark network-mark--mc" viewBox="0 0 32 24" width="24" height="18" aria-hidden="true" focusable="false">
      <circle cx="11.5" cy="12" r="8.2" fill="none" stroke="#FB7185" strokeWidth="2.4" />
      <circle cx="20.5" cy="12" r="8.2" fill="none" stroke="#FBBF24" strokeWidth="2.4" />
      <circle cx="16" cy="12" r="3.2" fill="#F97316" />
    </svg>
  )
}

function AmexIndicator() {
  return (
    <svg className="network-mark network-mark--amex" viewBox="0 0 28 24" width="22" height="19" aria-hidden="true" focusable="false">
      <rect x="2" y="3" width="24" height="18" rx="3.5" fill="none" stroke="#93C5FD" strokeWidth="2" />
      <path d="M7 15.5 11.5 8.5 16 15.5M15 8.5l6 7M21 8.5l-6 7" stroke="#E2E8F0" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

export function NetworkIdentity({
  network,
  variant = 'badge',
  tone = 'auto',
  className = '',
}: NetworkIdentityProps) {
  const classes = ['network-identity', `network-identity--${variant}`, className].filter(Boolean).join(' ')
  return (
    <span className={classes} data-network={network}>
      {network === 'RuPay' && <RuPayIndicator />}
      {network === 'Visa' && <VisaIndicator tone={tone} />}
      {network === 'Mastercard' && <MastercardIndicator />}
      {network === 'American Express' && <AmexIndicator />}
      <span className={variant === 'wordmark' ? 'network-identity__label network-identity__label--prominent' : 'network-identity__label'}>
        {network}
      </span>
    </span>
  )
}
