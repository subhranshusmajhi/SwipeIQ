import { TriptychMark } from './TriptychMark'
import { cardImage, formation } from './cardArt'
import { motion, useReducedMotion } from 'motion/react'
import { cards } from '../data/cards'
import '../styles/guidance.css'

const sources = {
  apr: 'https://handbook.fca.org.uk/glossary/G3354',
  creditCards: 'https://www.moneyhelper.org.uk/en/everyday-money/credit/simple-guide-to-credit-cards',
  contactless: 'https://www.fca.org.uk/news/press-releases/greater-flexibility-be-given-setting-future-contactless-limits',
  contactlessPractical: 'https://www.ukfinance.org.uk/policy-and-guidance/guidance/contactless-cards-information',
  wallet: 'https://www.apple.com/uk/legal/privacy/data/en/apple-pay/',
  fraud: 'https://www.fca.org.uk/consumers/fraudulent-payments',
  disputes: 'https://www.financial-ombudsman.org.uk/consumers/complaints-can-help/credit-borrowing-money/goods-services-bought-credit',
  section75: 'https://www.legislation.gov.uk/ukpga/1974/39/section/75',
  marketReview: 'https://www.psr.org.uk/media/sogjjvl4/mr22-110-card-sp-fees-mr-final-report-publication-redacted-mar-2025-updated.pdf#page=45',
  creditSearch: 'https://www.moneyhelper.org.uk/en/everyday-money/credit/how-to-check-your-credit-report',
  complaints: 'https://www.financial-ombudsman.org.uk/consumers/log-ombudsman-connect/how-to-complain',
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
        <p className="eyebrow">What it really costs</p>
        <h2 className="section-title" id="costs-title">The fine print, in plain words.</h2>
        <div className="guidance-grid">
          <article>
            <h3>Annual fees</h3>
            <p>The issuer may charge a yearly fee to hold the card. Compare that fee with the value of benefits you expect to use, and check for different first-year and renewal fees.</p>
            <p className="guidance-example"><strong>Illustrative example</strong> A £60 fee and £40 of rewards you redeem leave a £20 net cost, before other costs or benefits.</p>
          </article>
          <article>
            <h3>Representative APR</h3>
            <p>APR expresses the cost of credit as a yearly percentage, including interest and certain fees. Under FCA rules, a firm must reasonably expect at least 51% of agreements made as a result of the promotion to receive the stated APR or lower. Your offer may differ.</p>
            <p className="guidance-example"><strong>Illustrative example</strong> A £100 loan with a 24% APR, zero fees and one payment exactly a year later would cost £124 to repay. Card interest depends on balances, dates and issuer terms.</p>
            <SourceLink href={sources.apr}>FCA definition of representative APR</SourceLink>
          </article>
          <article>
            <h3>Foreign transaction fees</h3>
            <p>An issuer may add a percentage to purchases charged in a currency other than sterling, including online purchases. The exchange rate, cash withdrawal charges and any conversion offered by the merchant can also affect the cost.</p>
            <p className="guidance-example"><strong>Illustrative example</strong> If a purchase converts to £100 and the issuer adds a 3% fee, the fee is £3 and the total is £103.</p>
          </article>
          <article>
            <h3>Late payment charges</h3>
            <p>An issuer may charge a fee if it receives less than the required minimum by the due date. Missing a payment may affect your credit file or a promotional rate. Paying only the minimum can increase the time and interest needed to clear a balance.</p>
            <p className="guidance-example"><strong>Illustrative example</strong> If £200 is outstanding and the issuer adds a £10 late fee, the balance rises to £210 before any interest, repayments or other changes.</p>
          </article>
        </div>
        <p className="guidance-source"><SourceLink href={sources.creditCards}>MoneyHelper guide to UK credit cards</SourceLink></p>
      </div>
    </section>
  )
}

