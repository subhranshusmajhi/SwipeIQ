import type { IndianCard, Network } from '../data/types'
import { getCardVisualProfile, type CardPatternStyle, type CardVisualProfile } from '../data/cardVisuals'

export const formation = ['RuPay', 'Visa', 'American Express', 'Mastercard'] as const satisfies readonly Network[]

export type CardFinishId =
  | 'iridescent-emerald'
  | 'midnight-sapphire'
  | 'matte-graphite'
  | 'pearl-platinum'
  | 'brushed-titanium'
  | 'liquid-chrome'
  | 'frosted-glass'
  | 'champagne-gold'

export interface CardFinishSpec {
  id: CardFinishId
  label: string
  metal: string
  light: string
  dark: string
  ink: string
  line: string
  edge: string
}

export const cardFinishes: Record<CardFinishId, CardFinishSpec> = {
  'iridescent-emerald': {
    id: 'iridescent-emerald',
    label: 'Iridescent emerald',
    metal: '#0F4D47',
    light: '#2DD4BF',
    dark: '#051E1D',
    ink: '#ECFEFF',
    line: '#67E8F9',
    edge: '#5EEAD4',
  },
  'midnight-sapphire': {
    id: 'midnight-sapphire',
    label: 'Midnight sapphire',
    metal: '#13295E',
    light: '#3E6AD4',
    dark: '#060B1E',
    ink: '#F4F7FF',
    line: '#9FC7FF',
    edge: '#7A9BE0',
  },
  'matte-graphite': {
    id: 'matte-graphite',
    label: 'Matte graphite',
    metal: '#23262E',
    light: '#5A5E69',
    dark: '#0C0D12',
    ink: '#FAF3EB',
    line: '#E6BD9E',
    edge: '#9E9389',
  },
  'pearl-platinum': {
    id: 'pearl-platinum',
    label: 'Pearl platinum',
    metal: '#C4CDDB',
    light: '#FFFFFF',
    dark: '#7A879C',
    ink: '#101828',
    line: '#334663',
    edge: '#E3EAF4',
  },
  'brushed-titanium': {
    id: 'brushed-titanium',
    label: 'Brushed titanium',
    metal: '#4B5565',
    light: '#94A3B8',
    dark: '#1E293B',
    ink: '#F8FAFC',
    line: '#CBD5E1',
    edge: '#94A3B8',
  },
  'liquid-chrome': {
    id: 'liquid-chrome',
    label: 'Liquid chrome',
    metal: '#8A9BB0',
    light: '#F1F5F9',
    dark: '#334155',
    ink: '#0F172A',
    line: '#38BDF8',
    edge: '#E2E8F0',
  },
  'frosted-glass': {
    id: 'frosted-glass',
    label: 'Frosted glass',
    metal: '#25395C',
    light: '#7DD3FC',
    dark: '#0F172A',
    ink: '#F0F9FF',
    line: '#A5F3FC',
    edge: '#BAE6FD',
  },
  'champagne-gold': {
    id: 'champagne-gold',
    label: 'Champagne gold',
    metal: '#9A7842',
    light: '#FDE68A',
    dark: '#452E10',
    ink: '#FFFBEB',
    mutedInk: '#FDE68A',
    line: '#FCD34D',
    edge: '#FDE68A',
  } as CardFinishSpec,
}

export const defaultNetworkFinish: Record<Network, CardFinishId> = {
  RuPay: 'iridescent-emerald',
  Visa: 'midnight-sapphire',
  Mastercard: 'matte-graphite',
  'American Express': 'pearl-platinum',
}

export const cardDesigns = {
  RuPay: { ...cardFinishes['iridescent-emerald'], finish: 'Iridescent emerald' },
  Visa: { ...cardFinishes['midnight-sapphire'], finish: 'Midnight sapphire' },
  Mastercard: { ...cardFinishes['matte-graphite'], finish: 'Matte graphite' },
  'American Express': { ...cardFinishes['pearl-platinum'], finish: 'Pearl platinum' },
} satisfies Record<Network, CardFinishSpec & { finish: string }>

const width = 1024
const height = 646
const face = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 646" width="1024" height="646">'
const serif = 'Georgia,serif'
const sans = 'Arial,Helvetica,sans-serif'

