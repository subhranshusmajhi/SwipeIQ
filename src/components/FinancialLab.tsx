import { useEffect, useState } from 'react'
import type { ChangeEvent } from 'react'
import { cards, formatForeignFee, formatGBP, networks } from '../data/cards'
import type { Card, Network } from '../data/cards'
import '../styles/financial-lab.css'

const catalogue = cards.filter((card) => card.verificationStatus === 'verified')
const storageKey = 'triptych-comparison-v1'
const pounds = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })

interface Preferences {
  network: Network | 'all'
  free: boolean
  noFx: boolean
  left: string
  right: string
}

const defaultPreferences: Preferences = {
  network: 'all',
  free: false,
  noFx: false,
  left: 'barclaycard-rewards',
  right: 'lloyds-world-elite',
}

const defaultAmounts = {
  purchases: '12000',
  foreign: '1000',
  johnLewis: '',
  marriott: '',
  marriottPointValue: '',
  leftBenefits: '',
  rightBenefits: '',
}

type AmountKey = keyof typeof defaultAmounts
type Slot = 'left' | 'right'

function matchingCards({ network, free, noFx }: Preferences) {
  return catalogue.filter((card) =>
    (network === 'all' || card.network === network)
    && (!free || card.annualFee === 0)
    && (!noFx || card.foreignTransactionFee === 0),
  )
}

function compareSelections(prefs: Preferences) {
  const available = matchingCards(prefs)
  const leftCard = available.find((card) => card.id === prefs.left) ?? available[0] ?? null
  const rightChoices = available.filter((card) => card.id !== leftCard?.id)
  const rightCard = rightChoices.find((card) => card.id === prefs.right) ?? rightChoices[0] ?? null
  return { available, leftCard, rightChoices, rightCard }
}

function parsePreferences(raw: string | null): Preferences | null {
  if (!raw) return null
  const value = JSON.parse(raw) as Partial<Preferences> | null
  if (!value || (value.network !== 'all' && !networks.includes(value.network as Network))) return null
  if (typeof value.free !== 'boolean' || typeof value.noFx !== 'boolean') return null
  if (typeof value.left !== 'string' || typeof value.right !== 'string') return null
  return {
    network: value.network as Preferences['network'],
    free: value.free,
    noFx: value.noFx,
    left: value.left,
    right: value.right,
  }
}

function amount(raw: string, max = 1_000_000) {
  if (raw.trim() === '') return 0
  const value = Number(raw)
  return Number.isFinite(value) && value >= 0 && value <= max ? value : null
}

function currency(value: number | null) {
  return value === null ? 'Unavailable' : pounds.format(value)
}

function roundToPenny(value: number) {
  return Math.round(value * 100 + Number.EPSILON) / 100
}

export function estimateCardRewards(cardId: string, eligible: number, retailer: number, hotel: number, pointPence: number | null) {
  switch (cardId) {
    case 'barclaycard-rewards':
      return { value: eligible * 0.0025, details: 'Eligible purchases × 0.25%.' }
    case 'nationwide-member':
      return { value: 0, details: 'No purchase rewards are advertised for this offer.' }
    case 'lloyds-world-elite':
      return {
        value: Math.min(eligible, 15000) * 0.005 + Math.max(eligible - 15000, 0) * 0.01,
        details: '0.5% on the first £15,000 of eligible purchases and 1% above that amount.',
      }
    case 'amex-cashback-everyday':
      return {
        value: eligible < 3000 ? 0 : Math.min(eligible, 10000) * 0.005 + Math.max(eligible - 10000, 0) * 0.01,
        details: 'At least £3,000 of annual eligible purchases. Earn 0.5% on the first £10,000, then 1% above. This assumes standard-rate purchases, with no warehouse-rate adjustment.',
      }
    case 'john-lewis-partnership': {
      const points = Math.floor(retailer / 4) * 5 + Math.floor((eligible - retailer) / 10)
      return {
        value: Math.floor(points / 500) * 5,
        details: `About ${points.toLocaleString('en-GB')} points, based on 5 per £4 at John Lewis and Waitrose and 1 per £10 elsewhere. Each complete 500-point block earns a £5 retailer voucher. Purchase-level rounding and voucher timing may change the result.`,
      }
    }
    case 'amex-marriott-bonvoy': {
      const points = Math.floor(hotel) * 6 + Math.floor(eligible - hotel) * 2
      return {
        value: pointPence === null ? null : points * pointPence / 100,
        details: `About ${points.toLocaleString('en-GB')} points, based on 6 per £1 at qualifying Marriott properties and 2 per £1 elsewhere. The cash equivalent uses the point value you enter and varies with redemption.`,
      }
    }
    default:
      return { value: null, details: 'An estimate is currently unavailable.' }
  }
}

