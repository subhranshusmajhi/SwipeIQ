export interface EducationTopic {
  id: string
  category: 'Fundamentals' | 'Networks & UPI' | 'Costs & Borrowing' | 'Rewards & Perks' | 'Safety & RBI Rights'
  title: string
  summary: string
  workedExampleInr?: string
  keyPoints: readonly string[]
  sourceLabel: string
  sourceUrl: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: readonly string[]
  correctIndex: number
  explanation: string
  sourceLabel: string
}

export const educationTopics: readonly EducationTopic[] = [
  {
    id: 'credit-vs-debit',
    category: 'Fundamentals',
    title: 'Credit cards versus debit cards',
    summary: 'A debit card spends money already sitting in your savings account. A credit card borrows short-term funds from an RBI-regulated issuer up to your sanctioned credit limit, repayable every billing cycle.',
    workedExampleInr: 'If you swipe ₹20,000 on a debit card, ₹20,000 leaves your bank immediately. On a credit card paid in full by the due date, ₹20,000 stays in your savings account for 20–50 days before repayment.',
    keyPoints: [
      'Credit cards affect your credit bureau score (CIBIL, Experian, Equifax, CRIF High Mark); standard debit cards do not.',
      'Revolving unpaid credit card balances typically cost 36%–45%+ p.a. plus 18% GST, far exceeding savings account interest.',
    ],
    sourceLabel: 'RBI Master Direction – Credit & Debit Cards',
    sourceUrl: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
  },
  {
    id: 'networks-rupay-visa-mc',
    category: 'Networks & UPI',
    title: 'RuPay versus Visa versus Mastercard',
    summary: 'Payment networks route authorisation, clearing, and settlement messages between merchant acquirers and your issuing bank. RuPay is operated domestically by NPCI with exclusive UPI credit-on-QR support; Visa and Mastercard are global four-party networks.',
    workedExampleInr: 'On a ₹1,200 merchant QR scan in India, only a RuPay credit card can link directly inside UPI apps like BHIM, Google Pay, or PhonePe.',
    keyPoints: [
      'Your issuing bank—not the network—sets joining fees, interest rates, credit limits, and reward rules.',
      'RuPay International cards partner with Discover/Diners/JCB rails for overseas acceptance.',
    ],
    sourceLabel: 'NPCI RuPay Overview',
    sourceUrl: 'https://www.npci.org.in/',
  },
  {
    id: 'how-amex-operates',
    category: 'Networks & UPI',
    title: 'How American Express operates in India',
    summary: 'Unlike Visa, Mastercard, or RuPay (which license banks), American Express operates a closed-loop network in India—acting as both network and card issuer for its proprietary credit & charge cards (alongside select bank co-issuances like ICICI Sapphiro Amex).',
    keyPoints: [
      'Amex offers both revolving credit cards (MRCC, SmartEarn, Platinum Travel) and Charge Cards (Gold Card) requiring 100% monthly payment.',
      'Merchant acceptance in smaller Indian towns is narrower than Visa/Mastercard/RuPay; check regular merchants before relying on Amex as your only card.',
    ],
    sourceLabel: 'American Express India Disclosures',
    sourceUrl: 'https://www.americanexpress.com/in/credit-cards/',
  },
  {
    id: 'rupay-on-upi',
    category: 'Networks & UPI',
    title: 'RuPay credit cards on UPI',
    summary: 'NPCI allows linking eligible RuPay credit cards to UPI apps using your UPI PIN as 2FA. Only Person-to-Merchant (P2M) payments are permitted—peer-to-peer (P2P) transfers to friends and cash withdrawals are blocked.',
    workedExampleInr: 'Under NPCI MDR framework, small offline merchants (turnover ≤₹20L) pay 0% MDR up to ₹2,000; transactions above ₹2,000 attract standard credit MDR—so some small shops disable credit-card-on-UPI QR acceptance.',
    keyPoints: [
      'Newly linked RuPay UPI credit cards typically enforce a ₹5,000 cooling-off cap for the first 24 hours.',
      'UPI transactions do NOT always earn the same rewards as physical card swipes—check minimum transaction amounts & excluded MCCs.',
    ],
    sourceLabel: 'NPCI RuPay Credit Card on UPI',
    sourceUrl: 'https://www.npci.org.in/',
  },
  {
    id: 'credit-card-interest',
    category: 'Costs & Borrowing',
    title: 'How credit card interest works (and why the grace period disappears)',
    summary: 'If you pay 100% of the Total Amount Due (TAD) by the due date, new retail purchases enjoy a 20–50 day interest-free period. Pay even ₹1 less than TAD, and the grace period is revoked on BOTH the unpaid portion and every fresh purchase from the transaction date—plus 18% GST on all interest.',
    workedExampleInr: 'Carrying ₹50,000 at 3.5%/month + 18% GST costs ₹2,065 in month-1 interest & tax alone (49.56% annualized effective cost with GST).',
    keyPoints: [
      'Cash advances on credit cards carry ZERO interest-free period—interest + 2.5% fee + 18% GST start on day one.',
    ],
    sourceLabel: 'RBI Credit Card Conduct Directions',
    sourceUrl: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
  },
  {
    id: 'minimum-amount-due',
    category: 'Costs & Borrowing',
    title: 'Minimum Amount Due (MAD) trap',
    summary: 'Paying the Minimum Amount Due (usually 5% of principal + fees + taxes + EMIs) only prevents a late payment fee and default mark. It does NOT stop revolving interest on the remaining 95% balance.',
    workedExampleInr: 'On ₹50,000 due at 3.6%/month + GST, paying only ₹2,500 MAD barely covers ₹2,124 of interest+GST—reducing principal by just ₹376 and stretching payoff across years.',
    keyPoints: [
      'Always enable Auto-Debit for Total Amount Due (TAD), never Minimum Amount Due.',
    ],
    sourceLabel: 'RBI Master Direction – Billing & Repayment',
    sourceUrl: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
  },
  {
    id: 'credit-utilisation',
    category: 'Costs & Borrowing',
    title: 'Credit utilisation ratio',
    summary: 'Credit utilisation is your statement balance divided by total sanctioned credit limit across cards. Keeping statement utilisation under 30% demonstrates low credit hunger to Indian credit bureaus.',
    workedExampleInr: 'If your credit limit is ₹1,00,000 and you spend ₹80,000 before statement generation, paying ₹55,000 before the statement date drops reported utilisation to 25%.',
    keyPoints: [
      'Note: High utilisation in one month does not permanently damage your score once paid down, as utilisation has no long-term memory in most scoring models.',
    ],
    sourceLabel: 'RBI Credit Information Reporting',
    sourceUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'credit-reports-scores',
    category: 'Costs & Borrowing',
    title: 'Credit reports & scores in India (CIBIL, Experian, Equifax, CRIF)',
    summary: 'RBI mandates that every credit bureau provide you ONE free full credit report & score every calendar year. Payment history, hard inquiries, credit age, and utilisation drive your profile.',
    keyPoints: [
      'Checking your own credit report is a soft inquiry and does not lower your score.',
      'Multiple credit card applications in quick succession trigger hard inquiries that can temporarily depress approval odds.',
    ],
    sourceLabel: 'RBI Free Annual Credit Report Mandate',
    sourceUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'secured-cards',
    category: 'Fundamentals',
    title: 'Secured (FD-backed) credit cards',
    summary: 'Secured cards like IDFC FIRST WOW! or Kotak 811 #DreamDifferent are backed by a Fixed Deposit (typically ₹10,000–₹20,000+), letting college students and new-to-credit Indians build a CIBIL history without income proof.',
    keyPoints: [
      'Your FD continues earning bank interest while pledged, and cannot be prematurely broken without closing the card.',
      'Delayed payments still incur interest, late fees, and negative bureau reporting—or FD liquidation.',
    ],
    sourceLabel: 'IDFC FIRST WOW! Official Terms',
    sourceUrl: 'https://www.idfcfirst.bank.in/credit-card/wow',
  },
  {
    id: 'reward-points-valuation',
    category: 'Rewards & Perks',
    title: 'Why reward points do not have a single universal value',
    summary: 'Banks quote "10X" or "5X" points, but 1 point can be worth ₹1.00 on flights/hotels, ₹0.25 on vouchers, or ₹0.20 as statement cash—and redemption fees (₹99 + GST) often apply.',
    workedExampleInr: '10,000 HDFC Regalia Gold points equal ₹5,000 on SmartBuy flights (₹0.50/pt) but only ₹2,000 as statement cash (₹0.20/pt).',
    keyPoints: [
      'Always divide monetary redemption value by required spend to find true percentage return.',
    ],
    sourceLabel: 'HDFC Regalia Gold Official Page',
    sourceUrl: 'https://www.hdfc.bank.in/credit-cards/regalia-gold-credit-card',
  },
  {
    id: 'cashback-restrictions',
    category: 'Rewards & Perks',
    title: 'Cashback caps & Merchant Category Code (MCC) exclusions',
    summary: 'Even "5% cashback" cards exclude specific MCCs (rent 6513, wallets 6540, utilities 4900, fuel, education, jewellery, tax) and impose monthly statement-cycle caps.',
    workedExampleInr: 'Cashback SBI Card caps 5% online cashback at ₹2,000/cycle (w.e.f. Apr 1, 2026), meaning online spends beyond ₹40,000 in a month earn 0% extra on the 5% tier.',
    keyPoints: [
      'A merchant’s registered MCC—not its brand name—determines reward eligibility.',
    ],
    sourceLabel: 'SBI Card Cashback T&C',
    sourceUrl: 'https://www.sbicard.com/en/personal/credit-cards/cashback-sbi-card.html',
  },
  {
    id: 'annual-fee-waivers',
    category: 'Costs & Perks' as never,
    title: 'Lifetime Free vs First-Year Free vs Annual Fee Waivers',
    summary: 'Never confuse "First-Year Free" (FYF) with "Lifetime Free" (LTF). Spend-based fee waivers exclude rent, fuel, EMI, and wallet loads on most Indian cards—and 18% GST applies whenever a fee is billed.',
    keyPoints: [
      'Do not force ₹50,000 of unnecessary spend just to save a ₹590–₹1,180 annual fee.',
    ],
    sourceLabel: 'HDFC & Axis MITC Schedules',
    sourceUrl: 'https://www.axis.bank.in/docs/default-source/default-document-library/mitc-credit-cards.pdf',
  },
  {
    id: 'lounge-conditions',
    category: 'Rewards & Perks',
    title: 'Airport & railway lounge spend conditions',
    summary: 'Since 2024–2026, most Indian banks (ICICI ₹75,000/quarter, Axis ₹50,000/3-mo, Scapia ₹20,000/month, IDFC ₹20,000/month) gated domestic lounges behind prior spending—and excluded rent/govt/fuel from qualifying spend.',
    keyPoints: [
      'Priority Pass membership on domestic cards (e.g., Amex Platinum Travel, AU Zenith) still charges ~US$27–$35+GST if swiped inside India.',
    ],
    sourceLabel: 'ICICI & Federal Lounge Updates',
    sourceUrl: 'https://www.icici.bank.in/personal-banking/cards/credit-card/coral-credit-card',
  },
  {
    id: 'forex-charges-dcc',
    category: 'Costs & Borrowing',
    title: 'Forex markup, 18% GST & the DCC trap',
    summary: 'Most Indian cards charge 3.5% forex markup + 18% GST on that fee (= 4.13% effective cost) on foreign currency purchases. Always decline Dynamic Currency Conversion (DCC) when an overseas PoS/site offers to charge you "in INR"—DCC typically hides a 4%–7% spread AND Indian issuers may still levy a DCC/cross-border fee.',
    workedExampleInr: 'On ₹1,00,000 spent abroad, a 3.5% + GST card costs ₹4,130 in fees vs ₹0 on a verified 0% forex card like Scapia, AU ixigo, or IDFC FIRST Wealth.',
    keyPoints: [
      'Always choose to pay in the local foreign currency (USD, EUR, SGD, GBP) rather than INR abroad.',
    ],
    sourceLabel: 'IDFC FIRST & RBL Zero-Forex Terms',
    sourceUrl: 'https://www.idfcfirst.bank.in/credit-card/wealth',
  },
  {
    id: 'emi-costs-nocost',
    category: 'Costs & Borrowing',
    title: 'EMI & "No-Cost EMI" true cost breakdown',
    summary: 'Under RBI & Indian GST law, banks cannot lend at zero interest on EMI—instead, merchants give an upfront discount equal to base interest, while you still pay 18% GST on the monthly interest component plus processing fees (₹199–₹299 + 18% GST) and lose instant bank discounts.',
    workedExampleInr: 'On a ₹60,000 6-month "No-Cost EMI" at 16% p.a. reducing rate, total interest discounted is ~₹2,828, meaning you still pay ~₹509 in GST on interest + ₹235 processing fee (with GST) = ~₹744 extra.',
    keyPoints: [
      'Check whether paying in full retains a larger instant bank discount than the EMI option.',
    ],
    sourceLabel: 'Axis & SBI EMI MITC Terms',
    sourceUrl: 'https://www.sbicard.com/en/most-important-terms-and-conditions.page',
  },
  {
    id: 'fraud-prevention',
    category: 'Safety & RBI Rights',
    title: 'Fraud prevention & RBI card tokenization',
    summary: 'RBI mandates Card-on-File Tokenisation (CoFT) so merchants cannot store your raw 16-digit card number. Under RBI zero-liability rules, reporting an unauthorized electronic transaction within 3 working days caps customer liability at zero (when not caused by customer negligence).',
    keyPoints: [
      'Never share OTPs, CVVs, UPI PINs, or screen-sharing app access—banks never ask for them.',
      'Set per-channel domestic/international/contactless caps in your bank app and disable international usage when not travelling.',
    ],
    sourceLabel: 'RBI Customer Liability & Tokenisation',
    sourceUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'safe-card-usage',
    category: 'Safety & RBI Rights',
    title: 'Safe card & contactless NFC limits in India',
    summary: 'RBI permits contactless NFC tap-and-pay transactions up to ₹5,000 per transaction without PIN/AFA. You can toggle NFC on/off or lower the per-tap cap inside your issuer’s mobile app.',
    keyPoints: [
      'Keep SMS and email transaction alerts enabled at ₹1 threshold.',
    ],
    sourceLabel: 'RBI Contactless Payment Guidelines',
    sourceUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'responsible-borrowing',
    category: 'Costs & Borrowing',
    title: 'Responsible borrowing & avoiding debt spirals',
    summary: 'Never use a credit card as an emergency income replacement. Rewards of 1%–5% are wiped out by a single month of 42% p.a. revolving interest.',
    keyPoints: [
      'Treat a credit card like a delayed debit card: only swipe amounts already covered in your bank account.',
    ],
    sourceLabel: 'RBI Financial Literacy',
    sourceUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'card-closure-rbi',
    category: 'Safety & RBI Rights',
    title: 'Card closure rules (7-day mandate & ₹500/day penalty)',
    summary: 'Under RBI Master Directions, any card closure request must be honored within 7 working days (once pending dues are cleared), without waiting for billing cycle end. Failure attracts a ₹500/day penalty payable by the issuer to you.',
    keyPoints: [
      'Cards not activated within 30 days of issuance (after OTP consent reminder) must be closed at zero cost.',
      'Always collect a closure confirmation reference number and verify closure on your credit report after 45 days.',
    ],
    sourceLabel: 'RBI Master Direction – Closure Rules',
    sourceUrl: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
  },
  {
    id: 'disputes-chargebacks',
    category: 'Safety & RBI Rights',
    title: 'Disputes & chargebacks',
    summary: 'If a merchant fails to deliver paid goods/services or double-charges you, raise a formal dispute/chargeback with your issuing bank immediately with invoice/cancellation proof before scheme timelines expire.',
    keyPoints: [
      'Chargeback is a card-network dispute mechanism—credit cards make disputing easier since your own savings cash is not immediately locked.',
    ],
    sourceLabel: 'RBI Payment Dispute Guidelines',
    sourceUrl: 'https://www.rbi.org.in/',
  },
  {
    id: 'rbi-ombudsman',
    category: 'Safety & RBI Rights',
    title: 'RBI Integrated Ombudsman escalation',
    summary: 'First lodge a written complaint with your card issuer’s Grievance Redressal Officer. If unresolved or unsatisfactory after 30 days, file a free complaint online at cms.rbi.org.in under the Reserve Bank – Integrated Ombudsman Scheme.',
    keyPoints: [
      'Keep complaint ticket numbers, MITC screenshots, and billing statements for escalation.',
    ],
    sourceLabel: 'RBI Integrated Ombudsman Scheme',
    sourceUrl: 'https://www.rbi.org.in/commonman/English/Scripts/Notification.aspx?Id=3436',
  },
].map((topic) => ({
  ...topic,
  category: topic.category === ('Costs & Perks' as string) ? 'Costs & Borrowing' : topic.category,
})) as EducationTopic[]

