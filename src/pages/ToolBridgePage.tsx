import { useState } from 'react'
import { cards, formatFeeWithGst, formatINR, formatISTDate } from '../data/cards'
import { policyChanges } from '../data/changes'
import { educationTopics, quizQuestions } from '../data/education'
import { answerSwipeQuery } from '../lib/assistant'
import { computeRealValue } from '../lib/realValueEngine'
import { RouteLink } from '../components/SiteChrome'

export function ChangesRadarPage() {
  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Card Change Radar · Official Devaluation &amp; Revision Tracker</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Verified Policy &amp; MITC Revisions Across India.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '70ch', marginBottom: 20 }}>
        Tracking fee hikes, reward cap cuts, airport lounge spend gates, and 0% forex extensions with explicit Effective Date,
        Verified Date, and direct <code>.bank.in</code> / <code>.co.in</code> source attribution. Automated live check runs via{' '}
        <code>npm run verify:sources</code> (<code>cli-on-demand</code> — no unverified background daemon claims).
      </p>

      <div style={{ display: 'grid', gap: 14 }}>
        {policyChanges.map((change) => (
          <article key={change.id} className="sq-panel">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <span className={`sq-pill ${change.impact === 'negative' ? 'sq-pill--orange' : 'sq-pill--emerald'}`}>
                {change.impact.toUpperCase()}
              </span>
              <span className="sq-pill sq-pill--slate">{change.category}</span>
              <span className="sq-muted" style={{ fontSize: 13 }}>
                Effective <time dateTime={change.effectiveDate}>{formatISTDate(change.effectiveDate)}</time> · Verified{' '}
                <time dateTime={change.verifiedDate}>{formatISTDate(change.verifiedDate)}</time>
              </span>
            </div>
            <h2 style={{ fontSize: 20, margin: '0 0 6px' }}>{change.title}</h2>
            <p style={{ margin: '0 0 10px', fontSize: 14 }}>{change.summary}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13 }}>
              <a href={change.sourceUrl} target="_blank" rel="noopener noreferrer">
                {change.sourceLabel} ↗
              </a>
              {change.cardIds.map((cid) => {
                const match = cards.find((c) => c.id === cid)
                return (
                  <RouteLink key={cid} to={`/cards/${cid}`}>
                    View {match?.name ?? cid} →
                  </RouteLink>
                )
              })}
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}