export function Security() {
  return (
    <section className="section guidance-security" aria-labelledby="security-title">
      <div className="container">
        <p className="eyebrow">Security and customer rights</p>
        <h2 className="section-title" id="security-title">How card payments are protected.</h2>
        <div className="guidance-grid">
          <article>
            <h3>Chip and PIN</h3>
            <p>Insert the card and enter your PIN when prompted. The chip helps authenticate the card and the PIN helps verify the person making the payment.</p>
            <SourceLink href={sources.contactlessPractical}>UK Finance card payment guidance</SourceLink>
          </article>
          <article>
            <h3>Contactless payments</h3>
            <p>Since March 2026, UK providers with qualifying fraud controls have more flexibility to set contactless limits. A £100 physical-card limit may still apply. Check your issuer’s limits and expect to enter your PIN when prompted. The terminal can also affect what is accepted.</p>
            <SourceLink href={sources.contactless}>FCA contactless rules</SourceLink>
          </article>
          <article>
            <h3>Tokenised mobile wallets</h3>
            <p>Wallets such as Apple Pay can send a device-specific payment token to the merchant in place of your card number. A passcode, fingerprint or face scan can help verify you. Wallet and merchant limits can vary.</p>
            <SourceLink href={sources.wallet}>How Apple Pay handles card details</SourceLink>
          </article>
          <article>
            <h3>Unauthorised transactions</h3>
            <p>Contact your issuer promptly if you see a payment you did not authorise. UK reimbursement rules can apply, with exceptions that depend on the account and circumstances. Use the issuer’s app or official number and keep a record of the report.</p>
            <SourceLink href={sources.fraud}>FCA guidance on fraudulent payments</SourceLink>
          </article>
          <article>
            <h3>Disputes and chargebacks</h3>
            <p>For problems such as goods that never arrive, ask your debit or credit card issuer about chargeback. It is a card-scheme process with evidence requirements and time limits. Ask early, because deadlines depend on the reason and scheme.</p>
            <SourceLink href={sources.disputes}>Financial Ombudsman chargeback guide</SourceLink>
          </article>
          <article>
            <h3>Section 75</h3>
            <p>Under UK law, your credit provider can share responsibility for a supplier’s breach of contract or misrepresentation. Generally, the cash price of the item or set must be over £100 and at most £30,000, and the required link between you, the lender and supplier must exist. Paying part of the cost on a qualifying credit card can count.</p>
            <SourceLink href={sources.section75}>Consumer Credit Act 1974, Section 75</SourceLink>
          </article>
        </div>
      </div>
    </section>
  )
}

const faqEntries: { question: string; answer: string; source?: [href: string, label: string] }[] = [
  {
    question: 'Is Visa better than Mastercard?',
    answer: 'Both networks are widely accepted. Check the places you plan to pay and compare the specific cards’ fees, rewards and protections. These terms can differ between cards on either network.',
    source: [sources.marketReview, 'PSR market review'],
  },
  {
    question: 'Why is Amex accepted in fewer places?',
    answer: 'Merchants weigh acceptance costs against customer demand. In its 2025 UK market review, the Payment Systems Regulator found that merchants typically paid higher fees on Amex than on Visa or Mastercard consumer cards. Acceptance varies by merchant and market.',
    source: [sources.marketReview, 'PSR market review'],
  },
  {
    question: 'Does the network set my interest rate?',
    answer: 'Your card issuer sets the interest rate under your credit agreement. American Express can be both the network and the issuer. Look for the issuer and rate in your offer.',
    source: [sources.creditCards, 'MoneyHelper guide to UK credit cards'],
  },
  {
    question: 'Can I hold cards on more than one network?',
    answer: 'Yes. Each issuer decides whether to approve your application and what terms to offer. Keep track of the fees, credit limits and payment dates across your cards.',
  },
  {
    question: 'What happens if my card is stolen?',
    answer: 'Lock the card if your issuer offers that feature, then report the theft immediately through its app or official number. Check your transactions and report anything you did not authorise. Your issuer can explain replacement and reimbursement.',
    source: [sources.fraud, 'FCA guidance on fraudulent payments'],
  },
  {
    question: 'Will applying affect my credit score?',
    answer: 'A full application usually creates a hard search on your UK credit file and can affect how lenders assess you. Many eligibility checks use a soft search that lenders cannot see. Confirm the type of check before submitting.',
    source: [sources.creditSearch, 'MoneyHelper guide to credit reports'],
  },
  {
    question: 'What is representative APR?',
    answer: 'It is the advertised annual cost of credit that the firm reasonably expects to offer at that rate or lower on at least 51% of agreements made as a result of the promotion. Your actual rate depends on the offer you receive.',
    source: [sources.apr, 'FCA definition of representative APR'],
  },
  {
    question: 'How do you make money?',
    answer: 'This site uses direct issuer links and earns no referral commission. The sample selection, display order and finder rankings receive no paid placement.',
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
        <p className="eyebrow">Scene X · Convergence</p>
        <div className="convergence-art" aria-hidden="true">
          {formation.map((network) => (
            <img key={network} src={cardImage(network)} alt="" width="1024" height="646" loading="lazy" decoding="async" />
          ))}
        </div>
        <h2 className="section-title" id="closing-title">Choose the card, not the logo.</h2>
        <p>Compare fees, rewards and protection side by side.</p>
        <a className="button" href="#compare">Compare cards</a>
        <p className="disclosure">UK credit cards. Check current issuer terms before applying. Credit is subject to status and eligibility.</p>
      </div>
    </section>
  )
}

const verificationDateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
})

export function Footer() {
  const verificationDates = [...new Set(cards.map((card) => card.lastVerified))].sort()
  const lastVerified = verificationDates[verificationDates.length - 1]

  return (
    <footer className="guidance-footer">
      <div className="container">
        <div className="footer-top">
          <a className="footer-wordmark" href="#top" aria-label="Triptych home"><TriptychMark /></a>
          <nav aria-label="Site information">
            <a href="#privacy">Privacy</a>
            <a href="#methodology">Methodology</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
        <p className="disclosure footer-disclosure">Triptych is an independent comparison website and is not affiliated with Visa, Mastercard or American Express. Product information may change. Check the issuer's current terms. Credit is subject to status and eligibility.</p>
        <div className="footer-info">
          <section id="privacy" aria-labelledby="privacy-title">
            <h2 id="privacy-title">Privacy</h2>
            <p>The finder uses your three choices in this browser and clears them on reset or reload. The comparison tools save card choices and filters in browser storage only when you select Save card preferences. Reset comparison clears those saved preferences. Triptych uses no analytics, advertising trackers or cookies. It takes no applications or payments. Issuer links open separate sites governed by their own privacy terms. The hosting provider may record standard request logs.</p>
          </section>
          <section id="methodology" aria-labelledby="methodology-title">
            <h2 id="methodology-title">Methodology</h2>
            <p>We select a small set of UK personal credit cards with official issuer terms, two from each network. The comparison table describes these samples. Check each card’s source link and verification date. {lastVerified && <>Latest issuer check <time dateTime={lastVerified}>{verificationDateFormat.format(new Date(lastVerified))}</time>.</>}</p>
            <p>The finder first applies your annual fee limit to verified cards with a known ongoing fee. A spending match adds 4 points. For travel a few times a year, a 0% foreign purchase fee adds 3 points and frequent-travel suitability adds 1 point. For frequent travel, they add 5 and 2 points respectively. Rare travel adds no travel points. Ties favour the lower annual fee, then alphabetical order. Up to three matches appear. Commissions play no role.</p>
          </section>
          <section id="contact" aria-labelledby="contact-title">
            <h2 id="contact-title">Contact</h2>
            <p>For card terms, applications or problems with an account, use the contact options on your issuer’s site. For unresolved UK financial complaints, see the Financial Ombudsman’s guide. Triptych currently has no published inbox.</p>
            <ul>
              <li><a className="guidance-link" href="#sample-cards">Issuer links on the sample cards</a></li>
              <li><SourceLink href={sources.complaints}>Financial Ombudsman complaints guide</SourceLink></li>
            </ul>
          </section>
        </div>
      </div>
    </footer>
  )
}