function networkIdentifierSvg(network: Network, back: boolean, ink: string, line: string, xPos = 944, yPos = 548) {
  const label = network === 'American Express' ? 'AMEX' : network === 'Visa' ? 'VISA' : network
  const x = back ? xPos + 2 : xPos
  const y = back ? yPos + 2 : yPos
  const fontSize = network === 'Mastercard' ? 28 : 32
  const sub = network === 'RuPay' ? 'UPI READY' : 'NETWORK'
  return `<g>
    <text x="${x}" y="${y}" text-anchor="end" font-family="${sans}" font-size="${fontSize}" font-weight="700" letter-spacing="3.2" fill="${ink}">${label}</text>
    <text x="${x}" y="${y + 22}" text-anchor="end" font-family="${sans}" font-size="11" font-weight="600" letter-spacing="2.4" fill="${line}" opacity="0.9">${sub}</text>
  </g>`
}

function detail(network: Network, back: boolean, finishId: CardFinishId) {
  const finish = cardFinishes[finishId]
  const { ink, line } = finish
  const traces = network === 'RuPay'
    ? '<path d="M58 588C280 510 510 150 960 94M58 602C295 524 525 164 960 108"/><circle cx="835" cy="145" r="78"/><circle cx="835" cy="145" r="118" stroke-dasharray="6 8"/>'
    : network === 'American Express'
      ? '<rect x="34" y="34" width="956" height="578" rx="26"/><rect x="44" y="44" width="936" height="558" rx="20" stroke-dasharray="4 6"/><path d="M58 584h672"/>'
      : network === 'Mastercard'
        ? '<path d="M684 36v574" stroke-width="2.4" opacity=".28"/><path d="M708 36v230m14-230v194m14-194v160m14-160v126M922 330v280m14-310v310m14-340v340"/>'
        : '<path d="M0 572C340 618 480 68 1024 102M0 584C345 631 484 79 1024 114M0 596C350 644 488 90 1024 126"/>'

  const lines = '<g fill="none" stroke="' + line + '" stroke-width="1.8" opacity=".24">' + traces + '</g>'
  const networkText = networkIdentifierSvg(network, back, ink, line)
  const swipeiqMark = `<g transform="translate(76 66) scale(1.05)">
    <path d="M4 10 17 4l3.5 7-13 6Z" fill="${line}" opacity="0.92"/>
    <path d="M9 19 24 12l3.5 7-15 7Z" fill="${ink}" opacity="0.82"/>
    <path d="M14 28 30 20.5l3.5 7L17.5 35Z" fill="${line}" opacity="0.65"/>
  </g>`
  const header = `${swipeiqMark}<text x="122" y="95" font-family="${serif}" font-size="25" letter-spacing="6" fill="${ink}">SWIPEIQ</text>`
  const footer = `<path d="M78 514h110" stroke="${line}" stroke-width="1.5" opacity=".58"/>
    <text x="78" y="544" font-family="${sans}" font-size="14" font-weight="600" letter-spacing="2.8" fill="${ink}" opacity="0.84">CARDHOLDER</text>
    <text x="78" y="572" font-family="${sans}" font-size="11.5" font-weight="500" letter-spacing="1.6" fill="${ink}" opacity="0.68">ORIGINAL ILLUSTRATIVE REPRESENTATION</text>`

  if (back) {
    return `${lines}
      <rect y="94" width="1024" height="108" fill="#070A12"/>
      <path d="M0 96h1024M0 200h1024" stroke="${line}" stroke-width="1.5" opacity=".42"/>
      <rect x="78" y="252" width="560" height="62" rx="7" fill="#D5DCE6" opacity=".84"/>
      <path d="M78 266h560M78 282h560M78 298h560" stroke="#9AA6B8" stroke-width="1" opacity=".45"/>
      <text x="100" y="292" font-family="${sans}" font-size="20" font-weight="600" letter-spacing="4" fill="#182230">ILLUSTRATIVE REVERSE</text>
      <rect x="658" y="252" width="118" height="62" rx="7" fill="#E8EEF5" opacity=".9"/>
      <text x="717" y="292" text-anchor="middle" font-family="${sans}" font-size="21" font-weight="700" letter-spacing="3" fill="#182230">•••</text>
      <ellipse cx="144" cy="402" rx="58" ry="34" fill="url(#holoFoil)" opacity="0.86"/>
      <text x="226" y="408" font-family="${sans}" font-size="15" letter-spacing="2.2" fill="${ink}" opacity="0.76">INDEPENDENT COMPARISON MODEL</text>
      ${footer}${networkText}`
  }

  const isLightFace = finishId === 'pearl-platinum' || finishId === 'liquid-chrome'
  const embossShadow = isLightFace ? 'rgba(255,255,255,0.65)' : 'rgba(4,7,14,0.58)'
  const embossTop = isLightFace ? 'rgba(16,24,40,0.92)' : '#F8FBFF'
  return `${lines}${header}
    <g fill="none" stroke="${ink}" stroke-width="4.2" stroke-linecap="round" opacity="0.88">
      <path d="M276 286q13 15 0 30m14-38q23 23 0 46m15-55q32 32 0 64"/>
    </g>
    <text x="78" y="427" font-family="${sans}" font-size="33" font-weight="600" letter-spacing="9.5" fill="${embossShadow}">••••  ••••  ••••  1234</text>
    <text x="78" y="423" font-family="${sans}" font-size="33" font-weight="600" letter-spacing="9.5" fill="${embossTop}">••••  ••••  ••••  1234</text>
    <text x="78" y="472" font-family="${sans}" font-size="16" font-weight="600" letter-spacing="3.5" fill="${ink}" opacity="0.78">VALID THRU  00/00</text>
    ${footer}${networkText}`
}

