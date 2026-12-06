import { NetworkIdentity } from './NetworkIdentity'
import { useRef, useState } from 'react'
import { formatGBP, type SpendingCategory } from '../data/cards'
import { findCards, type AnnualFeePreference, type TravelFrequency } from '../data/recommendations'
import '../styles/cards.css'

const spendingOptions: ReadonlyArray<readonly [SpendingCategory, string]> = [
  ['groceries-fuel', 'Groceries and fuel'],
  ['travel-dining', 'Travel and dining'],
  ['everyday', 'Everything, evenly'],
]

const travelOptions: ReadonlyArray<readonly [TravelFrequency, string]> = [
  ['rarely', 'Rarely'],
  ['sometimes', 'A few times a year'],
  ['often', 'Often'],
]

const feeOptions: ReadonlyArray<readonly [AnnualFeePreference, string]> = [
  ['none', 'None'],
  ['up-to-100', 'Up to £100'],
  ['perks', 'Worth it if the perks are'],
]

interface QuestionProps<Value extends string> {
  name: string
  legend: string
  options: ReadonlyArray<readonly [Value, string]>
  selected: Value | null
  onSelect: (value: Value) => void
}

function Question<Value extends string>({ name, legend, options, selected, onSelect }: QuestionProps<Value>) {
  return (
    <fieldset className="finder-question">
      <legend>{legend}</legend>
      {options.map(([value, label]) => (
        <label className="finder-option" key={value}>
          <input
            type="radio"
            name={name}
            value={value}
            checked={value === selected}
            onChange={() => onSelect(value)}
          />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  )
}

export function CardFinder() {
  const questionsRef = useRef<HTMLDivElement>(null)
  const [spending, setSpending] = useState<SpendingCategory | null>(null)
  const [travel, setTravel] = useState<TravelFrequency | null>(null)
  const [fee, setFee] = useState<AnnualFeePreference | null>(null)
  const matches = spending && travel && fee ? findCards({ spending, travel, fee }) : null
  const hasAnswers = Boolean(spending || travel || fee)

  function resetFinder() {
    setSpending(null)
    setTravel(null)
    setFee(null)
    questionsRef.current?.querySelector('input')?.focus()
  }

  let status = 'Answer all three to see matches.'

  if (matches) {
    status = matches.length
      ? `${matches.length} ${matches.length === 1 ? 'match' : 'matches'} from the sample cards.`
      : 'No sample cards meet your annual fee preference. Try changing that answer.'
  }

  return (
    <section className="section finder-section" id="finder" data-finder-network={matches?.[0]?.card.network} aria-labelledby="finder-title">
      <div className="container">
        <p className="eyebrow">Find a card</p>
        <h2 className="section-title" id="finder-title">Three questions.</h2>
        <div className="finder-questions" ref={questionsRef}>
          <Question
            name="spending"
            legend="Where do you spend most?"
            options={spendingOptions}
            selected={spending}
            onSelect={setSpending}
          />
          <Question
            name="travel"
            legend="How often do you travel abroad?"
            options={travelOptions}
            selected={travel}
            onSelect={setTravel}
          />
          <Question
            name="annual-fee"
            legend="Annual fee?"
            options={feeOptions}
            selected={fee}
            onSelect={setFee}
          />
        </div>

        <div className="finder-results">
          <div className="finder-results-bar">
            <p className="finder-status" role="status" aria-live="polite" aria-atomic="true">
              {status}
              {Boolean(matches?.length) && (
                <span className="sr-only"> {matches?.map(({ card }) => card.name).join(', ')}.</span>
              )}
            </p>
            <button className="finder-reset" type="button" disabled={!hasAnswers} onClick={resetFinder}>
              Reset answers
            </button>
          </div>

          {Boolean(matches?.length) && (
            <ul className="finder-matches">
              {matches?.map(({ card, reasons }) => (
                <li className="finder-match" key={card.id}>
                  <p className="eyebrow"><NetworkIdentity network={card.network} /></p>
                  <h3>{card.name}</h3>
                  <p className="finder-match-fee">{formatGBP(card.annualFee)} annual fee</p>
                  <ul className="finder-match-reasons">
                    {reasons.map((reason) => <li key={reason}>{reason}</li>)}
                  </ul>
                  <a
                    className="finder-product-link"
                    href={`#card-${card.id}`}
                    aria-label={`View card details for ${card.name}`}
                  >
                    View card details
                  </a>
                </li>
              ))}
            </ul>
          )}

          <p className="disclosure finder-disclosure">
            Matches are for comparison only. They are neither financial advice nor a prediction of approval.{' '}
            <a href="#methodology">How matches are ranked</a>
          </p>
        </div>
      </div>
    </section>
  )
}

