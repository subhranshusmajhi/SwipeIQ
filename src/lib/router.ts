import { cards } from '../data/cards'
import type { IndianCard } from '../data/types'

export type RouteKind =
  | { name: 'home' }
  | { name: 'directory' }
  | { name: 'card-detail'; card: IndianCard }
  | { name: 'compare' }
  | { name: 'swipe' }
  | { name: 'merchants' }
  | { name: 'wallet' }
  | { name: 'calculators' }
  | { name: 'xray' }
  | { name: 'changes' }
  | { name: 'lounges' }
  | { name: 'points' }
  | { name: 'issuers' }
  | { name: 'learn' }
  | { name: 'legal'; topic: 'privacy' | 'terms' | 'disclaimer' | 'methodology' | 'editorial-policy' | 'data-correction' | 'contact' }
  | { name: 'not-found'; path: string }

export const LEGAL_TOPICS = [
  'privacy',
  'terms',
  'disclaimer',
  'methodology',
  'editorial-policy',
  'data-correction',
  'contact',
] as const

export function normalizePath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/index\.html$/, '').replace(/\/+$/, '')
  return clean === '' ? '/' : clean
}

export function parseRoute(pathname: string): RouteKind {
  const p = normalizePath(pathname)
  if (p === '/') return { name: 'home' }
  if (p === '/cards') return { name: 'directory' }
  if (p.startsWith('/cards/')) {
    const id = decodeURIComponent(p.slice('/cards/'.length))
    const card = cards.find((c) => c.id === id)
    return card ? { name: 'card-detail', card } : { name: 'not-found', path: p }
  }
  if (p === '/compare') return { name: 'compare' }
  if (p === '/swipe') return { name: 'swipe' }
  if (p === '/merchants') return { name: 'merchants' }
  if (p === '/wallet') return { name: 'wallet' }
  if (p === '/calculators') return { name: 'calculators' }
  if (p === '/xray') return { name: 'xray' }
  if (p === '/changes') return { name: 'changes' }
  if (p === '/lounges') return { name: 'lounges' }
  if (p === '/points') return { name: 'points' }
  if (p === '/issuers') return { name: 'issuers' }
  if (p === '/learn') return { name: 'learn' }

  const maybeTopic = p.slice(1) as (typeof LEGAL_TOPICS)[number]
  if (LEGAL_TOPICS.includes(maybeTopic)) {
    return { name: 'legal', topic: maybeTopic }
  }
  return { name: 'not-found', path: p }
}

export interface RouteMeta {
  title: string
  description: string
  path: string
}

export function getRouteMeta(route: RouteKind): RouteMeta {
  switch (route.name) {
    case 'home':
      return {
        path: '/',
        title: 'SwipeIQ — Know the value of every swipe. | Indian Card Intelligence',
        description: 'Explore Indian payment cards, compare verified benefits, understand 18% GST and reward caps, and discover what your spending actually earns.',
      }
    case 'directory':
      return {
        path: '/cards',
        title: 'Indian Payment Card Directory | Credit, Debit, Business, Charge & Forex | SwipeIQ',
        description: 'Filter verified Indian credit cards, debit cards, RuPay UPI cards, FD-backed secured cards, business cards, and forex cards by MITC terms.',
      }
    case 'card-detail':
      return {
        path: `/cards/${route.card.id}`,
        title: `${route.card.name} — Fees, Real Value, Rewards & MITC | SwipeIQ`,
        description: `${route.card.name} (${route.card.issuer}, ${route.card.network}): ${route.card.rewardsSummary} Last verified ${route.card.lastVerified}.`,
      }
    case 'compare':
      return {
        path: '/compare',
        title: 'Card Comparison Arena (Up to 4 Cards) | SwipeIQ',
        description: 'Compare up to four Indian payment cards side by side with 18% GST fees, caps, lounge rules, and Year-1 vs Year-2+ net value.',
      }
    case 'swipe':
      return {
        path: '/swipe',
        title: 'What Should I Swipe? — Purchase-Specific Card Optimizer | SwipeIQ',
        description: 'Compare which card in your wallet gives higher net INR rewards for a specific merchant purchase and payment channel.',
      }
    case 'merchants':
      return {
        path: '/merchants',
        title: 'Merchant Intelligence (Amazon, Flipkart, Swiggy, Fuel, UPI) | SwipeIQ',
        description: 'Inspect effective reward rates by Indian merchant and payment channel without marketing hype.',
      }
    case 'wallet':
      return {
        path: '/wallet',
        title: 'Wallet Intelligence — Local Portfolio & Spend Allocation | SwipeIQ',
        description: 'Manage your existing Indian cards locally without bank logins or card numbers to track caps and fee waivers.',
      }
    case 'calculators':
      return {
        path: '/calculators',
        title: 'Financial Calculator Centre (INR + 18% GST) | SwipeIQ',
        description: 'Eleven deterministic Indian payment card calculators covering real net value, interest, MAD trap, EMI, forex markup, and fee break-even.',
      }
    case 'xray':
      return {
        path: '/xray',
        title: 'Card X-Ray 3D — 8 Conceptual Card Information Layers | SwipeIQ',
        description: 'Inspect fees, rewards, restrictions, lounges, UPI, forex, and finance charges in an interactive 8-layer 3D card explorer.',
      }
    case 'changes':
      return {
        path: '/changes',
        title: 'Card Change Radar — Verified Indian Policy & Devaluation Log | SwipeIQ',
        description: 'Track verified Indian credit card fee revisions, cap changes, and lounge spend thresholds with official sources.',
      }
    case 'lounges':
      return {
        path: '/lounges',
        title: 'Lounge & Travel Intelligence (Domestic, Intl & Railway) | SwipeIQ',
        description: 'Check Indian airport and railway lounge access quotas alongside preceding-quarter spending conditions.',
      }
    case 'points':
      return {
        path: '/points',
        title: 'Reward Points Redemption Intelligence | SwipeIQ',
        description: 'Compare statement credit, voucher, travel portal, airline, and hotel transfer point values transparently.',
      }
    case 'issuers':
      return {
        path: '/issuers',
        title: '22 Indian Card Issuers Registry & Coverage Disclosure | SwipeIQ',
        description: 'View all 22 Indian banks and card subsidiaries researched by SwipeIQ along with verification counts.',
      }
    case 'learn':
      return {
        path: '/learn',
        title: 'Financial Education & RBI Consumer Protection Guides | SwipeIQ',
        description: 'Learn how credit card interest, Minimum Amount Due, RuPay UPI, forex markup, and RBI Ombudsman rules work.',
      }
    case 'legal':
      return {
        path: `/${route.topic}`,
        title: `${route.topic.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} | SwipeIQ`,
        description: 'SwipeIQ independent editorial, privacy (DPDP Act aligned), financial disclaimer, methodology, and grievance policies.',
      }
    case 'not-found':
      return {
        path: route.path,
        title: 'Page Not Found (404) | SwipeIQ',
        description: 'The requested SwipeIQ route could not be found.',
      }
  }
}

export function navigate(path: string) {
  if (typeof window === 'undefined') return
  if (window.location.pathname + window.location.search === path) return
  window.history.pushState(null, '', path)
  window.dispatchEvent(new Event('swipeiq:navigate'))
  window.scrollTo({ top: 0, behavior: 'auto' })
}