export const quizQuestions: readonly QuizQuestion[] = [
  {
    id: 'q-mad',
    question: 'If your credit card bill is ₹40,000 and you pay ₹2,000 (Minimum Amount Due) by the due date, what happens to new purchases made the next day?',
    options: [
      'They get a fresh 50-day interest-free grace period.',
      'They lose the interest-free period and accrue daily interest + 18% GST from the transaction date.',
      'Interest only applies after 90 days.',
    ],
    correctIndex: 1,
    explanation: 'Paying less than 100% of the Total Amount Due forfeits the interest-free grace period on both the carried balance and all new purchases until the full balance is cleared.',
    sourceLabel: 'RBI & Indian Bank MITC Rules',
  },
  {
    id: 'q-upi',
    question: 'Which credit card payment network currently supports linking directly to UPI apps for merchant QR Scan & Pay in India?',
    options: [
      'All Visa, Mastercard, and RuPay credit cards equally.',
      'Eligible RuPay credit cards for Person-to-Merchant (P2M) payments.',
      'RuPay credit cards for sending money to friends (P2P).',
    ],
    correctIndex: 1,
    explanation: 'NPCI enables eligible RuPay credit cards on UPI exclusively for Person-to-Merchant (P2M) transactions. P2P transfers and cash withdrawals are prohibited.',
    sourceLabel: 'NPCI RuPay Credit Card on UPI Guidelines',
  },
  {
    id: 'q-dcc',
    question: 'While paying at a terminal in Singapore or Europe, the machine asks: "Pay in INR or local currency?" Which option normally avoids hidden Dynamic Currency Conversion markups?',
    options: [
      'Choose INR so the amount is locked.',
      'Choose the local foreign currency (SGD/EUR) so your card issuer handles conversion at network rates.',
    ],
    correctIndex: 1,
    explanation: 'Choosing INR triggers Dynamic Currency Conversion (DCC), where the overseas merchant/acquirer adds a steep 4%–7% spread—and Indian issuers may still levy cross-border fees.',
    sourceLabel: 'Indian Card Forex & DCC Guidance',
  },
  {
    id: 'q-nocost-emi',
    question: 'On a "No-Cost EMI" purchase in India, which extra cost still appears on your monthly credit card statement?',
    options: [
      'Zero extra charges at all.',
      '18% GST on the monthly interest component (plus any processing fee + 18% GST).',
      'Only a refundable deposit.',
    ],
    correctIndex: 1,
    explanation: 'Merchants discount the base interest upfront, but Indian GST rules require 18% GST on the interest portion of every EMI instalment plus processing fee + GST.',
    sourceLabel: 'Indian Bank EMI MITC Terms',
  },
  {
    id: 'q-closure',
    question: 'Under RBI Master Directions, within how many working days must an issuer close a zero-due credit card after you submit a closure request?',
    options: [
      '45 working days.',
      '7 working days (with ₹500/day compensation for issuer delay).',
      'Only at the end of the annual billing cycle.',
    ],
    correctIndex: 1,
    explanation: 'RBI mandates closure within 7 working days once dues are cleared, failing which the issuer owes ₹500 per day of delay to the cardholder.',
    sourceLabel: 'RBI Credit Card Master Direction',
  },
]
