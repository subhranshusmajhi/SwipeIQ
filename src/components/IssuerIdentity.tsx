import { issuers } from '../data/issuers'
import type { IndianCard } from '../data/types'

interface IssuerIdentityProps {
  card: IndianCard
  compact?: boolean
}

/**
 * Factual regulated issuer badge placed beside (never embedded as a spoofed trademark inside)
 * original illustrative card artwork.
 */
export function IssuerIdentity({ card, compact = false }: IssuerIdentityProps) {
  const issuerRecord = issuers.find((i) => i.id === card.issuerId)
  const accent = issuerRecord?.accentColor ?? '#1E293B'
  const shortCode = issuerRecord?.shortCode ?? card.issuer.slice(0, 2).toUpperCase()

  return (
    <span
      className="sq-issuer-identity"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        fontSize: compact ? 12 : 13,
        fontWeight: 600,
        color: '#111827',
      }}
    >
      <span
        aria-hidden="true"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: compact ? 20 : 24,
          height: compact ? 20 : 24,
          borderRadius: 5,
          background: accent,
          color: '#FFFFFF',
          fontSize: compact ? 9.5 : 10.5,
          fontWeight: 700,
          letterSpacing: '0.04em',
          flexShrink: 0,
        }}
      >
        {shortCode}
      </span>
      <span>{card.issuer}</span>
      {card.coBrandPartner && (
        <span className="sq-pill sq-pill--slate" style={{ fontSize: 11 }}>
          Co-brand: {card.coBrandPartner}
        </span>
      )}
    </span>
  )
}
