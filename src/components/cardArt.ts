import type { Network } from '../data/cards'

export const formation = ['Visa', 'American Express', 'Mastercard'] as const satisfies readonly Network[]

export const cardDesigns = {
  Visa: {
    metal: '#13295E',
    light: '#3E6AD4',
    dark: '#060B1E',
    ink: '#F4F7FF',
    line: '#9FC7FF',
    edge: '#7A9BE0',
    finish: 'Midnight sapphire',
  },
  Mastercard: {
    metal: '#23262E',
    light: '#5A5E69',
    dark: '#0C0D12',
    ink: '#FAF3EB',
    line: '#E6BD9E',
    edge: '#9E9389',
    finish: 'Titanium graphite',
  },
  'American Express': {
    metal: '#C4CDDB',
    light: '#FFFFFF',
    dark: '#7A879C',
    ink: '#101828',
    line: '#334663',
    edge: '#E3EAF4',
    finish: 'Brushed platinum',
  },
} satisfies Record<Network, { metal: string; light: string; dark: string; ink: string; line: string; edge: string; finish: string }>

const width = 1024
const height = 646
const face = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 646" width="1024" height="646">'
const serif = 'Georgia,serif'
const sans = 'Arial,Helvetica,sans-serif'

function networkMarkSvg(network: Network, back: boolean) {
  if (network === 'Visa') {
    const x = back ? 810 : 756
    const y = back ? 470 : 488
    const scale = back ? 1.45 : 1.95
    return `<g transform="translate(${x} ${y}) scale(${scale})">
      <path d="M37.4 2.2 31.6 25.8h-5.3L32.1 2.2h5.3Zm24.3 15.2 2.8-7.7 1.6 7.7h-4.4Zm5.9 8.4h4.9L68.2 2.2h-4.5c-1 0-1.9.6-2.3 1.5l-8.1 22.1h5.6l1.1-3.1h6.8l.8 3.1Zm-14.1-7.7c0-6.2-8.6-6.6-8.5-9.4 0-.8.8-1.7 2.6-1.9.9-.1 3.3-.2 6.1 1.1l1.1-5.1C53.3 2 51.3 1.5 48.8 1.5c-5.3 0-9 2.8-9 6.8 0 3 2.7 4.6 4.7 5.6 2.1 1 2.8 1.7 2.8 2.6 0 1.4-1.7 2-3.3 2-2.8 0-4.4-.7-5.7-1.3l-1 5.3c1.3.6 3.7 1.1 6.2 1.1 5.6.1 9.3-2.7 10-5.5ZM26.4 2.2 17.8 25.8h-5.7L7.9 7c-.3-1-.5-1.4-1.3-1.8C5.4 4.5 3.4 3.8 1.6 3.4l.1-1.2h9.1c1.2 0 2.2.8 2.5 2.1l2.2 12 5.5-14.1h5.4Z" fill="#FFFFFF"/>
      <path d="M1.7 2.2h8.9c1.2 0 2.1.7 2.4 1.8l1 5.2C11.7 6 7.4 3.8 1.7 2.2Z" fill="#F7B600"/>
    </g>`
  }
  if (network === 'Mastercard') {
    const cx1 = back ? 842 : 832
    const cx2 = back ? 904 : 900
    const cy = back ? 492 : 514
    const r = back ? 44 : 52
    return `<g>
      <circle cx="${cx1}" cy="${cy}" r="${r}" fill="#EB001B" opacity="0.96"/>
      <circle cx="${cx2}" cy="${cy}" r="${r}" fill="#F79E1B" opacity="0.96"/>
      <path d="M${(cx1 + cx2) / 2} ${cy - r * 0.78}A${r} ${r} 0 0 0 ${(cx1 + cx2) / 2} ${cy + r * 0.78}A${r} ${r} 0 0 0 ${(cx1 + cx2) / 2} ${cy - r * 0.78}Z" fill="#FF5F00"/>
      <text x="${(cx1 + cx2) / 2}" y="${cy + r + 26}" text-anchor="middle" font-family="${sans}" font-size="22" font-weight="600" letter-spacing="1" fill="#F9F0E7">mastercard</text>
    </g>`
  }
  const bx = back ? 802 : 762
  const by = back ? 442 : 458
  const bw = back ? 142 : 186
  const bh = back ? 104 : 118
  return `<g transform="translate(${bx} ${by})">
    <rect width="${bw}" height="${bh}" rx="12" fill="#006FCF" stroke="#EAF2FF" stroke-width="2.5"/>
    <rect x="7" y="7" width="${bw - 14}" height="${bh - 14}" rx="8" fill="none" stroke="rgba(255,255,255,0.48)" stroke-width="1.4"/>
    <text x="${bw / 2}" y="${bh * 0.44}" text-anchor="middle" font-family="${sans}" font-size="${back ? 21 : 27}" font-weight="800" letter-spacing="2" fill="#FFFFFF">AMERICAN</text>
    <text x="${bw / 2}" y="${bh * 0.76}" text-anchor="middle" font-family="${sans}" font-size="${back ? 21 : 27}" font-weight="800" letter-spacing="2" fill="#FFFFFF">EXPRESS</text>
  </g>`
}