interface EstimateInputs {
  purchases: number | null
  foreign: number | null
  retailer: number | null
  hotel: number | null
  pointPence: number | null
}

function Result({ card, slot, inputs, extra }: { card: Card | null; slot: Slot; inputs: EstimateInputs; extra: number | null }) {
  if (!card) return (
    <div className="lab-result lab-result-empty">
      <h3>{slot === 'left' ? 'Card A' : 'Card B'}</h3>
      <p>{slot === 'left' ? 'No verified cards match these filters.' : 'Select broader filters to compare a second card.'}</p>
    </div>
  )

  const { purchases, foreign, retailer, hotel, pointPence } = inputs
  const validRetailer = card.id !== 'john-lewis-partnership' || (retailer !== null && purchases !== null && retailer <= purchases)
  const validHotel = card.id !== 'amex-marriott-bonvoy' || (hotel !== null && purchases !== null && hotel <= purchases)
  const rewards = purchases === null || !validRetailer || !validHotel
    ? { value: null, details: 'Enter eligible spend and keep any included retailer or hotel spend within that total.' }
    : estimateCardRewards(card.id, purchases, retailer ?? 0, hotel ?? 0, pointPence)
  const rewardsValue = rewards.value === null ? null : roundToPenny(rewards.value)
  const benefitsValue = extra === null ? null : roundToPenny(extra)
  const fx = foreign === null || card.foreignTransactionFee === null ? null : roundToPenny(foreign * card.foreignTransactionFee / 100)
  const net = [rewardsValue, benefitsValue, fx, card.annualFee].some((value) => value === null)
    ? null
    : roundToPenny((rewardsValue ?? 0) + (benefitsValue ?? 0) - (fx ?? 0) - (card.annualFee ?? 0))

  return (
    <div className="lab-result" data-network={card.network} data-slot={slot}>
      <p className="lab-result-network">{card.network}</p>
      <h3>{card.name}</h3>
      <p className="lab-issuer">{card.issuer}</p>
      <dl aria-live="polite" aria-atomic="false">
        <div><dt>Annual fee</dt><dd data-metric="annual-fee">{currency(card.annualFee)}</dd></div>
        <div><dt>Representative APR</dt><dd>{card.representativeApr === null ? 'Unavailable' : `${card.representativeApr}%`}</dd></div>
        <div><dt>Foreign purchase fee <small>({formatForeignFee(card.foreignTransactionFee)})</small></dt><dd data-metric="fx-fee">{currency(fx)}</dd></div>
        <div>
          <dt>{card.id === 'john-lewis-partnership' ? 'Estimated voucher value' : 'Estimated annual rewards'}</dt>
          <dd data-metric="rewards">{card.id === 'amex-marriott-bonvoy' && pointPence === null ? 'Enter a point value' : currency(rewardsValue)}</dd>
        </div>
        <div><dt>Personal value of other perks</dt><dd>{currency(benefitsValue)}</dd></div>
        <div className="lab-net"><dt>Estimated annual net value</dt><dd data-metric="net">{currency(net)}</dd></div>
      </dl>
      <details className="lab-terms">
        <summary>Calculation and benefits</summary>
        <p>{rewards.details}</p>
        <ul>{card.benefits.map((benefit) => <li key={benefit}>{benefit}</li>)}</ul>
        <a href={card.sourceUrl}>Check issuer terms</a>
      </details>
    </div>
  )
}

interface SpendFieldProps {
  id: AmountKey
  label: string
  value: string
  onChange: (id: AmountKey, value: string) => void
  max?: number
  precision?: string
  suffix?: string
}

