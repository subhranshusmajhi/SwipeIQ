export type LocaleCode = 'en-IN' | 'hi-IN'

export interface CopyBundle {
  brandTagline: string
  heroEyebrow: string
  heroTitleLine1: string
  heroTitleLine2: string
  heroLead: string
  exploreCardsCta: string
  findMyCardCta: string
  compareCardsCta: string
  illustrativeNote: string
  footerDisclosure: string
}

export const dictionaries: Record<LocaleCode, CopyBundle> = {
  'en-IN': {
    brandTagline: 'Every swipe. Smarter.',
    heroEyebrow: 'Independent Indian payment card intelligence',
    heroTitleLine1: 'Every swipe.',
    heroTitleLine2: 'A smarter choice.',
    heroLead: 'Explore India’s payment cards across RuPay, Visa, Mastercard and American Express. Discover the real rewards, uncover hidden restrictions and compare with confidence.',
    exploreCardsCta: 'Explore cards',
    findMyCardCta: 'Find my card',
    compareCardsCta: 'Compare cards',
    illustrativeNote: 'Illustrative card design. Actual issuer artwork may differ.',
    footerDisclosure:
      'SwipeIQ is an independent financial information and comparison website. It is not affiliated with, endorsed by, or sponsored by NPCI/RuPay, Visa, Mastercard, American Express, or any bank or card issuer unless explicitly disclosed. All trademarks belong to their respective owners. Content is provided for informational purposes only and does not constitute financial advice. Card fees, rewards, benefits and eligibility conditions may change. Always verify the latest official issuer terms and applicable MITC before applying.',
  },
  // Structured Hindi dictionary ready for full regional rollout
  'hi-IN': {
    brandTagline: 'हर स्वाइप, और समझदार।',
    heroEyebrow: 'स्वतंत्र भारतीय भुगतान कार्ड तुलना मंच',
    heroTitleLine1: 'हर स्वाइप।',
    heroTitleLine2: 'एक बेहतर निर्णय।',
    heroLead: 'RuPay, Visa, Mastercard और American Express के भारतीय भुगतान कार्ड देखें। वास्तविक रिवॉर्ड्स, छिपी शर्तें और शुल्क आत्मविश्वास से समझें।',
    exploreCardsCta: 'कार्ड देखें',
    findMyCardCta: 'मेरा कार्ड चुनें',
    compareCardsCta: 'तुलना करें',
    illustrativeNote: 'प्रतीकात्मक कार्ड डिज़ाइन। वास्तविक बैंक कलाकृति भिन्न हो सकती है।',
    footerDisclosure:
      'SwipeIQ एक स्वतंत्र वित्तीय जानकारी और तुलना वेबसाइट है। यह NPCI/RuPay, Visa, Mastercard, American Express या किसी बैंक से संबद्ध नहीं है। कृपया आवेदन से पहले आधिकारिक MITC और नियम अवश्य जांचें।',
  },
}

export function getCopy(locale: LocaleCode = 'en-IN'): CopyBundle {
  return dictionaries[locale] ?? dictionaries['en-IN']
}
