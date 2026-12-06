import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cards, formatISTDate } from '../data/cards'
import { educationTopics, quizQuestions, type EducationTopic } from '../data/education'
import { getCopy, type LocaleCode } from '../i18n'
import { SwipeIQMark } from './SwipeIQMark'
import { cardImage, formation } from './cardArt'
import '../styles/guidance.css'

const sources = {
  rbiMaster: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
  rbiHome: 'https://www.rbi.org.in/',
  npci: 'https://www.npci.org.in/',
  hdfc: 'https://www.hdfc.bank.in/credit-cards',
  sbi: 'https://www.sbicard.com/en/most-important-terms-and-conditions.page',
  axisMitc: 'https://www.axis.bank.in/docs/default-source/default-document-library/mitc-credit-cards.pdf',
}

function SourceLink({ href, children }: { href: string; children: string }) {
  return (
    <a className="guidance-link" href={href} target="_blank" rel="noopener noreferrer" aria-label={`${children} (opens in a new tab)`}>
      {children}
    </a>
  )
}

export function Costs() {
  return (
    <section className="section guidance-costs" id="costs" aria-labelledby="costs-title">
      <div className="container">
        <p className="eyebrow">Scene 06 · The real cost of credit cards in India</p>
        <h2 className="section-title" id="costs-title">The fine print, in plain rupees.</h2>
        <div className="guidance-grid">
          <article>
            <h3>Annual fees &amp; 18% GST</h3>
            <p>Issuers quote annual fees excluding tax, so a ₹1,000 fee bills as ₹1,180 with 18% GST. Distinguish true Lifetime Free (₹0) from First-Year Free promos and spend-waived cards (which exclude rent, fuel, and EMIs).</p>
            <p className="guidance-example"><strong>Illustrative example</strong> A ₹1,000 + GST (₹1,180) fee minus ₹1,800 in redeemed cashback leaves ₹620 net benefit—before forex or redemption fees.</p>
          </article>
          <article>
            <h3>Finance charges (36%–45%+ p.a.)</h3>
            <p>Pay even ₹1 less than Total Amount Due (TAD) by the due date and your interest-free grace period vanishes on both the unpaid balance and new swipes—plus 18% GST applies on all interest.</p>
            <p className="guidance-example"><strong>Illustrative example</strong> Carrying ₹50,000 at 3.6%/month + 18% GST adds ₹2,124 in month-1 interest &amp; tax alone.</p>
            <SourceLink href={sources.axisMitc}>Sample Axis MITC finance schedule</SourceLink>
          </article>
          <article>
            <h3>Forex markup &amp; DCC trap</h3>
            <p>Standard Indian cards add 3.5% + 18% GST (4.13% total) on foreign currency purchases. Always decline overseas PoS prompts offering to bill in INR (Dynamic Currency Conversion), which hides steep extra spreads.</p>
            <p className="guidance-example"><strong>Illustrative example</strong> On ₹1,00,000 spent abroad, a 3.5% + GST card adds ₹4,130 vs ₹0 on verified 0%-forex cards.</p>
          </article>
          <article>
            <h3>Minimum Amount Due (MAD) &amp; Late Fees</h3>
            <p>Paying only the 5% Minimum Amount Due avoids late-payment slabs (up to ₹1,300 + GST) and default reporting, but leaves 95% revolving at high monthly interest and GST.</p>
            <p className="guidance-example"><strong>Illustrative example</strong> On ₹40,000 due, a ₹1,100 + 18% GST late fee (₹1,298) plus monthly interest quickly compounds the balance.</p>
          </article>
        </div>
        <p className="guidance-source"><SourceLink href={sources.rbiMaster}>RBI Master Direction – Credit Card Issuance &amp; Conduct</SourceLink></p>
      </div>
    </section>
  )
}