export function faceSvg(network: Network, back: boolean, flat: boolean, finishOverride?: CardFinishId) {
  const finishId = finishOverride ?? defaultNetworkFinish[network]
  const tone = cardFinishes[finishId]
  const alternate = network === 'RuPay' ? '#0D9488' : network === 'Visa' ? '#4C5FD7' : network === 'Mastercard' ? '#5A3A47' : '#A9B9D4'
  const holoDefs = '<linearGradient id="holoFoil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5EF2FF"/><stop offset=".35" stop-color="#C88BFF"/><stop offset=".7" stop-color="#FFCA80"/><stop offset="1" stop-color="#87A8FF"/></linearGradient>'
  const backing = flat ? `<defs>
    ${holoDefs}
    <linearGradient id="metal" x1="0" y1=".08" x2="1" y2=".94" gradientUnits="objectBoundingBox"><stop stop-color="${tone.dark}"/><stop offset=".28" stop-color="${tone.metal}"/><stop offset=".53" stop-color="${alternate}"/><stop offset=".72" stop-color="${tone.light}"/><stop offset="1" stop-color="${tone.dark}"/></linearGradient>
    <linearGradient id="wash" x2="0" y2="1"><stop stop-color="#0b0e17" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity=".14"/><stop offset="1" stop-color="#050810" stop-opacity=".34"/></linearGradient>
    <linearGradient id="chip" x2="1" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="#FAF0DB"/><stop offset=".48" stop-color="#C2B190"/><stop offset=".66" stop-color="#EBD7B4"/><stop offset="1" stop-color="#7B674A"/></linearGradient>
    <pattern id="brush" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1h4" stroke="#fff" opacity=".065"/></pattern>
    <clipPath id="rounded"><rect width="${width}" height="${height}" rx="37"/></clipPath>
    </defs><g clip-path="url(#rounded)"><rect width="${width}" height="${height}" fill="url(#metal)"/><rect width="${width}" height="${height}" fill="url(#wash)"/><rect width="${width}" height="${height}" fill="url(#brush)"/>
    <rect x="3" y="3" width="1018" height="640" rx="34" fill="none" stroke="${tone.edge}" stroke-width="5"/>
    <path d="M36 10h952M936 636H40" stroke="#f0f6ff" stroke-width="1.5" opacity=".36"/>
    ${back ? '' : '<g transform="translate(79 242)"><rect x="0" y="2" width="152" height="116" rx="18" fill="#0a0c12" opacity=".46"/><rect width="150" height="116" rx="17" fill="url(#chip)"/><rect x="2" y="2" width="146" height="112" rx="15" fill="none" stroke="#fff2d8" opacity=".58"/><path d="M1 31h42l16 16h31l16-16h43M1 85h42l16-16h31l16 16h43M75 0v47m0 22v47" fill="none" stroke="#5D4F38" stroke-width="3"/></g>'}`
    : `<defs>${holoDefs}</defs>`
  return face + backing + detail(network, back, finishId) + (flat ? '</g>' : '') + '</svg>'
}

