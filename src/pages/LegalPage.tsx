import { useState } from 'react'
import { cards, catalogStats } from '../data/cards'
import { LEGAL_TOPICS, type RouteKind } from '../lib/router'
import { RouteLink } from '../components/SiteChrome'

type LegalTopic = Extract<RouteKind, { name: 'legal' }>['topic']

const topicMeta: Record<LegalTopic, { label: string; title: string; eyebrow: string }> = {
  privacy: { label: 'Privacy Policy', title: 'Privacy Policy & Local-Only Storage', eyebrow: 'Privacy' },
  terms: { label: 'Terms of Use', title: 'Terms of Independent Research Use', eyebrow: 'Terms' },
  disclaimer: { label: 'Financial Disclaimer', title: 'Independent Financial & Regulatory Disclaimer', eyebrow: 'Disclaimer' },
  methodology: { label: 'Calculation & Rating Methodology', title: 'Real Value & Calculation Methodology', eyebrow: 'Methodology' },
  'editorial-policy': { label: 'Editorial Policy', title: 'Editorial Independence & Zero-Bias Standards', eyebrow: 'Editorial' },
  'data-correction': { label: 'Data Correction', title: 'Submit a Data Correction or MITC Update', eyebrow: 'Accuracy' },
  contact: { label: 'Contact', title: 'Contact & Grievance Channels', eyebrow: 'Contact' },
}

