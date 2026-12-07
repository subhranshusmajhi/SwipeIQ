import { useId, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import {
  cards,
  formatFeeWithGst,
  formatForeignFee,
  formatForeignFeeWithGst,
  formatINR,
  formatISTDate,
  getVerificationBadge,
  networks,
} from '../data/cards'
import type { IndianCard, Network } from '../data/types'
import { simulateCardRewards, type MonthlyCategorySpend } from '../lib/calculators'
import { cardImage } from './cardArt'
import { NetworkIdentity } from './NetworkIdentity'

const acceptance: Record<Network, string> = {
  RuPay: 'Ubiquitous across India (PoS, ATMs, e-commerce) & the only network for Credit Card on UPI P2M QR.',
  Visa: 'Widely accepted across India and worldwide across online and physical terminals.',
  Mastercard: 'Widely accepted across India and worldwide across online and physical terminals.',
  'American Express': 'Strong metro/online coverage; offline acceptance in smaller Indian towns is narrower. Check regular merchants.',
}

const typicalIssuers: Record<Network, string> = {
  RuPay: 'Public, private & small finance banks licensed under NPCI',
  Visa: 'Indian private, public, foreign banks & fintech co-brands',
  Mastercard: 'Indian private, public & foreign banks',
  'American Express': 'American Express Banking Corp. & select licensed partners',
}

function formatRange(values: readonly (number | null)[], format: (value: number | null) => string): string {
  const knownValues = values.filter((value): value is number => value !== null)
  if (!knownValues.length) return format(null)
  const minimum = Math.min(...knownValues)
  const maximum = Math.max(...knownValues)
  return minimum === maximum ? format(minimum) : `${format(minimum)}–${format(maximum)}`
}

const networkColumns = networks.map((network) => ({
  network,
  cards: cards.filter((card) => card.network === network && card.productCategory === 'credit'),
}))

interface NetworkRow {
  label: string
  numeric?: boolean
  tip?: string
  value: (network: Network, samples: readonly IndianCard[]) => string
}

const networkRows: readonly NetworkRow[] = [
  {
    label: 'Annual fee range (excl. 18% GST)',
    numeric: true,
    tip: 'Ongoing yearly fee across verified Indian credit cards on this network in SwipeIQ.',
    value: (_network, samples) => formatRange(samples.map((card) => card.annualFee), (v) => formatINR(v)),
  },
  {
    label: 'RuPay Credit on UPI',
    tip: 'NPCI enables linking eligible RuPay credit cards directly inside UPI apps for merchant QR Scan & Pay.',
    value: (network) => (network === 'RuPay' ? 'Supported (P2M merchant QR)' : 'Not supported on UPI'),
  },
  {
    label: 'Foreign currency markup',
    numeric: true,
    tip: 'Issuer percentage added to international currency transactions (18% GST applies on the markup fee).',
    value: (_network, samples) => formatRange(samples.map((card) => card.foreignTransactionFee), formatForeignFee),
  },
  {
    label: 'Acceptance in India',
    tip: 'Practical retail & digital acceptance patterns across India.',
    value: (network) => acceptance[network],
  },
  {
    label: 'Key rewards styles',
    value: (_network, samples) => [...new Set(samples.map((card) => card.rewardStyle))].slice(0, 3).join(' · '),
  },
  {
    label: 'Issuing institutions',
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

interface ComparisonProps {
  compareIds: readonly string[]
  spendingProfile: MonthlyCategorySpend
  onChangeCompareIds: (ids: string[]) => void
  onSaveComparison: (name: string, ids: readonly string[]) => void
}

export function Comparison({
  compareIds,
  spendingProfile,
  onChangeCompareIds,
  onSaveComparison,
}: ComparisonProps) {
  const reducedMotion = useReducedMotion()
  const [emphasizedNetwork, setEmphasizedNetwork] = useState<Network | 'all'>('all')
  const [hideIdentical, setHideIdentical] = useState(false)
  const [highlightDiffs, setHighlightDiffs] = useState(true)
  const [monthlySpendInput, setMonthlySpendInput] = useState(
    String(
      Math.round(
        spendingProfile.onlineShopping +
        spendingProfile.diningGroceries +
        spendingProfile.utilitiesBills +
        spendingProfile.upiMerchants +
        spendingProfile.fuel +
        spendingProfile.travelPortal +
        spendingProfile.generalOffline,
      ),
    ),
  )
  const [saveName, setSaveName] = useState('')
  const [statusMsg, setStatusMsg] = useState('')

  const from = reducedMotion ? false : { opacity: 0.85, y: 10 }

  const selectedCards = useMemo(
    () => compareIds.map((id) => cards.find((c) => c.id === id)).filter((c): c is IndianCard => Boolean(c)).slice(0, 4),
    [compareIds],
  )

  const categoriesPresent = useMemo(
    () => new Set(selectedCards.map((c) => c.productCategory)),
    [selectedCards],
  )

  const scaledSpend = useMemo<MonthlyCategorySpend>(() => {
    const totalBase =
      spendingProfile.onlineShopping +
      spendingProfile.diningGroceries +
      spendingProfile.utilitiesBills +
      spendingProfile.upiMerchants +
      spendingProfile.fuel +
      spendingProfile.travelPortal +
      spendingProfile.generalOffline
    const target = Math.max(0, Number(monthlySpendInput) || 0)
    const factor = totalBase > 0 ? target / totalBase : 1
    return {
      onlineShopping: spendingProfile.onlineShopping * factor,
      diningGroceries: spendingProfile.diningGroceries * factor,
      utilitiesBills: spendingProfile.utilitiesBills * factor,
      upiMerchants: spendingProfile.upiMerchants * factor,
      fuel: spendingProfile.fuel * factor,
      travelPortal: spendingProfile.travelPortal * factor,
      generalOffline: spendingProfile.generalOffline * factor,
      excludedSpend: 0,
    }
  }, [monthlySpendInput, spendingProfile])

  const arenaRows = useMemo(() => {
    const rows = [
      {
        label: 'Category & Issuer',
        tip: 'Credit cards, charge cards, debit cards, and forex cards carry different financial obligations.',
        getValue: (c: IndianCard) => `${c.productCategory.toUpperCase()} · ${c.issuer}`,
      },
      {
        label: 'Joining Fee (incl. GST)',
        tip: '18% GST applies to bank card fees in India.',
        getValue: (c: IndianCard) => formatFeeWithGst(c.joiningFee, c.gstApplicable),
      },
      {
        label: 'Annual Fee (incl. GST)',
        tip: 'Ongoing renewal fee. Lifetime Free means ₹0 unconditionally.',
        getValue: (c: IndianCard) => formatFeeWithGst(c.annualFee, c.gstApplicable),
      },
      {
        label: 'Fee Waiver Condition',
        tip: 'Eligible spend needed in the previous year to waive the annual fee.',
        getValue: (c: IndianCard) => c.annualFeeWaiver,
      },
      {
        label: 'Finance Charge (APR)',
        tip: 'Monthly & annualized interest rate if you revolve balances instead of paying Total Amount Due.',
        getValue: (c: IndianCard) =>
          c.monthlyFinanceCharge === null
            ? c.productCategory === 'charge'
              ? 'Full monthly pay required'
              : 'N/A (Debit / Prepaid)'
            : `${c.monthlyFinanceCharge}%/mo (${c.annualizedFinanceCharge}% p.a. + 18% GST)`,
      },
      {
        label: 'Estimated Annual Rewards',
        tip: 'Deterministic reward simulation on your selected monthly spend scenario.',
        getValue: (c: IndianCard) => `${formatINR(simulateCardRewards(c, scaledSpend).annualRewards)}/yr`,
      },
      {
        label: 'Reward Caps & Exclusions',
        tip: 'Monthly caps and excluded categories such as rent, fuel, wallet loads, or utilities.',
        getValue: (c: IndianCard) => `${c.monthlyRewardCap} · Excl: ${c.excludedCategories.slice(0, 4).join(', ')}`,
      },
      {
        label: 'Domestic & Intl Lounges',
        tip: 'Actual visit limits and mandatory quarterly/monthly spend gates.',
        getValue: (c: IndianCard) => `Dom: ${c.domesticAirportLounge.spendCondition} | Intl: ${c.internationalAirportLounge.spendCondition}`,
      },
      {
        label: 'RuPay Credit on UPI',
        tip: 'Whether this card supports linking to UPI apps for merchant QR Scan & Pay.',
        getValue: (c: IndianCard) => (c.rupayUpiSupport ? `Yes · ${c.upiRewardRules}` : 'No'),
      },
      {
        label: 'Foreign Currency Markup',
        tip: 'Base percentage added on international transactions (+ 18% GST on markup applied separately).',
        getValue: (c: IndianCard) => formatForeignFeeWithGst(c.foreignTransactionFee),
      },
      {
        label: 'Welcome Benefits',
        getValue: (c: IndianCard) => c.welcomeBenefits,
      },
      {
        label: 'Published Eligibility',
        tip: 'Official income, age, or FD criteria published by the issuer.',
        getValue: (c: IndianCard) => `${c.minAge} · ${c.incomeRequirement}`,
      },
      {
        label: 'Key Advantages',
        getValue: (c: IndianCard) => c.advantages.join(' • '),
      },
      {
        label: 'What’s the Catch (Disadvantages)',
        getValue: (c: IndianCard) => c.keyCatches[0] ?? c.disadvantages[0] ?? 'Check MITC',
      },
      {
        label: 'Official Verification',
        getValue: (c: IndianCard) => `${getVerificationBadge(c).label} · Last Verified: ${formatISTDate(c.lastVerified)}`,
      },
    ]

    return rows.filter((row) => {
      if (!hideIdentical || selectedCards.length < 2) return true
      const vals = new Set(selectedCards.map((c) => row.getValue(c)))
      return vals.size > 1
    })
  }, [hideIdentical, selectedCards, scaledSpend])

  function replaceSlot(index: number, newId: string) {
    const next = [...compareIds]
    if (next.includes(newId)) return
    next[index] = newId
    onChangeCompareIds(next)
  }

  function addEmptySlot() {
    if (compareIds.length >= 4) return
    const nextCandidate = cards.find((c) => !compareIds.includes(c.id))
    if (nextCandidate) onChangeCompareIds([...compareIds, nextCandidate.id])
  }

  function removeSlot(id: string) {
    if (compareIds.length <= 2) return
    onChangeCompareIds(compareIds.filter((x) => x !== id))
  }

  function shareComparisonLink() {
    try {
      const url = new URL(window.location.href)
      url.searchParams.set('cmp', compareIds.join(','))
      url.hash = 'compare-arena'
      window.history.replaceState({}, '', url.toString())
      navigator.clipboard?.writeText(url.toString())
      setStatusMsg('Comparison URL copied to clipboard.')
    } catch {
      setStatusMsg('Comparison URL updated in address bar.')
    }
  }

  return (
    <section
      className="section comparison"
      id="compare"
      data-emphasized-network={emphasizedNetwork}
      aria-labelledby="comparison-heading"
    >
      <div className="container">
        {/* Part A: 4-Network Overview Table */}
        <motion.div
          className="comparison-header"
          initial={from}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reducedMotion ? 0 : 0.45 }}
        >
          <div>
            <p className="eyebrow">Scene 08 · Network &amp; Card Comparison Arena</p>
            <h2 className="section-title" id="comparison-heading">Compare India’s four networks side by side.</h2>
            <p className="comparison-intro">
              Figures summarize verified Indian cards across RuPay, Visa, Mastercard, and American Express. No network or card is a universal winner—compare terms against your own spend.
            </p>
          </div>
          <div className="comparison-focus" role="group" aria-label="Highlight a network column">
            <button type="button" aria-pressed={emphasizedNetwork === 'all'} onClick={() => setEmphasizedNetwork('all')}>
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
            <caption className="sr-only" id="comparison-caption">Features of verified Indian credit cards by payment network</caption>
            <thead>
              <tr>
                <th scope="col">Feature</th>
                {networkColumns.map(({ network }) => (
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
              {networkRows.map((row) => (
                <tr key={row.label}>
                  <th scope="row">
                    <span>{row.label}</span>
                    {row.tip && <RowTip label={row.label} text={row.tip} />}
                  </th>
                  {networkColumns.map(({ network, cards: samples }) => (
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

        {/* Part B: Up to 4 Individual Cards Comparison Arena */}
        <div id="compare-arena" className="arena-block">
          <div className="arena-toolbar">
            <div>
              <p className="eyebrow">Up to 4 cards side by side</p>
              <h3 className="arena-title">Card Comparison Arena</h3>
            </div>
            <div className="arena-controls">
              <label className="arena-spend-input">
                <span>Monthly spend (₹)</span>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  step={1000}
                  value={monthlySpendInput}
                  onChange={(e) => setMonthlySpendInput(e.target.value)}
                />
              </label>
              <label className="arena-check">
                <input type="checkbox" checked={hideIdentical} onChange={(e) => setHideIdentical(e.target.checked)} />
                Hide identical rows
              </label>
              <label className="arena-check">
                <input type="checkbox" checked={highlightDiffs} onChange={(e) => setHighlightDiffs(e.target.checked)} />
                Highlight differences
              </label>
              {compareIds.length < 4 && (
                <button type="button" className="dir-btn-secondary" onClick={addEmptySlot}>+ Add 4th card</button>
              )}
              <button type="button" className="dir-btn-secondary" onClick={shareComparisonLink}>Share link</button>
              <button type="button" className="dir-btn-secondary" onClick={() => window.print()}>Print summary</button>
            </div>
          </div>

          {categoriesPresent.size > 1 && (
            <p className="disclosure" role="status">
              Category separation notice: You currently selected products from different categories ({[...categoriesPresent].join(', ')}). Credit cards involve borrowing and interest; debit and forex cards spend pre-funded balances.
            </p>
          )}

          <div className="arena-save-row">
            <input
              type="text"
              aria-label="Name for saved comparison"
              placeholder="Save this comparison (e.g., Cashback vs UPI)"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
            />
            <button
              type="button"
              className="button"
              onClick={() => {
                onSaveComparison(saveName.trim() || `Comparison (${selectedCards.length} cards)`, compareIds)
                setSaveName('')
                setStatusMsg('Saved comparison to your local Workspace.')
              }}
            >
              Save comparison
            </button>
            {statusMsg && <span className="dir-share-note" role="status">{statusMsg}</span>}
          </div>

          <div className="arena-scroll" role="region" aria-label="Side-by-side card comparison table" tabIndex={0}>
            <table className="arena-table">
              <thead>
                <tr>
                  <th scope="col">Attribute</th>
                  {selectedCards.map((card, index) => (
                    <th scope="col" key={card.id}>
                      <div className="arena-card-head">
                        <img src={cardImage(card.network)} alt="" width="160" height="101" className="arena-thumb" />
                        <span className="arena-thumb-note">Illustrative design</span>
                        <label className="sr-only" htmlFor={`arena-slot-${index}`}>Select card {index + 1}</label>
                        <select
                          id={`arena-slot-${index}`}
                          value={card.id}
                          onChange={(e) => replaceSlot(index, e.target.value)}
                        >
                          {cards.map((candidate) => (
                            <option
                              key={candidate.id}
                              value={candidate.id}
                              disabled={candidate.id !== card.id && compareIds.includes(candidate.id)}
                            >
                              {candidate.name} ({candidate.productCategory})
                            </option>
                          ))}
                        </select>
                        {selectedCards.length > 2 && (
                          <button type="button" className="arena-remove" onClick={() => removeSlot(card.id)}>
                            Remove
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {arenaRows.map((row) => {
                  const vals = selectedCards.map((c) => row.getValue(c))
                  const isDiff = new Set(vals).size > 1
                  return (
                    <tr key={row.label} className={highlightDiffs && isDiff ? 'arena-row--diff' : undefined}>
                      <th scope="row">
                        <span>{row.label}</span>
                        {row.tip && <RowTip label={row.label} text={row.tip} />}
                      </th>
                      {selectedCards.map((card, idx) => (
                        <td key={card.id}>{vals[idx]}</td>
                      ))}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>

        <p className="disclosure" id="comparison-disclosure">
          SwipeIQ never declares a single universal winner. Always verify official issuer terms &amp; MITC before applying.
        </p>
      </div>
    </section>
  )
}
