import { NETWORK_BRAND_REGISTRY, type ExtendedNetwork } from '../data/brandRegistry'

interface NetworkIdentityProps {
  network: ExtendedNetwork
  variant?: 'badge' | 'emblem' | 'wordmark'
  tone?: 'auto' | 'light' | 'dark'
  className?: string
}

/**
 * Factual typographic network identifier with official palette accent cues.
 * Intentionally avoids recreating trademarked vector marks without formal license.
 */
export function NetworkIdentity({
  network,
  variant = 'badge',
  tone = 'auto',
  className = '',
}: NetworkIdentityProps) {
  const brand = NETWORK_BRAND_REGISTRY[network]
  const classes = ['network-identity', `network-identity--${variant}`, className].filter(Boolean).join(' ')
  const dotColor = tone === 'dark' ? '#FFFFFF' : brand.officialHex

  return (
    <span className={classes} data-network={network}>
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          width: variant === 'wordmark' ? 18 : 14,
          justifyContent: 'center',
        }}
      >
        {network === 'Mastercard' ? (
          <>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#EB001B', display: 'inline-block' }} />
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#F79E1B', marginLeft: -3, display: 'inline-block' }} />
          </>
        ) : network === 'RuPay' ? (
          <>
            <span style={{ width: 4, height: 10, borderRadius: 2, background: '#0F766E', display: 'inline-block' }} />
            <span style={{ width: 4, height: 10, borderRadius: 2, background: '#EA580C', display: 'inline-block' }} />
          </>
        ) : (
          <span
            style={{
              width: 9,
              height: 9,
              borderRadius: network === 'American Express' ? 2 : '50%',
              background: dotColor,
              display: 'inline-block',
            }}
          />
        )}
      </span>
      <span
        className={variant === 'wordmark' ? 'network-identity__label network-identity__label--prominent' : 'network-identity__label'}
        style={{ fontWeight: 700, letterSpacing: '0.01em' }}
      >
        {network}
      </span>
    </span>
  )
}