export function LearnPage() {
  const [assistantInput, setAssistantInput] = useState('')
  const [reply, setReply] = useState(() => answerSwipeQuery('Which verified RuPay card works on UPI?'))
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({})

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">Financial Education, Source-Grounded Q&amp;A &amp; RBI Ombudsman Protection</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        Understand How Indian Payment Cards Actually Work.
      </h1>
      <p className="sq-muted" style={{ maxWidth: '68ch', marginBottom: 24 }}>
        Plain-rupee explainers on 18% GST, Minimum Amount Due traps, Dynamic Currency Conversion, RuPay Credit Card on UPI, FD
        secured cards, and Reserve Bank Ombudsman escalations.
      </p>

      {/* SOURCE-GROUNDED ASSISTANT */}
      <section className="sq-panel sq-panel--tint" style={{ marginBottom: 28 }} aria-label="Source-grounded Indian card Q&A assistant">
        <span className="sq-pill sq-pill--cobalt">Source-Grounded Assistant (Deterministic MITC Lookup · Zero PII)</span>
        <h2 className="sq-h2" style={{ fontSize: 22, marginTop: 8 }}>
          Ask a Verified Question About Indian Card Rules or Products
        </h2>
        <form
          className="sq-search-form"
          style={{ marginTop: 12, marginBottom: 14 }}
          onSubmit={(e) => {
            e.preventDefault()
            setReply(answerSwipeQuery(assistantInput))
          }}
        >
          <label htmlFor="learn-qa-input" className="sr-only">
            Ask a verified question about Indian payment cards
          </label>
          <input
            id="learn-qa-input"
            type="text"
            value={assistantInput}
            onChange={(e) => setAssistantInput(e.target.value)}
            placeholder="Try: SBI Cashback cap, zero forex card, RuPay UPI, or 18% GST on EMI..."
          />
          <button type="submit" className="sq-btn">
            Ask Assistant
          </button>
        </form>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
          {[
            'Which verified RuPay card works on UPI?',
            'What changed on SBI Cashback?',
            'Best zero forex cards?',
            'How does MAD interest trap work?',
          ].map((q) => (
            <button
              key={q}
              type="button"
              className="sq-btn sq-btn--secondary"
              onClick={() => {
                setAssistantInput(q)
                setReply(answerSwipeQuery(q))
              }}
            >
              {q}
            </button>
          ))}
        </div>

        <div className="sq-panel" style={{ background: '#ffffff' }}>
          <p style={{ margin: '0 0 8px', fontWeight: 600 }}>{reply.answer}</p>
          {reply.bullets.length > 0 && (
            <ul style={{ margin: '0 0 10px', paddingLeft: '1.2em', fontSize: 14 }}>
              {reply.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
          {reply.citations.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 13 }}>
              <strong>Official Sources:</strong>
              {reply.citations.map((c) => (
                <a key={c.url} href={c.url} target="_blank" rel="noopener noreferrer">
                  {c.label} ↗
                </a>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* EDUCATION TOPICS */}
      <div className="sq-cards-grid" style={{ marginBottom: 28 }}>
        {educationTopics.map((topic) => (
          <article key={topic.id} className="sq-panel">
            <span className="sq-pill sq-pill--cobalt">{topic.category}</span>
            <h2 style={{ fontSize: 19, margin: '10px 0 8px' }}>{topic.title}</h2>
            <p className="sq-muted" style={{ fontSize: 14, margin: '0 0 10px' }}>
              {topic.summary}
            </p>
            {topic.workedExampleInr && (
              <p style={{ fontSize: 13, background: '#f8fafc', padding: 8, borderRadius: 6, margin: '0 0 8px' }}>
                <strong>Example:</strong> {topic.workedExampleInr}
              </p>
            )}
            <p style={{ fontSize: 13, margin: 0 }}>
              <strong>Key rule:</strong> {topic.keyPoints[0]}
            </p>
          </article>
        ))}
      </div>

      {/* QUICK KNOWLEDGE CHECK */}
      <section className="sq-panel" style={{ marginBottom: 24 }}>
        <h2 className="sq-h2" style={{ fontSize: 22 }}>
          Quick Indian Card Literacy Check
        </h2>
        <div style={{ display: 'grid', gap: 16, marginTop: 12 }}>
          {quizQuestions.slice(0, 3).map((q, qi) => (
            <div key={q.id} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 14 }}>
              <strong style={{ display: 'block', marginBottom: 8 }}>
                Q{qi + 1}. {q.question}
              </strong>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {q.options.map((opt, oi) => (
                  <button
                    key={opt}
                    type="button"
                    className="sq-btn sq-btn--secondary"
                    aria-pressed={quizAnswers[qi] === oi}
                    onClick={() => setQuizAnswers((p) => ({ ...p, [qi]: oi }))}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {quizAnswers[qi] !== undefined && (
                <p style={{ margin: '8px 0 0', fontSize: 13.5, color: quizAnswers[qi] === q.correctIndex ? 'var(--emerald)' : 'var(--orange)' }}>
                  <strong>{quizAnswers[qi] === q.correctIndex ? 'Correct:' : 'Not quite:'}</strong> {q.explanation}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="sq-panel sq-panel--tint">
        <h2 style={{ fontSize: 22, marginTop: 0 }}>RBI Grievance &amp; Card Closure Rules</h2>
        <p style={{ fontSize: 14, margin: 0 }}>
          Under RBI Master Direction guidelines: (1) card closure requests must be honoured within 7 working days subject to full
          clearance of dues, failing which a ₹500/day penalty accrues to the customer; (2) unsolicited card issuance or upgrades
          without explicit consent attract twice the charges reversed plus penalty; (3) unresolved issuer complaints after 30 days
          may be filed free of cost on the{' '}
          <a href="https://cms.rbi.org.in/" target="_blank" rel="noopener noreferrer">
            RBI Integrated Ombudsman Portal (cms.rbi.org.in) ↗
          </a>
          .
        </p>
      </section>
    </main>
  )
}

export function ToolPreviewPage({
  title,
  eyebrow,
  description,
  compareIds = [],
}: {
  title: string
  eyebrow: string
  description: string
  compareIds?: readonly string[]
}) {
  const sampleCards = (compareIds.length ? cards.filter((c) => compareIds.includes(c.id)) : cards.slice(0, 3)).slice(0, 4)
  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">{eyebrow}</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 48px)' }}>
        {title}
      </h1>
      <p className="sq-muted" style={{ maxWidth: '68ch', marginBottom: 24 }}>
        {description}
      </p>
      <div className="sq-cards-grid">
        {sampleCards.map((c) => {
          const rv = computeRealValue(c, {
            monthlySpend: {
              onlineShopping: 15000,
              diningGroceries: 6000,
              utilitiesBills: 0,
              upiMerchants: 4000,
              fuel: 0,
              travelPortal: 0,
              generalOffline: 5000,
              excludedSpend: 0,
            },
            annualForeignSpendInr: 0,
          })
          return (
            <article key={c.id} className="sq-panel sq-panel--tint">
              <h2 style={{ fontSize: 17, margin: '0 0 6px' }}>{c.name}</h2>
              <p className="sq-muted" style={{ fontSize: 13, margin: '0 0 8px' }}>
                Fee: {formatFeeWithGst(c.annualFee, c.gstApplicable)}
              </p>
              <p style={{ fontSize: 14, margin: '0 0 10px' }}>
                <strong>Year-2+ Net Value:</strong> {formatINR(rv.subsequentYearNetValueInr)} ({rv.effectiveRewardRatePct}%)
              </p>
              <RouteLink to={`/cards/${c.id}`} className="sq-btn sq-btn--secondary">
                Open full card analysis →
              </RouteLink>
            </article>
          )
        })}
      </div>
    </main>
  )
}