export function cardImage(network: Network, back = false, flat = true, finishOverride?: CardFinishId) {
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(faceSvg(network, back, flat, finishOverride))
}

function patternSvg(pattern: CardPatternStyle, accent: string, secondary: string, w: number, h: number): string {
  switch (pattern) {
    case 'lattice-metal':
      return `<g fill="none" stroke="${accent}" stroke-width="1.25" opacity="0.22">
        <path d="M0 0 L${w} ${h} M${Math.round(w * 0.25)} 0 L${w} ${Math.round(h * 0.75)} M0 ${Math.round(h * 0.25)} L${Math.round(w * 0.75)} ${h} M${w} 0 L0 ${h}"/>
        <polygon points="${Math.round(w * 0.74)},${Math.round(h * 0.22)} ${Math.round(w * 0.88)},${Math.round(h * 0.42)} ${Math.round(w * 0.74)},${Math.round(h * 0.62)} ${Math.round(w * 0.60)},${Math.round(h * 0.42)}" stroke-width="2.2"/>
        <polygon points="${Math.round(w * 0.74)},${Math.round(h * 0.28)} ${Math.round(w * 0.83)},${Math.round(h * 0.42)} ${Math.round(w * 0.74)},${Math.round(h * 0.56)} ${Math.round(w * 0.65)},${Math.round(h * 0.42)}" stroke-width="1.5"/>
      </g>`
    case 'split-swiggy':
      return `<g>
        <path d="M0 ${Math.round(h * 0.58)} Q ${Math.round(w * 0.48)} ${Math.round(h * 0.46)} ${w} ${Math.round(h * 0.64)} L${w} ${h} L0 ${h} Z" fill="${secondary}" opacity="0.92"/>
        <rect x="${Math.round(w * 0.62)}" y="48" width="136" height="44" rx="22" fill="${accent}" opacity="0.26"/>
        <circle cx="${Math.round(w * 0.82)}" cy="${Math.round(h * 0.36)}" r="88" fill="none" stroke="${accent}" stroke-width="3" opacity="0.28"/>
      </g>`
    case 'smile-arc':
      return `<g fill="none" stroke="${accent}">
        <path d="M72 ${Math.round(h * 0.64)} Q ${Math.round(w * 0.34)} ${Math.round(h * 0.76)} ${Math.round(w * 0.64)} ${Math.round(h * 0.61)}" stroke-width="9" stroke-linecap="round" opacity="0.92"/>
        <path d="M${Math.round(w * 0.60)} ${Math.round(h * 0.59)} l 26 -2 l -12 22" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
        <line x1="0" y1="${Math.round(h * 0.84)}" x2="${w}" y2="${Math.round(h * 0.84)}" stroke-width="1.5" opacity="0.18"/>
      </g>`
    case 'globe-coords':
      return `<g fill="none" stroke="${accent}" stroke-width="1.8" opacity="0.32">
        <circle cx="${Math.round(w * 0.76)}" cy="${Math.round(h * 0.44)}" r="168"/>
        <ellipse cx="${Math.round(w * 0.76)}" cy="${Math.round(h * 0.44)}" rx="88" ry="168"/>
        <ellipse cx="${Math.round(w * 0.76)}" cy="${Math.round(h * 0.44)}" rx="168" ry="62"/>
        <line x1="28" y1="${Math.round(h * 0.44)}" x2="${w - 28}" y2="${Math.round(h * 0.44)}" stroke-dasharray="5 6"/>
      </g>`
    case 'guilloche-frame':
      return `<g fill="none" stroke="${accent}" opacity="0.42">
        <rect x="26" y="26" width="${w - 52}" height="${h - 52}" rx="22" stroke-width="2.6"/>
        <rect x="38" y="38" width="${w - 76}" height="${h - 76}" rx="16" stroke-width="1.4" stroke-dasharray="6 4"/>
        <circle cx="${Math.round(w * 0.5)}" cy="${Math.round(h * 0.52)}" r="108" stroke-width="2"/>
        <circle cx="${Math.round(w * 0.5)}" cy="${Math.round(h * 0.52)}" r="86" stroke-width="1.2" stroke-dasharray="3 5"/>
      </g>`
    case 'sapphire-facet':
      return `<g fill="${accent}" opacity="0.14" stroke="${accent}" stroke-width="1.4" stroke-opacity="0.35">
        <polygon points="${w},0 ${Math.round(w * 0.46)},0 ${Math.round(w * 0.78)},${Math.round(h * 0.48)}"/>
        <polygon points="${w},${Math.round(h * 0.16)} ${Math.round(w * 0.78)},${Math.round(h * 0.48)} ${w},${h}"/>
        <polygon points="${Math.round(w * 0.56)},${h} ${Math.round(w * 0.78)},${Math.round(h * 0.48)} ${w},${h}"/>
      </g>`
    case 'compass-travel':
      return `<g fill="none" stroke="${accent}" opacity="0.34">
        <circle cx="${Math.round(w * 0.5)}" cy="${Math.round(h * 0.62)}" r="180" stroke-width="2"/>
        <circle cx="${Math.round(w * 0.5)}" cy="${Math.round(h * 0.62)}" r="130" stroke-width="1.5" stroke-dasharray="8 8"/>
        <path d="M${Math.round(w * 0.5)} ${Math.round(h * 0.36)} V ${Math.round(h * 0.88)} M${Math.round(w * 0.18)} ${Math.round(h * 0.62)} H ${Math.round(w * 0.82)}" stroke-width="1.5"/>
      </g>`
    case 'kiwi-virtual':
      return `<g fill="none" stroke="${accent}">
        <rect x="${Math.round(w * 0.14)}" y="${Math.round(h * 0.38)}" width="${Math.round(w * 0.72)}" height="${Math.round(w * 0.32)}" rx="28" fill="${secondary}" fill-opacity="0.32" stroke-width="2.5" stroke-opacity="0.65"/>
        <rect x="${Math.round(w * 0.22)}" y="${Math.round(h * 0.42)}" width="74" height="74" rx="12" stroke-width="2" opacity="0.55"/>
        <circle cx="${Math.round(w * 0.74)}" cy="${Math.round(h * 0.54)}" r="26" stroke-width="2.5" opacity="0.6"/>
      </g>`
    case 'mandala':
      return `<g fill="none" stroke="${accent}" stroke-width="2" opacity="0.28">
        <circle cx="${Math.round(w * 0.74)}" cy="${Math.round(h * 0.46)}" r="72"/>
        <circle cx="${Math.round(w * 0.74)}" cy="${Math.round(h * 0.46)}" r="118" stroke-dasharray="6 8"/>
        <circle cx="${Math.round(w * 0.74)}" cy="${Math.round(h * 0.46)}" r="168"/>
      </g>`
    case 'bezel':
      return `<g fill="none" stroke="${accent}" stroke-width="2.2" opacity="0.38">
        <rect x="28" y="28" width="${w - 56}" height="${h - 56}" rx="28"/>
        <rect x="42" y="42" width="${w - 84}" height="${h - 84}" rx="20" stroke-dasharray="4 6"/>
      </g>`
    case 'horizon':
      return `<g fill="none" stroke="${accent}" stroke-width="2.4" opacity="0.32">
        <path d="M0 ${Math.round(h * 0.78)} Q ${Math.round(w * 0.48)} ${Math.round(h * 0.35)} ${w} ${Math.round(h * 0.24)}"/>
        <path d="M0 ${Math.round(h * 0.85)} Q ${Math.round(w * 0.54)} ${Math.round(h * 0.44)} ${w} ${Math.round(h * 0.34)}"/>
      </g>`
    case 'blocks':
      return `<g fill="${accent}" opacity="0.18">
        <rect x="${Math.round(w * 0.56)}" y="54" width="${Math.round(w * 0.34)}" height="120" rx="18"/>
        <rect x="${Math.round(w * 0.68)}" y="196" width="${Math.round(w * 0.22)}" height="92" rx="14" opacity="0.7"/>
      </g>`
    case 'radar':
      return `<g fill="none" stroke="${accent}" stroke-width="3" opacity="0.35">
        <path d="M${Math.round(w * 0.78)} ${Math.round(h * 0.2)} a 96 96 0 0 1 0 192"/>
        <path d="M${Math.round(w * 0.72)} ${Math.round(h * 0.28)} a 56 56 0 0 1 0 112"/>
      </g>`
    case 'diagonal':
      return `<g stroke="${accent}" stroke-width="2.6" opacity="0.26">
        <line x1="${Math.round(w * 0.38)}" y1="${h}" x2="${w}" y2="${Math.round(h * 0.14)}"/>
        <line x1="${Math.round(w * 0.48)}" y1="${h}" x2="${w}" y2="${Math.round(h * 0.28)}"/>
      </g>`
    case 'monolith':
      return `<g fill="none" stroke="${accent}" stroke-width="2.2" opacity="0.34">
        <polygon points="${w},0 ${w},140 ${w - 140},0" fill="${accent}" fill-opacity="0.24"/>
        <line x1="28" y1="${Math.round(h * 0.76)}" x2="${w - 28}" y2="${Math.round(h * 0.76)}" opacity="0.5"/>
      </g>`
    default:
      return `<g fill="none" stroke="${accent}" stroke-width="2.6" opacity="0.30">
        <path d="M0 ${Math.round(h * 0.88)} C ${Math.round(w * 0.32)} ${Math.round(h * 0.92)}, ${Math.round(w * 0.52)} ${Math.round(h * 0.18)}, ${w} ${Math.round(h * 0.22)}"/>
      </g>`
  }
}

