import { useState } from 'react'
import { productCardImage } from './cardArt'
import { getCardVisualProfile } from '../data/cardVisuals'
import type { IndianCard } from '../data/types'

interface CardArtworkProps {
  card: IndianCard
  showBackToggle?: boolean
  size?: 'compact' | 'detail'
}

export function CardArtwork({ card, showBackToggle = true, size = 'compact' }: CardArtworkProps) {
  const [back, setBack] = useState(false)
  const profile = getCardVisualProfile(card)
  const isPortrait = profile.orientation === 'portrait' || profile.orientation === 'virtual-portrait'
  const w = isPortrait ? 646 : 1024
  const h = isPortrait ? 1024 : 646

  const imgClass = [
    'sq-art-img',
    isPortrait ? 'sq-art-img--portrait' : 'sq-art-img--landscape',
  ].join(' ')

  return (
    <figure className="sq-art-box" style={size === 'detail' ? { maxWidth: isPortrait ? 200 : 300 } : undefined}>
      {showBackToggle ? (
        <button
          type="button"
          className="sq-art-btn"
          aria-label={`Flip original illustration for ${card.name}`}
          aria-pressed={back}
          onClick={() => setBack((prev) => !prev)}
        >
          <img
            className={imgClass}
            src={productCardImage(card, back)}
            alt={`Original illustrative card representation for ${card.name}`}
            width={w}
            height={h}
            loading="eager"
            decoding="async"
          />
        </button>
      ) : (
        <img
          className={imgClass}
          src={productCardImage(card, false)}
          alt={`Original illustrative card representation for ${card.name}`}
          width={w}
          height={h}
          loading="eager"
          decoding="async"
        />
      )}
      <figcaption className="sq-art-caption">
        Original illustrative representation. Actual issuer artwork and materials may differ.
      </figcaption>
    </figure>
  )
}
