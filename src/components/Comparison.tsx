import { useId, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cards, formatForeignFee, formatGBP, networks } from '../data/cards'
import type { Card, Network } from '../data/cards'
import { NetworkIdentity } from './NetworkIdentity'

const acceptance: Record<Network, string> = {
  Visa: 'Widely accepted in the UK and overseas.',
  Mastercard: 'Widely accepted in the UK and overseas.',
  'American Express': 'Acceptance varies by merchant and destination. Check before paying.',
}

const typicalIssuers: Record<Network, string> = {
  Visa: 'Banks and other financial institutions',
  Mastercard: 'Banks and other financial institutions',
  'American Express': 'American Express and partner issuers',
}

function formatRange(values: readonly (number | null)[], format: (value: number | null) => string): string {
  const knownValues = values.filter((value): value is number => value !== null)
  if (!knownValues.length) return format(null)

  const minimum = Math.min(...knownValues)
  const maximum = Math.max(...knownValues)
  const range = minimum === maximum ? format(minimum) : `${format(minimum)}–${format(maximum)}`
  return knownValues.length === values.length ? range : `${range} (verified figures only)`
}

const columns = networks.map((network) => ({
  network,
  cards: cards.filter((card) => card.network === network),
}))

interface ComparisonRow {
  label: string
  numeric?: boolean
  tip?: string
  value: (network: Network, samples: readonly Card[]) => string
}

const rows: readonly ComparisonRow[] = [
  {
    label: 'Annual fee range',
    numeric: true,
    tip: 'Ongoing yearly fee across the verified UK sample cards on this network.',
    value: (_network, samples) => formatRange(samples.map((card) => card.annualFee), formatGBP),
  },
  {
    label: 'Rewards style',
    tip: 'How rewards accumulate: flat cashback, tiered cashback, retailer points or hotel points.',
    value: (_network, samples) => samples.map((card) => card.rewardStyle).join(' or '),
  },
  {
    label: 'Foreign transaction fees',
    numeric: true,
    tip: 'Issuer percentage added to non-sterling purchases. Scheme exchange rates also apply.',
    value: (_network, samples) => formatRange(samples.map((card) => card.foreignTransactionFee), formatForeignFee),
  },
  {
    label: 'Acceptance',
    tip: 'Merchant coverage in the UK and overseas based on Payment Systems Regulator findings.',
    value: (network) => acceptance[network],
  },
  {
    label: 'Perks',
    value: (_network, samples) => samples.map((card) => card.comparisonPerk).join(' · '),
  },
  {
    label: 'Typical issuer',
    value: (network) => typicalIssuers[network],
  },
]

function RowTip({ label, text }: { label: string; text: string }) {
  const [open, setOpen] = useState(false)
  const tipId = useId()
  return (
    <span className="row-tip">
      <button
        type="button"
        className="row-tip__trigger"
        aria-label={`More about ${label}`}
        aria-expanded={open}
        aria-controls={tipId}
        onClick={() => setOpen((current) => !current)}
      >
        ?
      </button>
      <span id={tipId} role="tooltip" className="row-tip__bubble" hidden={!open}>
        {text}
      </span>
    </span>
  )
}

export function Comparison() {
  const reducedMotion = useReducedMotion()
  const [emphasizedNetwork, setEmphasizedNetwork] = useState<Network | 'all'>('all')
  const from = reducedMotion ? false : { opacity: 0.85, y: 10 }

  return (
    <section
      className="section comparison"
      id="compare"
      data-emphasized-network={emphasizedNetwork}
      aria-labelledby="comparison-heading"
    >
      <div className="container">
        <motion.div
          className="comparison-header"
          initial={from}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reducedMotion ? 0 : 0.45 }}
        >
          <div>
            <p className="eyebrow">Scene 09 · Side by side</p>
            <h2 className="section-title" id="comparison-heading">Compare the networks.</h2>
            <p className="comparison-intro">
              Fees, rewards and perks reflect the verified UK credit cards shown below. Other cards on each network can have different terms.
            </p>
            <p className="comparison-tools-link">
              <a href="#lab">Compare two cards and estimate costs →</a>
            </p>
          </div>
          <div className="comparison-focus" role="group" aria-label="Highlight a network column">
            <button
              type="button"
              aria-pressed={emphasizedNetwork === 'all'}
              onClick={() => setEmphasizedNetwork('all')}
            >
              All networks
            </button>
            {networks.map((network) => (
              <button
                key={network}
                type="button"
                aria-pressed={emphasizedNetwork === network}
                onClick={() => setEmphasizedNetwork(network)}
              >
                <NetworkIdentity network={network} />
              </button>
            ))}
          </div>
        </motion.div>

        <p className="comparison-hint" id="comparison-hint">
          Swipe or use the arrow keys to view all network columns on a narrow screen.
        </p>

        <motion.div
          className="comparison-scroll"
          role="region"
          aria-labelledby="comparison-caption"
          aria-describedby="comparison-hint comparison-disclosure"
          tabIndex={0}
          initial={from}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reducedMotion ? 0 : 0.45, delay: reducedMotion ? 0 : 0.08 }}
        >
          <table className="comparison-table">
            <caption className="sr-only" id="comparison-caption">Features of sample UK credit cards by payment network</caption>
            <thead>
              <tr>
                <th scope="col">Feature</th>
                {columns.map(({ network }) => (
                  <th
                    key={network}
                    scope="col"
                    data-column-network={network}
                    data-emphasized={emphasizedNetwork === network}
                  >
                    <NetworkIdentity network={network} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">
                    <span>{row.label}</span>
                    {row.tip && <RowTip label={row.label} text={row.tip} />}
                  </th>
                  {columns.map(({ network, cards: samples }) => (
                    <td
                      key={network}
                      data-column-network={network}
                      data-emphasized={emphasizedNetwork === network}
                      className={row.numeric ? 'tabular-nums' : undefined}
                    >
                      {row.value(network, samples)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>

        <p className="disclosure" id="comparison-disclosure">
          Figures are examples and may change. Always check the issuer&apos;s current terms.
          {' '}Foreign transaction fees shown are for purchases. Monthly account fees are shown as their annual total.
        </p>
      </div>
    </section>
  )
}