export function LegalPage({ topic }: { topic: LegalTopic }) {
  const [cardInput, setCardInput] = useState(cards[0].id)
  const [issueDetail, setIssueDetail] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [copied, setCopied] = useState(false)

  const reportText = `SwipeIQ Data Correction Report\nCard ID: ${cardInput}\nObserved MITC / Policy Discrepancy: ${issueDetail || '(describe the exact clause or fee mismatch)'}\nOfficial Source URL (.bank.in / .co.in / RBI / NPCI): ${sourceUrl || 'https://...'}`

  const meta = topicMeta[topic]

  return (
    <main id="main-content" className="sq-container" style={{ paddingBlock: '32px 64px' }}>
      <span className="sq-eyebrow">{meta.eyebrow}</span>
      <h1 className="sq-h1" style={{ fontSize: 'clamp(30px, 4vw, 46px)' }}>
        {meta.title}
      </h1>

      <nav className="sq-detail-nav" aria-label="Legal and transparency sections">
        {LEGAL_TOPICS.map((t) => (
          <RouteLink
            key={t}
            to={`/${t}`}
            ariaCurrent={t === topic ? 'page' : undefined}
            className={t === topic ? 'sq-btn' : undefined}
          >
            {topicMeta[t].label}
          </RouteLink>
        ))}
      </nav>

      <div className="sq-panel" style={{ maxWidth: '82ch' }}>
        {topic === 'privacy' && (
          <>
            <h2 style={{ fontSize: 22, marginTop: 0 }}>What SwipeIQ Never Collects</h2>
            <p>
              SwipeIQ is a static-first financial research platform. We never ask for or store your Aadhaar, PAN, full 16-digit card
              number, expiry date, CVV, OTP, net-banking credentials, income documents, or CIBIL login details.
            </p>
            <p>
              Saved Wallet selections, preferred comparisons, and custom spend assumptions remain strictly inside your browser&apos;s
              localStorage and can be cleared in one click from the Wallet page. Zero third-party ad pixels or cross-site trackers
              are loaded.
            </p>
          </>
        )}

        {topic === 'terms' && (
          <>
            <h2 style={{ fontSize: 22, marginTop: 0 }}>Permitted Research Usage</h2>
            <p>
              All fee schedules, cashback calculators, and policy change summaries are provided strictly for personal educational and
              research comparison. Under RBI Master Directions, issuing banks may revise charges or reward structures with advance
              notice; always confirm live Key Fact Statement (KFS) and MITC documents on the official bank portal before applying or
              closing an account.
            </p>
          </>
        )}

        {topic === 'disclaimer' && (
          <>
            <h2 style={{ fontSize: 22, marginTop: 0 }}>Independent Information Service Notice</h2>
            <p>
              <strong>
                SwipeIQ is an independent informational platform and does not issue payment cards, process applications, verify
                eligibility, or provide regulated financial advice. Verify final fees, rewards, and Most Important Terms and
                Conditions on official issuer portals before applying.
              </strong>
            </p>
            <p>
              Card illustrations shown on SwipeIQ use original geometric/typographic patterns inspired by public product colors and
              orientations (`•••• •••• •••• 1234`, `00/00` placeholders). Official issuer card artwork remains the property of each
              respective bank and payment network.
            </p>
          </>
        )}

        {topic === 'methodology' && (
          <>
            <h2 style={{ fontSize: 22, marginTop: 0 }}>How SwipeIQ Computes Real Annual Net Value</h2>
            <ul>
              <li>
                <strong>Taxes (18% GST):</strong> Quoted joining/renewal fees, redemption handling charges, forex markups, and revolving
                finance charges in India attract 18% GST. We explicitly compute both pre-GST and tax-inclusive rupee outflow.
              </li>
              <li>
                <strong>Year 1 vs Year 2+ Separation:</strong> Year 1 deducts joining fee (+18% GST). Year 2+ checks whether
                qualifying annual spend meets the verified renewal waiver threshold; if not waived, renewal fee (+18% GST) is
                deducted.
              </li>
              <li>
                <strong>Category Caps &amp; Exclusions:</strong> Excluded MCCs (rent, fuel, wallet loads, utilities where excluded, EMI)
                earn ₹0 in simulations unless explicitly covered (e.g., fuel/utility co-brands). Monthly statement caps throttle
                excess spend cleanly.
              </li>
              <li>
                <strong>No Universal Winner:</strong> Every card involves trade-offs across fee structure, forex markup, redemption
                method, and acceptance. SwipeIQ explains assumptions step by step and flags incomplete MITC fields visibly.
              </li>
            </ul>
          </>
        )}

        {topic === 'editorial-policy' && (
          <>
            <h2 style={{ fontSize: 22, marginTop: 0 }}>Editorial Independence &amp; Affiliate Disclosure</h2>
            <p>
              SwipeIQ currently runs zero sponsored placements, zero affiliate referral links, and zero display advertising. Cards are
              ordered by deterministic mathematical calculation against user-supplied spending or alphabetical/fee metadata—never paid
              commissions.
            </p>
            <p>
              Catalog honesty is mandatory: out of {catalogStats.productsIdentified} identified Indian products across{' '}
              {catalogStats.issuersResearched} researched issuers, {cards.length} are currently catalogued with verified official
              links and explicit verification statuses (`verified` vs `partially-verified`).
            </p>
          </>
        )}

        {topic === 'data-correction' && (
          <>
            <h2 style={{ fontSize: 22, marginTop: 0 }}>Report a Changed MITC Clause or Typo</h2>
            <p>
              SwipeIQ runs as a zero-backend static platform, so we generate a clean structured correction report you can copy and
              submit via official issue channels without tracking forms. Please cite only primary `.bank.in`, `.co.in`, `.sbicard.com`,
              or RBI/NPCI URLs.
            </p>
            <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
              <label className="sq-field">
                Affected Card
                <select value={cardInput} onChange={(e) => setCardInput(e.target.value)}>
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.issuer})
                    </option>
                  ))}
                </select>
              </label>
              <label className="sq-field">
                What changed?
                <input
                  type="text"
                  placeholder="e.g., Monthly cap reduced or renewal waiver spend updated"
                  value={issueDetail}
                  onChange={(e) => setIssueDetail(e.target.value)}
                />
              </label>
              <label className="sq-field">
                Official MITC / Product URL
                <input
                  type="url"
                  placeholder="https://www.sbicard.com/..."
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                />
              </label>
              <pre
                style={{
                  background: '#f8fafc',
                  border: '1px solid var(--line)',
                  padding: 12,
                  borderRadius: 8,
                  fontSize: 13,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {reportText}
              </pre>
              <button
                type="button"
                className="sq-btn"
                onClick={() => {
                  void navigator.clipboard?.writeText(reportText)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 2500)
                }}
              >
                {copied ? 'Copied correction summary' : 'Copy correction summary'}
              </button>
            </div>
          </>
        )}

        {topic === 'contact' && (
          <>
            <h2 style={{ fontSize: 22, marginTop: 0 }}>Contact, Data Corrections &amp; RBI Escalation Info</h2>
            <p>
              For verified data corrections on SwipeIQ, use the <RouteLink to="/data-correction">Data Correction generator</RouteLink>{' '}
              with the primary bank MITC PDF or product link.
            </p>
            <p>
              <strong>Important for cardholders:</strong> For billing disputes, unauthorised transactions, late fee reversals, or card
              closure requests, contact your issuing bank&apos;s Principal Nodal Officer first. Under the{' '}
              <em>Reserve Bank – Integrated Ombudsman Scheme (RB-IOS)</em>, unresolved bank complaints after 30 days may be escalated
              at{' '}
              <a href="https://cms.rbi.org.in/" target="_blank" rel="noopener noreferrer">
                cms.rbi.org.in ↗
              </a>
              .
            </p>
          </>
        )}
      </div>
    </main>
  )
}