export function Security() {
  return (
    <section className="section guidance-security" aria-labelledby="security-title">
      <div className="container">
        <p className="eyebrow">Security &amp; RBI Customer Rights</p>
        <h2 className="section-title" id="security-title">How Indian cardholders are protected.</h2>
        <div className="guidance-grid">
          <article>
            <h3>EMV Chip, PIN &amp; AFA</h3>
            <p>Indian PoS and online transactions require Additional Factor of Authentication (PIN or OTP/biometric), except small contactless NFC taps or RBI-mandated recurring e-mandates.</p>
            <SourceLink href={sources.rbiHome}>Reserve Bank of India (RBI)</SourceLink>
          </article>
          <article>
            <h3>Contactless NFC (₹5,000 limit)</h3>
            <p>RBI permits PIN-free contactless tap-and-pay up to ₹5,000 per transaction. You can disable NFC or adjust channel limits anytime inside your issuer’s mobile app.</p>
            <SourceLink href={sources.rbiMaster}>RBI contactless &amp; card controls</SourceLink>
          </article>
          <article>
            <h3>Card-on-File Tokenisation (CoFT)</h3>
            <p>Merchants and payment aggregators in India cannot store raw 16-digit card numbers or CVVs; transactions use device/merchant-specific tokens instead.</p>
            <SourceLink href={sources.rbiHome}>RBI Tokenisation framework</SourceLink>
          </article>
          <article>
            <h3>Zero-liability fraud reporting</h3>
            <p>Report unauthorized electronic transactions immediately via your bank’s official helpline or app. Prompt reporting within 3 working days protects zero-liability rights when you did not share credentials.</p>
            <SourceLink href={sources.rbiHome}>RBI customer liability directions</SourceLink>
          </article>
          <article>
            <h3>7-day card closure &amp; ₹500/day penalty</h3>
            <p>Issuers must honour closure requests within 7 working days once dues are cleared—without forcing you to wait for billing cycle end—or pay ₹500/day delay compensation.</p>
            <SourceLink href={sources.rbiMaster}>RBI card closure directions</SourceLink>
          </article>
          <article>
            <h3>Disputes &amp; RBI Ombudsman</h3>
            <p>For billing errors, failed refunds, or unresolved complaints after 30 days with your bank’s Grievance Officer, escalate free of charge to the RBI Integrated Ombudsman.</p>
            <SourceLink href={sources.rbiMaster}>RBI Integrated Ombudsman Scheme</SourceLink>
          </article>
        </div>
      </div>
    </section>
  )
}

