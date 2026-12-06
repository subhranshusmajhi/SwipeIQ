import { useState, type CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cards, formatForeignFee, formatGBP, type Card } from '../data/cards'
import { cardImage } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })

function issuerMonogram(issuer: string): { code: string; tone: string } {
  const lower = issuer.toLowerCase()
  if (lower.includes('barclay')) return { code: 'BB', tone: '#2259a8' }
  if (lower.includes('nationwide')) return { code: 'NW', tone: '#1c3e7e' }
  if (lower.includes('lloyds')) return { code: 'LB', tone: '#186346' }
  if (lower.includes('newday') || lower.includes('john lewis')) return { code: 'JL', tone: '#2a5a4d' }
  if (lower.includes('american express')) return { code: 'AX', tone: '#1f539e' }
  return { code: issuer.slice(0, 2).toUpperCase(), tone: '#374868' }
}

function ProductArt({ card }: { card: Card }) {
  const [back, setBack] = useState(false)
  return (
    <figure className="sample-artwork-wrap">
      <button type="button" className="sample-artwork-toggle" aria-label={`Flip illustrative card for ${card.name}`} aria-pressed={back} onClick={() => setBack(!back)}>
        <span className="sample-artwork-turn" aria-hidden="true">
          <img src={cardImage(card.network)} alt="" width="1024" height="646" loading="lazy" decoding="async" />
          <img src={cardImage(card.network, true)} alt="" width="1024" height="646" loading="lazy" decoding="async" />
        </span>
      </button>
      <figcaption className="sample-artwork-caption">Illustration · Select to flip</figcaption>
    </figure>
  )
}

function SampleCard({ card, index }: { card: Card; index: number }) {
  const headingId = `card-title-${card.id}`
  const reducedMotion = useReducedMotion()
  const badge = issuerMonogram(card.issuer)

  return (
    <motion.article
      className="sample-card"
      id={`card-${card.id}`}
      data-network={card.network}
      aria-labelledby={headingId}
      tabIndex={-1}
      initial={false}
      whileInView={reducedMotion ? undefined : { opacity: [0.82, 1], y: [16, 0] }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ delay: index * 0.06, duration: 0.45, ease: 'easeOut' }}
    >
      <ProductArt card={card} />

      <div className="sample-card-copy">
        <p className="eyebrow sample-network"><NetworkIdentity network={card.network} /></p>
        <h3 id={headingId}>{card.name}</h3>
        <p className="sample-issuer">
          <span className="sample-issuer-badge" style={{ '--issuer-tone': badge.tone } as CSSProperties} aria-hidden="true">
            {badge.code}
          </span>
          <span>{card.issuer}</span>
        </p>

        <dl className="sample-facts">
          <div>
            <dt>Representative APR</dt>
            <dd>{card.representativeApr === null ? 'Unavailable' : `${card.representativeApr}%`}</dd>
            {card.aprNote && <dd className="sample-note">{card.aprNote}</dd>}
          </div>
          <div>
            <dt>Foreign purchase fee</dt>
            <dd>{formatForeignFee(card.foreignTransactionFee)}</dd>
          </div>
          <div className="sample-rewards">
            <dt>Rewards</dt>
            <dd>{card.rewards}</dd>
          </div>
        </dl>

        <details className="sample-details">
          <summary>Benefits and eligibility</summary>
          {card.benefits.length > 0 && (
            <ul>
              {card.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}
            </ul>
          )}
          <p>{card.eligibilityDisclosures}</p>
          {Boolean(card.additionalSources?.length) && (
            <ul className="sample-additional-sources">
              {card.additionalSources?.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${source.label} for ${card.name} (opens in a new tab)`}
                  >
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </details>
      </div>

      <div className="sample-card-action">
        <div>
          <p className="eyebrow">Annual fee</p>
          <p className="sample-fee">{formatGBP(card.annualFee)}</p>
          {card.feeNote && <p className="sample-note">{card.feeNote}</p>}
        </div>
        <a
          className="button sample-apply"
          href={card.applicationUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Apply for ${card.name} with ${card.issuer} (opens in a new tab)`}
        >
          Apply
        </a>
        <div className="sample-source">
          <a
            href={card.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Issuer terms for ${card.name} (opens in a new tab)`}
          >
            Issuer terms
          </a>
          <p>Checked <time dateTime={card.lastVerified}>{dateFormat.format(new Date(card.lastVerified))}</time></p>
        </div>
      </div>
    </motion.article>
  )
}

export function SampleCards() {
  return (
    <section className="section sample-section" id="sample-cards" aria-labelledby="sample-title">
      <div className="container">
        <p className="eyebrow">UK credit cards</p>
        <h2 className="section-title" id="sample-title">Six sample cards.</h2>
        <div className="sample-list">
          {cards.map((card, index) => <SampleCard key={card.id} card={card} index={index} />)}
        </div>
      </div>
    </section>
  )
}