function detail(network: Network, back: boolean) {
  const { ink, line } = cardDesigns[network]
  const traces = network === 'American Express'
    ? '<rect x="34" y="34" width="956" height="578" rx="26"/><rect x="44" y="44" width="936" height="558" rx="20" stroke-dasharray="4 6"/><path d="M58 584h672"/>'
    : network === 'Mastercard'
      ? '<path d="M684 36v574" stroke-width="2.4" opacity=".28"/><path d="M708 36v230m14-230v194m14-194v160m14-160v126M922 330v280m14-310v310m14-340v340"/>'
      : '<path d="M0 572C340 618 480 68 1024 102M0 584C345 631 484 79 1024 114M0 596C350 644 488 90 1024 126"/>'
  const lines = '<g fill="none" stroke="' + line + '" stroke-width="1.8" opacity=".22">' + traces + '</g>'
  const logo = networkMarkSvg(network, back)
  const triptychMark = `<g transform="translate(76 68) scale(0.95)">
    <path d="M18 2 31 9.5l-4.8 2.8L18 7.7 9 12.9 4.2 10Z" fill="${ink}" opacity="0.88"/>
    <path d="M18 2 31 9.5l-4.8 2.8L18 7.7 9 12.9 4.2 10Z" transform="rotate(120 18 18)" fill="${line}" opacity="0.78"/>
    <path d="M18 2 31 9.5l-4.8 2.8L18 7.7 9 12.9 4.2 10Z" transform="rotate(240 18 18)" fill="${ink}" opacity="0.62"/>
  </g>`
  const header = `${triptychMark}<text x="122" y="95" font-family="${serif}" font-size="25" letter-spacing="7" fill="${ink}">TRIPTYCH</text>`
  const footer = `<path d="M78 504h96" stroke="${line}" stroke-width="1.5" opacity=".58"/><text x="78" y="544" font-family="${sans}" font-size="18" font-weight="600" letter-spacing="4.5" fill="${ink}" opacity="0.86">CONCEPTUAL NETWORK MODEL</text>`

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
      <text x="226" y="408" font-family="${sans}" font-size="16" letter-spacing="2.5" fill="${ink}" opacity="0.72">INDEPENDENT COMPARISON MODEL</text>
      ${footer}${logo}`
  }

  const embossShadow = network === 'American Express' ? 'rgba(255,255,255,0.65)' : 'rgba(4,7,14,0.58)'
  const embossTop = network === 'American Express' ? 'rgba(16,24,40,0.92)' : '#F8FBFF'
  return `${lines}${header}
    <g fill="none" stroke="${ink}" stroke-width="4.2" stroke-linecap="round" opacity="0.88">
      <path d="M276 286q13 15 0 30m14-38q23 23 0 46m15-55q32 32 0 64"/>
    </g>
    <text x="78" y="427" font-family="${sans}" font-size="33" font-weight="600" letter-spacing="9.5" fill="${embossShadow}">••••  ••••  ••••  1234</text>
    <text x="78" y="423" font-family="${sans}" font-size="33" font-weight="600" letter-spacing="9.5" fill="${embossTop}">••••  ••••  ••••  1234</text>
    <text x="78" y="472" font-family="${sans}" font-size="16" font-weight="600" letter-spacing="3.5" fill="${ink}" opacity="0.72">VALID THRU  08/29</text>
    ${footer}${logo}`
}

export function faceSvg(network: Network, back: boolean, flat: boolean) {
  const tone = cardDesigns[network]
  const alternate = network === 'Visa' ? '#4C5FD7' : network === 'Mastercard' ? '#5A3A47' : '#A9B9D4'
  const holoDefs = `<linearGradient id="holoFoil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5EF2FF"/><stop offset=".35" stop-color="#C88BFF"/><stop offset=".7" stop-color="#FFCA80"/><stop offset="1" stop-color="#87A8FF"/></linearGradient>`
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
  return face + backing + detail(network, back) + (flat ? '</g>' : '') + '</svg>'
}

export function cardImage(network: Network, back = false, flat = true) {
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(faceSvg(network, back, flat))
}