export function productCardSvg(
  card: IndianCard,
  profile: CardVisualProfile = getCardVisualProfile(card),
  back = false,
  options: { includeChip?: boolean } = {},
): string {
  const includeChip = options.includeChip ?? true
  const isPortrait = profile.orientation === 'portrait' || profile.orientation === 'virtual-portrait'
  const w = isPortrait ? 646 : 1024
  const h = isPortrait ? 1024 : 646
  const escapeXmlText = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

  const shortIssuer = escapeXmlText(
    card.issuer
      .replace(/\s*(Limited|Ltd\.?|India|Banking Corp\.?|& Payment Services)\s*/gi, ' ')
      .trim()
      .slice(0, 22)
      .toUpperCase(),
  )
  const headline = escapeXmlText(profile.productHeadline)
  const coBrand = profile.coBrandMark ? escapeXmlText(profile.coBrandMark) : null
  const modelTag = card.productCategory === 'debit'
    ? 'DEBIT'
    : card.productCategory === 'prepaid-forex'
      ? 'FOREX PREPAID'
      : card.productCategory === 'charge'
        ? 'CHARGE'
        : card.subCategories.includes('business')
          ? 'BUSINESS CREDIT'
          : 'CREDIT'

  const chipTransform = isPortrait ? 'translate(76 286)' : 'translate(79 238)'
  const nfcTransform = isPortrait ? 'translate(260 325)' : 'translate(258 280)'
  const headlineY = isPortrait ? 556 : 422
  const netX = w - 68
  const netY = h - 78

  const safeName = escapeXmlText(card.name)
  const chipSvg = includeChip && profile.orientation !== 'virtual-portrait'
    ? `<g transform="${chipTransform}">
        <rect width="142" height="108" rx="16" fill="url(#pchip)"/>
        <rect x="2" y="2" width="138" height="104" rx="14" fill="none" stroke="#fff2d8" opacity=".58"/>
        <path d="M1 29h40l15 15h30l15-15h40M1 79h40l15-15h30l15 15h40M71 0v44m0 20v44" fill="none" stroke="#5D4F38" stroke-width="2.8"/>
      </g>`
    : ''

  const cardLines = back
    ? `<rect y="84" width="${w}" height="96" fill="#070A12"/>
       <rect x="64" y="224" width="${w - 220}" height="58" rx="8" fill="#E2E8F0" opacity="0.9"/>
       <text x="86" y="260" font-family="${sans}" font-size="17" font-weight="700" letter-spacing="3.2" fill="#0F172A">ILLUSTRATIVE REVERSE</text>
       <rect x="${w - 142}" y="224" width="84" height="58" rx="8" fill="#F8FAFC"/>
       <text x="${w - 100}" y="260" text-anchor="middle" font-family="${sans}" font-size="20" font-weight="700" fill="#0F172A">•••</text>
       <text x="64" y="${Math.round(h * 0.56)}" font-family="${sans}" font-size="26" font-weight="600" letter-spacing="5.5" fill="${profile.inkColor}">••••  ••••  ••••  1234</text>
       <text x="64" y="${Math.round(h * 0.64)}" font-family="${sans}" font-size="14" font-weight="600" letter-spacing="2.8" fill="${profile.mutedInkColor}">VALID THRU 00/00 · NON-PAN MODEL</text>
       <text x="64" y="${h - 110}" font-family="${sans}" font-size="14" font-weight="600" letter-spacing="2" fill="${profile.inkColor}" opacity="0.88">${safeName.slice(0, 38)}</text>`
    : `${chipSvg}
       <g transform="${nfcTransform}" fill="none" stroke="${profile.inkColor}" stroke-width="4" stroke-linecap="round" opacity="0.88">
         <path d="M0 12 q 11 13 0 26 m 12 -33 q 19 20 0 40 m 13 -47 q 27 27 0 54"/>
       </g>
       ${coBrand ? `<text x="68" y="${headlineY - 46}" font-family="${sans}" font-size="14" font-weight="700" letter-spacing="2.8" fill="${profile.accentColor}">${coBrand}</text>` : ''}
       <text x="68" y="${headlineY}" font-family="${serif}" font-size="${isPortrait ? (headline.length > 12 ? 32 : 42) : (headline.length > 14 ? 38 : 48)}" font-weight="700" letter-spacing="1.8" fill="${profile.inkColor}">${headline}</text>
       ${!profile.numberlessFront
         ? `<text x="68" y="${headlineY + 58}" font-family="${sans}" font-size="${isPortrait ? 24 : 28}" font-weight="600" letter-spacing="6" fill="${profile.inkColor}" opacity="0.9">••••  ••••  ••••  1234</text>
            <text x="68" y="${headlineY + 94}" font-family="${sans}" font-size="13.5" font-weight="600" letter-spacing="2.6" fill="${profile.mutedInkColor}" opacity="0.88">VALID THRU  00/00</text>`
         : `<text x="68" y="${headlineY + 42}" font-family="${sans}" font-size="14" font-weight="600" letter-spacing="2.4" fill="${profile.mutedInkColor}" opacity="0.9">CLEAN FRONT · NUMBERLESS LAYOUT MODEL</text>`}`

  const metalTexture = profile.material === 'metal'
    ? `<pattern id="pbrush" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 1h4" stroke="#ffffff" opacity="0.065"/></pattern>`
    : ''

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
    <defs>
      <linearGradient id="pbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${profile.dominantColor}"/>
        <stop offset="0.58" stop-color="${profile.secondaryColor}"/>
        <stop offset="1" stop-color="${profile.dominantColor}"/>
      </linearGradient>
      <linearGradient id="pchip" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#FAF0DB"/><stop offset=".5" stop-color="#C2B190"/><stop offset="1" stop-color="#7B674A"/>
      </linearGradient>
      ${metalTexture}
      <clipPath id="pclip"><rect width="${w}" height="${h}" rx="34"/></clipPath>
    </defs>
    <g clip-path="url(#pclip)">
      <rect width="${w}" height="${h}" fill="url(#pbg)"/>
      ${profile.material === 'metal' ? `<rect width="${w}" height="${h}" fill="url(#pbrush)"/>` : ''}
      ${patternSvg(profile.pattern, profile.accentColor, profile.secondaryColor, w, h)}
      <rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="31" fill="none" stroke="${profile.accentColor}" stroke-opacity="0.5" stroke-width="4"/>
      <text x="68" y="88" font-family="${sans}" font-size="18" font-weight="700" letter-spacing="3.2" fill="${profile.inkColor}" opacity="0.94">${shortIssuer}</text>
      <text x="${w - 68}" y="88" text-anchor="end" font-family="${sans}" font-size="12.5" font-weight="700" letter-spacing="2.4" fill="${profile.accentColor}" opacity="0.95">${modelTag}</text>
      ${cardLines}
      <text x="68" y="${h - 54}" font-family="${sans}" font-size="12" font-weight="600" letter-spacing="1.8" fill="${profile.inkColor}" opacity="0.82">SWIPEIQ ILLUSTRATIVE MODEL</text>
      <text x="68" y="${h - 32}" font-family="${sans}" font-size="10.5" font-weight="500" letter-spacing="1" fill="${profile.mutedInkColor}" opacity="0.8">RESPECTS ISSUER PALETTE &amp; ORIENTATION</text>
      ${networkIdentifierSvg(card.network, back, profile.inkColor, profile.accentColor, netX, netY)}
    </g>
  </svg>`
}

export function productCardImage(card: IndianCard, back = false, includeChip = true): string {
  const profile = getCardVisualProfile(card)
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(productCardSvg(card, profile, back, { includeChip }))
}