export function EducationCentre() {
  const [catFilter, setCatFilter] = useState<EducationTopic['category'] | 'All'>('All')
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({})

  const categories: ReadonlyArray<EducationTopic['category'] | 'All'> = [
    'All',
    'Fundamentals',
    'Networks & UPI',
    'Costs & Borrowing',
    'Rewards & Perks',
    'Safety & RBI Rights',
  ]
  const visibleTopics = catFilter === 'All' ? educationTopics : educationTopics.filter((t) => t.category === catFilter)

  return (
    <section className="section guidance-education" id="education" aria-labelledby="education-title">
      <div className="container">
        <p className="eyebrow">Scene 11 · Financial Education Centre</p>
        <h2 className="section-title" id="education-title">Twenty-one guides to smarter card ownership.</h2>
        <p className="education-intro">
          General financial education grounded in RBI Master Directions and NPCI guidelines—distinct from individualized financial advice.
        </p>

        <div className="edu-filter-bar" role="group" aria-label="Filter education topics">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className="calc-tab-btn"
              aria-pressed={catFilter === c}
              onClick={() => setCatFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="edu-grid">
          {visibleTopics.map((topic) => (
            <details key={topic.id} className="edu-card">
              <summary>
                <span className="edu-cat">{topic.category}</span>
                <strong>{topic.title}</strong>
              </summary>
              <div className="edu-body">
                <p>{topic.summary}</p>
                {topic.workedExampleInr && (
                  <p className="guidance-example"><strong>Worked INR example:</strong> {topic.workedExampleInr}</p>
                )}
                <ul>
                  {topic.keyPoints.map((pt) => <li key={pt}>{pt}</li>)}
                </ul>
                <SourceLink href={topic.sourceUrl}>{topic.sourceLabel}</SourceLink>
              </div>
            </details>
          ))}
        </div>

        <div className="quiz-block" id="knowledge-quiz">
          <h3>Financial Knowledge Check (Educational)</h3>
          <p className="education-intro">Test your understanding of Indian billing rules, RuPay UPI, forex DCC, and RBI rights.</p>
          <div className="quiz-grid">
            {quizQuestions.map((q, idx) => {
              const picked = quizAnswers[q.id]
              const answered = picked !== undefined
              return (
                <fieldset key={q.id} className="quiz-card">
                  <legend>{idx + 1}. {q.question}</legend>
                  {q.options.map((opt, oIdx) => (
                    <label key={opt} className="finder-option">
                      <input
                        type="radio"
                        name={q.id}
                        checked={picked === oIdx}
                        onChange={() => setQuizAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                  {answered && (
                    <p className={`quiz-feedback ${picked === q.correctIndex ? 'quiz-feedback--ok' : 'quiz-feedback--warn'}`} aria-live="polite">
                      <strong>{picked === q.correctIndex ? 'Correct:' : 'Review:'}</strong> {q.explanation} ({q.sourceLabel})
                    </p>
                  )}
                </fieldset>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

const faqEntries: { question: string; answer: string; source?: [href: string, label: string] }[] = [
  {
    question: 'Do fintech apps like Swiggy, Amazon, Scapia, or Kiwi issue credit cards themselves?',
    answer: 'No. In India, credit cards can only be issued by RBI-regulated banks or licensed card issuers (such as HDFC Bank for Swiggy/Tata Neu, ICICI Bank for Amazon Pay, Federal Bank for Scapia, and YES BANK for Kiwi Klick).',
    source: [sources.rbiMaster, 'RBI Card Issuance Directions'],
  },
  {
    question: 'Do RuPay credit card UPI payments earn the same rewards as swiping the card?',
    answer: 'Not always. Some cards cap UPI rewards monthly (e.g., 500 NeuCoins/month on Tata Neu Infinity), require paying inside a specific app, or exclude small scans (<₹50/<₹100) and categories like fuel, rent, and utilities.',
    source: [sources.npci, 'NPCI RuPay on UPI'],
  },
  {
    question: 'Is "First-Year Free" the same as "Lifetime Free"?',
    answer: 'No. First-Year Free only waives the joining fee; renewal fees (+ 18% GST) apply from Year 2 unless you meet the annual spend waiver threshold.',
  },
  {
    question: 'Why did my card stop giving airport lounge access?',
    answer: 'Between 2024 and 2026, major Indian banks (ICICI ₹75,000/quarter, Axis ₹50,000/3-mo, Federal Scapia ₹20,000/month, IDFC ₹20,000/month) gated domestic lounges behind prior retail spend—and excluded rent, fuel, and govt spends.',
  },
  {
    question: 'Will checking SwipeIQ affect my CIBIL score?',
    answer: 'No. SwipeIQ does not perform credit inquiries or submit card applications. Hard inquiries only occur when you apply directly on an official bank portal.',
  },
  {
    question: 'Can college students or people without income proof get a credit card in India?',
    answer: 'Yes, via Fixed Deposit (FD)-backed secured cards such as IDFC FIRST WOW! (₹20,000+ FD) or Kotak 811 #DreamDifferent, which issue a credit limit against your pledged FD without salary slips.',
  },
  {
    question: 'How does SwipeIQ make money?',
    answer: 'SwipeIQ currently has zero active affiliate links, zero paid placement, and zero display advertisements. Referral/affiliate infrastructure remains disabled until authorized and explicitly disclosed.',
  },
  {
    question: 'What if a bank delays closing my credit card?',
    answer: 'Under RBI Master Directions, once dues are cleared, the issuer must close the card within 7 working days or pay ₹500 per day of delay to the customer. Unresolved cases after 30 days can be escalated to the RBI Ombudsman.',
    source: [sources.rbiMaster, 'RBI Master Direction'],
  },
]

export function Faq() {
  const reduceMotion = useReducedMotion()

  return (
    <section className="section guidance-faq" id="faq" aria-labelledby="faq-title">
      <div className="container">
        <h2 className="section-title" id="faq-title">Frequently asked questions.</h2>
        <div className="faq-list">
          {faqEntries.map(({ question, answer, source }, index) => (
            <motion.details
              key={question}
              initial={false}
              whileInView={reduceMotion ? undefined : { opacity: [0.83, 1], y: [8, 0] }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.36, delay: index * 0.035 }}
            >
              <summary>{question}<span className="faq-icon" aria-hidden="true" /></summary>
              <div className="faq-answer">
                <p>{answer}</p>
                {source && <SourceLink href={source[0]}>{source[1]}</SourceLink>}
              </div>
            </motion.details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function Closing() {
  return (
    <section id="convergence" className="section guidance-closing" aria-labelledby="closing-title">
      <div className="container">
        <p className="eyebrow">Scene 12 · Every swipe. Smarter.</p>
        <div className="convergence-art" aria-hidden="true">
          {formation.map((network) => (
            <img key={network} src={cardImage(network)} alt="" width="1024" height="646" loading="lazy" decoding="async" />
          ))}
        </div>
        <h2 className="section-title" id="closing-title">Choose the terms, not the hype.</h2>
        <p>Compare fees with GST, real reward caps, RuPay UPI rules, and RBI protections before you apply.</p>
        <a className="button" href="#compare-arena">Compare cards side by side</a>
        <p className="disclosure">Illustrative card design. Actual issuer artwork may differ. Always verify official issuer MITCs before applying.</p>
      </div>
    </section>
  )
}

interface FooterProps {
  locale: LocaleCode
  onChangeLocale: (next: LocaleCode) => void
}

export function Footer({ locale, onChangeLocale }: FooterProps) {
  const copy = getCopy(locale)
  const verificationDates = [...new Set(cards.map((card) => card.lastVerified))].sort()
  const lastVerified = verificationDates[verificationDates.length - 1]

  return (
    <footer className="guidance-footer">
      <div className="container">
        <div className="footer-top">
          <a className="footer-wordmark" href="#top" aria-label="SwipeIQ home"><SwipeIQMark /></a>
          <div className="footer-lang-switch" role="group" aria-label="Language architecture preview">
            <button type="button" aria-pressed={locale === 'en-IN'} onClick={() => onChangeLocale('en-IN')}>English (India)</button>
            <button type="button" aria-pressed={locale === 'hi-IN'} onClick={() => onChangeLocale('hi-IN')}>हिन्दी (Preview)</button>
          </div>
          <nav aria-label="Site information & legal policies">
            <a href="#privacy">Privacy (DPDP)</a>
            <a href="#terms">Terms &amp; Disclaimers</a>
            <a href="#methodology">Methodology</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>

        <p className="disclosure footer-disclosure">{copy.footerDisclosure}</p>
        <p className="disclosure">Illustrative card design. Actual issuer artwork may differ.</p>

        <div className="footer-info">
          <section id="privacy" aria-labelledby="privacy-title">
            <h2 id="privacy-title">Privacy &amp; Cookie Policy (DPDP Act Aligned)</h2>
            <p>
              SwipeIQ collects zero PAN, Aadhaar, card numbers, CVVs, OTPs, or banking passwords, and sets zero advertising or tracking cookies. Saved favourites, comparisons, and optional spending profiles reside strictly in your browser’s <code>localStorage</code> and can be erased anytime via My Wallet Lab. External issuer links are governed by each bank’s privacy policy.
            </p>
          </section>

          <section id="terms" aria-labelledby="terms-title">
            <h2 id="terms-title">Terms, Trademark, Affiliate &amp; Editorial Policy</h2>
            <p>
              SwipeIQ is not an RBI-licensed bank, NBFC, or SEBI investment advisor. Affiliate, referral, and ad modules are disabled until explicitly authorized and disclosed; commission arrangements never influence rankings. Editorial corrections are logged in our What Changed? changelog; report discrepancies via our Data Correction Policy notes.
            </p>
          </section>

          <section id="methodology" aria-labelledby="methodology-title">
            <h2 id="methodology-title">Comparison &amp; Finder Methodology</h2>
            <p>
              Every published product links to official issuer pages and MITCs, separating credit, debit, charge, and forex cards. {lastVerified && <>Latest source verification <time dateTime={lastVerified}>{formatISTDate(lastVerified)}</time> (IST).</>} Calculators use deterministic INR formulas including 18% GST and monthly/quarterly caps.
            </p>
          </section>

          <section id="contact" aria-labelledby="contact-title">
            <h2 id="contact-title">Contact &amp; RBI Grievance Redressal</h2>
            <p>
              SwipeIQ does not accept card applications or service bank accounts. For card disputes or billing issues, contact your issuing bank directly; if unresolved for 30 days, escalate via the RBI Integrated Ombudsman.
            </p>
            <ul>
              <li><a className="guidance-link" href="#directory">Official issuer links in Card Directory</a></li>
              <li><SourceLink href={sources.rbiMaster}>RBI Integrated Ombudsman &amp; Conduct Rules</SourceLink></li>
            </ul>
          </section>
        </div>
      </div>
    </footer>
  )
}