function SpendField({ id, label, value, onChange, max = 1_000_000, precision = '0.01', suffix = '£' }: SpendFieldProps) {
  return (
    <label className="lab-field" htmlFor={`lab-${id}`}>
      <span>{label}</span>
      <span className="lab-number">
        <span aria-hidden="true">{suffix}</span>
        <input
          id={`lab-${id}`}
          type="number"
          inputMode="decimal"
          min="0"
          max={max}
          step={precision}
          value={value}
          aria-invalid={amount(value, max) === null}
          onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(id, event.target.value)}
        />
      </span>
    </label>
  )
}

export function FinancialLab() {
  const [prefs, setPrefs] = useState(defaultPreferences)
  const [amounts, setAmounts] = useState(defaultAmounts)
  const [message, setMessage] = useState('')

  useEffect(() => {
    try {
      const restored = parsePreferences(localStorage.getItem(storageKey))
      if (restored) setPrefs(restored)
    } catch {
      // The calculators still work without browser storage.
    }
  }, [])

  const { available, leftCard, rightChoices, rightCard } = compareSelections(prefs)
  const purchases = amount(amounts.purchases)
  const pointPence = amounts.marriottPointValue.trim() ? amount(amounts.marriottPointValue, 100) : null
  const calculations = {
    purchases,
    foreign: amount(amounts.foreign),
    retailer: amount(amounts.johnLewis, purchases ?? 0),
    hotel: amount(amounts.marriott, purchases ?? 0),
    pointPence,
  }
  const activeIds = [leftCard?.id, rightCard?.id]
  const showRetailer = activeIds.includes('john-lewis-partnership')
  const showHotel = activeIds.includes('amex-marriott-bonvoy')
  const invalidScenario = calculations.purchases === null
    || calculations.foreign === null
    || (showRetailer && calculations.retailer === null)
    || (showHotel && (calculations.hotel === null || amount(amounts.marriottPointValue, 100) === null))
    || (leftCard && amount(amounts.leftBenefits) === null)
    || (rightCard && amount(amounts.rightBenefits) === null)

  function updatePreference(update: Partial<Preferences>) {
    const next = { ...prefs, ...update }
    const selections = compareSelections(next)
    setPrefs(next)
    setAmounts((current) => ({
      ...current,
      leftBenefits: selections.leftCard?.id === leftCard?.id ? current.leftBenefits : '',
      rightBenefits: selections.rightCard?.id === rightCard?.id ? current.rightBenefits : '',
    }))
    setMessage('')
  }

  function changeCard(slot: Slot, cardId: string) {
    if (slot === 'left' && cardId === rightCard?.id) {
      updatePreference({ left: cardId, right: leftCard?.id ?? '' })
      return
    }
    updatePreference({ [slot]: cardId })
  }

  function updateAmount(key: AmountKey, value: string) {
    setAmounts((current) => ({ ...current, [key]: value }))
  }

  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...prefs, left: leftCard?.id ?? '', right: rightCard?.id ?? '' }))
      setMessage('Card choices and filters saved on this device.')
    } catch {
      setMessage('Your browser did not allow saving. You can still use the calculator.')
    }
  }

  function reset() {
    setPrefs(defaultPreferences)
    setAmounts(defaultAmounts)
    try {
      localStorage.removeItem(storageKey)
      setMessage('Comparison reset and saved choices cleared.')
    } catch {
      setMessage('Comparison reset. Your browser did not allow access to saved choices.')
    }
  }

  return (
    <section id="lab" aria-labelledby="lab-title" className="section financial-lab">
      <div className="container">
        <div className="lab-intro">
          <div>
            <p className="eyebrow">Card comparison tools</p>
            <h2 className="section-title" id="lab-title">What does the card cost you?</h2>
          </div>
          <p>Compare two verified UK cards using the same hypothetical spending and your own estimate of what the perks are worth.</p>
        </div>

        <div className="lab-controls">
          <fieldset className="lab-filters">
            <legend>Filter available cards</legend>
            <label className="lab-field" htmlFor="lab-network">
              <span id="lab-network-label">Payment network</span>
              <select id="lab-network" aria-labelledby="lab-network-label" value={prefs.network} onChange={(event) => updatePreference({ network: event.target.value as Preferences['network'] })}>
                <option value="all">All networks</option>
                {networks.map((network) => <option key={network}>{network}</option>)}
              </select>
            </label>
            <label className="lab-check">
              <input type="checkbox" checked={prefs.free} onChange={(event) => updatePreference({ free: event.target.checked })} />
              No annual fee
            </label>
            <label className="lab-check">
              <input type="checkbox" checked={prefs.noFx} onChange={(event) => updatePreference({ noFx: event.target.checked })} />
              No issuer foreign purchase fee
            </label>
          </fieldset>

          <div className="lab-selectors">
            <label className="lab-field" htmlFor="lab-card-a">
              <span id="lab-card-a-label">Card A</span>
              <select id="lab-card-a" aria-labelledby="lab-card-a-label" value={leftCard?.id ?? ''} disabled={!leftCard} onChange={(event) => changeCard('left', event.target.value)}>
                {!leftCard && <option value="">No matching cards</option>}
                {available.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}
              </select>
            </label>
            <label className="lab-field" htmlFor="lab-card-b">
              <span id="lab-card-b-label">Card B</span>
              <select id="lab-card-b" aria-labelledby="lab-card-b-label" value={rightCard?.id ?? ''} disabled={!rightCard} onChange={(event) => changeCard('right', event.target.value)}>
                {!rightCard && <option value="">No second match</option>}
                {rightChoices.map((card) => <option key={card.id} value={card.id}>{card.name}</option>)}
              </select>
            </label>
          </div>
        </div>

        <fieldset className="lab-scenario">
          <legend>Annual spending scenario</legend>
          <div className="lab-amounts">
            <SpendField id="purchases" label="Rewards-eligible purchases (£)" value={amounts.purchases} onChange={updateAmount} />
            <SpendField id="foreign" label="Foreign purchases in sterling equivalent (£)" value={amounts.foreign} onChange={updateAmount} />
            {showRetailer && <SpendField id="johnLewis" label="Of eligible spend at John Lewis and Waitrose (£)" value={amounts.johnLewis} max={purchases ?? 0} onChange={updateAmount} />}
            {showHotel && (
              <>
                <SpendField id="marriott" label="Of eligible spend at qualifying Marriott properties (£)" value={amounts.marriott} max={purchases ?? 0} onChange={updateAmount} />
                <SpendField id="marriottPointValue" label="Your value per Marriott point (pence)" value={amounts.marriottPointValue} max={100} precision="0.001" suffix="p" onChange={updateAmount} />
              </>
            )}
            {leftCard && <SpendField id="leftBenefits" label="Card A perks you expect to use (£, optional)" value={amounts.leftBenefits} onChange={updateAmount} />}
            {rightCard && <SpendField id="rightBenefits" label="Card B perks you expect to use (£, optional)" value={amounts.rightBenefits} onChange={updateAmount} />}
          </div>
          <p className="lab-assumptions">Estimated foreign purchase fees equal the sterling amount multiplied by the issuer percentage. Include foreign purchases in rewards-eligible spending only if they qualify. Perks should exclude rewards already counted.</p>
          {invalidScenario && (
            <p className="lab-assumptions" role="status">Check the highlighted inputs. Enter a non-negative amount within the field limit and keep category spend within total eligible purchases.</p>
          )}
        </fieldset>

        <div className="lab-results">
          <Result card={leftCard} slot="left" inputs={calculations} extra={amount(amounts.leftBenefits)} />
          <Result card={rightCard} slot="right" inputs={calculations} extra={amount(amounts.rightBenefits)} />
        </div>

        <div className="lab-actions">
          <button type="button" className="button" onClick={save}>Save card preferences</button>
          <button type="button" className="lab-reset" onClick={reset}>Reset comparison</button>
          <p aria-live="polite">{message}</p>
        </div>
        <p className="lab-assumptions">Estimated net value is rewards plus the perks you value, less the annual fee and estimated foreign purchase fees. It excludes interest, promotional offers, cash withdrawals, exchange rate changes and merchant conversion charges. Rewards depend on eligibility and issuer terms. Only card choices and filters are saved on this device.</p>
      </div>
    </section>
  )
}
